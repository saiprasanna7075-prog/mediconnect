import React, { useState, useMemo } from 'react';
import { PatientProfile } from '../../types';
import { RealQRCode } from './RealQRCode';
import {
  buildPatientQrPayload,
  generatePatientQrCardPng,
  PatientQrMode
} from '../../services/qrService';
import { X, ShieldCheck, Download, Copy, Check, QrCode, Link2, Share2 } from 'lucide-react';

interface QRCodeModalProps {
  patient: PatientProfile;
  isOpen: boolean;
  onClose: () => void;
}

export const QRCodeModal: React.FC<QRCodeModalProps> = ({ patient, isOpen, onClose }) => {
  const [copied, setCopied] = useState(false);
  const [copiedShareUrl, setCopiedShareUrl] = useState(false);
  const [qrMode, setQrMode] = useState<PatientQrMode>('identity');
  const [downloading, setDownloading] = useState(false);

  const payload = useMemo(
    () => buildPatientQrPayload(patient, qrMode),
    [patient, qrMode]
  );

  const portableShareUrl = useMemo(
    () => buildPatientQrPayload(patient, 'url'),
    [patient]
  );

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(patient.medicalId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyShareUrl = () => {
    navigator.clipboard.writeText(portableShareUrl);
    setCopiedShareUrl(true);
    setTimeout(() => setCopiedShareUrl(false), 2500);
  };

  const handleDownloadPng = async () => {
    setDownloading(true);
    try {
      const pngDataUrl = await generatePatientQrCardPng(patient, payload);
      const link = document.createElement('a');
      link.href = pngDataUrl;
      link.download = `MediConnect-QR-${patient.medicalId}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error('Failed to export QR card PNG:', err);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-sm rounded-3xl bg-slate-900 border border-indigo-500/30 p-6 shadow-2xl text-center">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          aria-label="Close QR modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Badge Header */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold uppercase tracking-wider mb-3">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Verified Digital Medical Identity</span>
        </div>

        <h3 className="text-xl font-bold text-white mb-1">{patient.fullName}</h3>
        <p className="text-xs text-slate-400 mb-4">
          DOB: {patient.dateOfBirth} • Blood Group: <span className="text-rose-400 font-bold">{patient.bloodGroup}</span>
        </p>

        {/* Mode Toggle */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800 mb-4 text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => setQrMode('identity')}
            className={`py-1.5 px-2 rounded-lg flex items-center justify-center gap-1.5 transition-colors ${
              qrMode === 'identity'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>Emergency ID QR</span>
          </button>
          <button
            type="button"
            onClick={() => setQrMode('url')}
            className={`py-1.5 px-2 rounded-lg flex items-center justify-center gap-1.5 transition-colors ${
              qrMode === 'url'
                ? 'bg-cyan-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Lookup Link QR</span>
          </button>
        </div>

        {/* Real ISO Scannable QR Code */}
        <div className="mx-auto w-56 h-56 rounded-2xl bg-white p-3 shadow-xl flex flex-col items-center justify-center border-4 border-indigo-500/25 mb-4">
          <RealQRCode
            value={payload}
            size={192}
            alt={`Scannable QR Code for ${patient.medicalId}`}
          />
        </div>

        {/* Medical ID pill */}
        <div className="flex items-center justify-center gap-2 p-2.5 rounded-xl bg-slate-800/80 border border-slate-700 mb-3">
          <span className="font-mono text-base font-bold text-cyan-300 tracking-wider">
            {patient.medicalId}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="p-1.5 rounded-lg bg-slate-700/60 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
            title="Copy Medical ID"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>

        <div className="p-2 rounded-xl bg-slate-950/90 border border-slate-800 text-[10px] font-mono text-slate-400 break-all mb-3 text-left max-h-16 overflow-y-auto">
          {payload}
        </div>

        <button
          type="button"
          onClick={handleCopyShareUrl}
          className="w-full mb-3 py-2 px-3 rounded-xl bg-slate-800/90 hover:bg-slate-800 border border-indigo-500/30 text-[11px] font-semibold text-indigo-200 flex items-center justify-center gap-1.5 transition-colors"
        >
          {copiedShareUrl ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5 text-cyan-300" />}
          <span>
            {copiedShareUrl
              ? 'Cross-Device Link Copied!'
              : 'Copy Cross-Device Sync Link (Mobile → Laptop)'}
          </span>
        </button>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={downloading}
            className="flex-1 py-2.5 px-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-60 font-semibold text-white text-xs transition-colors flex items-center justify-center gap-1.5 shadow-lg shadow-cyan-600/20"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{downloading ? 'Saving...' : 'Download QR PNG'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 font-semibold text-white text-xs transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
