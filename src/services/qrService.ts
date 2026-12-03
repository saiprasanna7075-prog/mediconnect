import jsQR from 'jsqr';
import QRCode from 'qrcode';
import { PatientProfile } from '../types';

export type PatientQrMode = 'identity' | 'url';

export interface PortablePatientSnapshot {
  medicalId: string;
  fullName?: string;
  email?: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: PatientProfile['gender'];
  bloodGroup?: PatientProfile['bloodGroup'];
  city?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  emergencyContactRelation?: string;
  isOrganDonor?: boolean;
}

export function encodePortablePatientToken(patient: PatientProfile): string {
  const compact = {
    i: patient.medicalId,
    n: patient.fullName,
    e: patient.email,
    p: patient.phone,
    d: patient.dateOfBirth,
    g: patient.gender,
    b: patient.bloodGroup,
    c: patient.city || '',
    en: patient.emergencyContactName,
    ep: patient.emergencyContactPhone,
    er: patient.emergencyContactRelation,
    o: patient.isOrganDonor ? 1 : 0
  };
  const json = JSON.stringify(compact);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodePortablePatientToken(token: string): PortablePatientSnapshot | null {
  try {
    const clean = (token || '').trim().replace(/-/g, '+').replace(/_/g, '/');
    if (!clean) return null;
    const pad = clean + '==='.slice((clean.length + 3) % 4);
    const bin = atob(pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    if (!parsed?.i) return null;
    return {
      medicalId: String(parsed.i).trim().toUpperCase(),
      fullName: parsed.n,
      email: parsed.e,
      phone: parsed.p,
      dateOfBirth: parsed.d,
      gender: parsed.g,
      bloodGroup: parsed.b,
      city: parsed.c,
      emergencyContactName: parsed.en,
      emergencyContactPhone: parsed.ep,
      emergencyContactRelation: parsed.er,
      isOrganDonor: Boolean(parsed.o)
    };
  } catch {
    return null;
  }
}

/**
 * Generates a scannable payload for a patient's QR card.
 * - 'identity': Human- and scanner-readable clinical identity string containing Medical ID & emergency info.
 * - 'url': Direct cross-device MediConnect link embedding portable patient snapshot (?medicalId=...&p=...)
 */
export function buildPatientQrPayload(
  patient: PatientProfile,
  mode: PatientQrMode = 'identity'
): string {
  if (mode === 'url') {
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'http://localhost:5174';
    const token = encodePortablePatientToken(patient);
    return `${origin}/?medicalId=${encodeURIComponent(patient.medicalId)}&p=${encodeURIComponent(token)}`;
  }

  const emergency = patient.emergencyContactName
    ? `${patient.emergencyContactName}${patient.emergencyContactPhone ? ` (${patient.emergencyContactPhone})` : ''}`
    : patient.emergencyContactPhone || 'Not listed';

  return [
    'MEDICONNECT',
    `ID:${patient.medicalId}`,
    `NAME:${patient.fullName}`,
    `DOB:${patient.dateOfBirth}`,
    `BLOOD:${patient.bloodGroup}`,
    `EMRG:${emergency}`
  ].join('|');
}

export function extractPatientSnapshotFromQrPayload(raw: string): PortablePatientSnapshot | null {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;

  // 1. Check URL query string (?medicalId=...&p=...)
  try {
    if (/^https?:\/\//i.test(trimmed) || trimmed.includes('medicalId=')) {
      const url = new URL(trimmed.startsWith('http') ? trimmed : `https://dummy.local/${trimmed.replace(/^\?/, '?')}`);
      const pToken = url.searchParams.get('p');
      if (pToken) {
        const decoded = decodePortablePatientToken(pToken);
        if (decoded?.medicalId) return decoded;
      }
      const idParam = url.searchParams.get('medicalId') || url.searchParams.get('id');
      if (idParam && /MC-\d{4}-\d{4,6}/i.test(idParam)) {
        return { medicalId: idParam.trim().toUpperCase() };
      }
    }
  } catch {
    // Fall through
  }

  // 2. Check structured MEDICONNECT|ID:...|NAME:...|DOB:...|BLOOD:...|EMRG:...
  if (trimmed.toUpperCase().startsWith('MEDICONNECT|')) {
    const parts = trimmed.split('|');
    const getField = (prefix: string) => {
      const hit = parts.find(p => p.toUpperCase().startsWith(prefix));
      return hit ? hit.slice(prefix.length).trim() : '';
    };
    const id = getField('ID:').toUpperCase();
    if (id && /^MC-\d{4}-\d{4,6}$/.test(id)) {
      const emrgRaw = getField('EMRG:');
      const emrgMatch = emrgRaw.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
      return {
        medicalId: id,
        fullName: getField('NAME:') || undefined,
        dateOfBirth: getField('DOB:') || undefined,
        bloodGroup: (getField('BLOOD:') as PatientProfile['bloodGroup']) || undefined,
        emergencyContactName: emrgMatch ? emrgMatch[1].trim() : emrgRaw || undefined,
        emergencyContactPhone: emrgMatch ? emrgMatch[2].trim() : undefined
      };
    }
  }

  const fallbackId = extractMedicalIdFromQrPayload(trimmed);
  return fallbackId ? { medicalId: fallbackId } : null;
}

/**
 * Extracts a MediConnect Patient Medical ID (e.g. MC-2026-88412) from any QR payload format
 * (structured pipe text, query-string URL, JSON, or plain ID).
 */
export function extractMedicalIdFromQrPayload(raw: string): string | null {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;

  // Try URL query parameter first (?medicalId=...)
  try {
    if (/^https?:\/\//i.test(trimmed)) {
      const url = new URL(trimmed);
      const param = url.searchParams.get('medicalId') || url.searchParams.get('id');
      if (param && /^MC-\d{4}-\d{4,6}$/i.test(param.trim())) {
        return param.trim().toUpperCase();
      }
    }
  } catch {
    // Ignore URL parse error and fall through to regex
  }

  // Try JSON object
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      const candidate = parsed?.medicalId || parsed?.id;
      if (typeof candidate === 'string' && /MC-\d{4}-\d{4,6}/i.test(candidate)) {
        const match = candidate.match(/MC-\d{4}-\d{4,6}/i);
        return match ? match[0].toUpperCase() : null;
      }
    } catch {
      // Fall through
    }
  }

  const idMatch = trimmed.match(/\bMC-\d{4}-\d{4,6}\b/i);
  return idMatch ? idMatch[0].toUpperCase() : null;
}

