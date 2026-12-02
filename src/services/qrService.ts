import jsQR from 'jsqr';
import QRCode from 'qrcode';
import { PatientProfile } from '../types';

export type PatientQrMode = 'identity' | 'url';

/**
 * Generates a scannable payload for a patient's QR card.
 * - 'identity': Human- and scanner-readable clinical identity string containing Medical ID & emergency info.
 * - 'url': Direct MediConnect lookup link containing ?medicalId=...
 */
export function buildPatientQrPayload(
  patient: PatientProfile,
  mode: PatientQrMode = 'identity'
): string {
  if (mode === 'url') {
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'http://localhost:5173';
    return `${origin}/?medicalId=${encodeURIComponent(patient.medicalId)}`;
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