/**
 * Decodes a QR code from an uploaded image File directly in the browser using jsQR.
 */
export async function decodeQrFromImageFile(
  file: File
): Promise<{ rawText: string; medicalId: string | null }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Unable to load image file for QR decoding.'));
      el.src = objectUrl;
    });

    const maxDim = 1400;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
    const width = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
    const height = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable.');
    }

    // White backing handles transparent PNG QR codes reliably
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const imageData = ctx.getImageData(0, 0, width, height);
    const decoded = jsQR(imageData.data, width, height, {
      inversionAttempts: 'attemptBoth'
    });

    if (!decoded?.data) {
      throw new Error('No readable QR code found in this image. Please upload a clear QR code image.');
    }

    return {
      rawText: decoded.data,
      medicalId: extractMedicalIdFromQrPayload(decoded.data)
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Renders a downloadable high-resolution Patient Medical QR Card PNG.
 */
export async function generatePatientQrCardPng(
  patient: PatientProfile,
  payload: string
): Promise<string> {
  const width = 640;
  const height = 820;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  // Card background
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(1, '#1e1b4b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Accent top bar
  ctx.fillStyle = '#4f46e5';
  ctx.fillRect(0, 0, width, 12);

  // Header
  ctx.fillStyle = '#a5b4fc';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MEDICONNECT • VERIFIED DIGITAL MEDICAL ID', width / 2, 64);

  // Patient name
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(patient.fullName, width / 2, 120);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '20px sans-serif';
  ctx.fillText(`DOB: ${patient.dateOfBirth}   •   Blood Group: ${patient.bloodGroup}`, width / 2, 158);

  // White QR container
  const qrBoxSize = 420;
  const qrX = (width - qrBoxSize) / 2;
  const qrY = 195;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(qrX, qrY, qrBoxSize, qrBoxSize);

  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, payload, {
    width: qrBoxSize - 32,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: { dark: '#0f172a', light: '#ffffff' }
  });
  ctx.drawImage(qrCanvas, qrX + 16, qrY + 16);

  // Medical ID pill
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(110, 645, 420, 68);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.strokeRect(110, 645, 420, 68);

  ctx.fillStyle = '#67e8f9';
  ctx.font = 'bold 30px monospace';
  ctx.fillText(patient.medicalId, width / 2, 689);

  // Footer note
  ctx.fillStyle = '#94a3b8';
  ctx.font = '16px sans-serif';
  ctx.fillText('Scan at any MediConnect participating hospital in India', width / 2, 765);

  return canvas.toDataURL('image/png');
}
