import React, { useEffect, useState } from 'react';
import { PatientProfile, User, UserRole } from '../../types';
import { RealQRCode } from '../common/RealQRCode';
import {
  buildPatientQrPayload,
  generatePatientQrCardPng
} from '../../services/qrService';
import {
  ShieldCheck,
  Sparkles,
  Copy,
  Check,
  ArrowRight,
  Fingerprint,
  Download,
  CheckCircle2
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface NewIdRevealViewProps {
  user: User;
  role: UserRole;
  generatedId: string;
  patient?: PatientProfile;
  subtitle?: string;
  isGoogleAccount?: boolean;
  onContinue: () => void;
}

export const NewIdRevealView: React.FC<NewIdRevealViewProps> = ({
  user,
  role,
  generatedId,
  patient,
  subtitle,
  isGoogleAccount = false,
  onContinue
}) => {
  const [phase, setPhase] = useState<'synthesizing' | 'revealed'>('synthesizing');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setPhase('revealed');
      // Celebratory dual-side confetti burst
      confetti({
        particleCount: 65,
        spread: 75,
        origin: { x: 0.35, y: 0.55 }
      });
      confetti({
        particleCount: 65,
        spread: 75,
        origin: { x: 0.65, y: 0.55 }
      });
    }, 1150);

    return () => clearTimeout(timer);
  }, []);

  const handleCopy = () => {
    navigator.clipboard.writeText(generatedId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const roleConfig = {
    patient: {
      idLabel: 'UNIFIED PATIENT MEDICAL ID',
      gradient: 'from-indigo-600 via-cyan-500 to-violet-600',
      cardBg: 'from-[#0d142b] via-[#101c3a] to-[#0b1024]',
      border: 'border-indigo-400/50',
      glow: 'shadow-[0_0_50px_-10px_rgba(99,102,241,0.55)]',
      pill: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/30',
      btn: 'from-indigo-600 via-cyan-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 shadow-indigo-500/30',
      ctaText: 'Enter My Patient Dashboard'
    },
    doctor: {
      idLabel: 'VERIFIED CLINICIAN CREDENTIAL ID',
      gradient: 'from-cyan-500 via-teal-400 to-emerald-500',
      cardBg: 'from-[#061c24] via-[#092934] to-[#05151b]',
      border: 'border-cyan-400/50',
      glow: 'shadow-[0_0_50px_-10px_rgba(6,182,212,0.55)]',
      pill: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/30',
      btn: 'from-cyan-600 via-teal-500 to-emerald-600 hover:from-cyan-500 hover:to-emerald-500 shadow-cyan-500/30',
      ctaText: 'Enter Doctor Portal'
    },
    hospital_admin: {
      idLabel: 'HOSPITAL NETWORK NODE ID',
      gradient: 'from-purple-500 via-fuchsia-500 to-pink-500',
      cardBg: 'from-[#160f2b] via-[#1f133b] to-[#110a21]',
      border: 'border-purple-400/50',
      glow: 'shadow-[0_0_50px_-10px_rgba(168,85,247,0.55)]',
      pill: 'bg-purple-500/20 text-purple-300 border-purple-400/30',
      btn: 'from-purple-600 via-fuchsia-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 shadow-purple-500/30',
      ctaText: 'Enter Hospital Admin Portal'
    }
  }[role];

  if (phase === 'synthesizing') {
    return (
      <div className="py-10 px-4 flex flex-col items-center justify-center text-center space-y-6">
        {/* Spinning Orbital Rings */}
        <div className="relative w-28 h-28 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full border-2 border-dashed border-cyan-400/50 animate-orbit" />
          <div className="absolute inset-2 rounded-full border-2 border-indigo-500/60 border-t-transparent animate-orbit-reverse" />
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-cyan-500/20 to-indigo-500/20 border border-cyan-400/40 flex items-center justify-center pulse-glow">
            <Fingerprint className="w-8 h-8 text-cyan-300" />
          </div>
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/25 text-cyan-300 text-[11px] font-semibold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 animate-pulse" />
            <span>{isGoogleAccount ? 'Google Identity Verified' : 'Registration Verified'}</span>
          </div>
          <h3 className="text-xl font-bold text-white tracking-tight">
            Generating Your New Digital Medical ID...
          </h3>
          <p className="text-xs text-slate-400 max-w-xs mx-auto">
            Allocating a unique cross-hospital identifier and cryptographic passport on the MediConnect grid.
          </p>
        </div>

        {/* Animated progress bar */}
        <div className="w-64 h-1.5 rounded-full bg-slate-800 overflow-hidden">
          <div className="h-full bg-gradient-to-r from-cyan-400 via-indigo-500 to-purple-500 animate-pulse w-full rounded-full" />
        </div>
      </div>
    );
  }

  const qrValue = patient ? buildPatientQrPayload(patient, 'identity') : generatedId;

  const handleDownloadQr = async () => {
    if (!patient) return;
    try {
      const pngUrl = await generatePatientQrCardPng(patient, qrValue);
      const a = document.createElement('a');
      a.href = pngUrl;
      a.download = `MediConnect-QR-${patient.medicalId}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      console.error('QR card download failed:', err);
    }
  };

  return (
    <div className="py-2 space-y-5 animate-card-entrance">
      {/* Header badge */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[11px] font-bold uppercase tracking-wider">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          <span>New Digital Identity Activated</span>
        </div>
        <h3 className="text-2xl font-extrabold text-white tracking-tight">
          Welcome, {user.fullName}
        </h3>
        <p className="text-xs text-slate-400 max-w-sm mx-auto">
          {subtitle || 'Your permanent MediConnect ID has been generated. Keep this ID handy whenever visiting any participating hospital.'}
        </p>
      </div>

      {/* Holographic Animated ID Card */}
      <div className={`relative overflow-hidden rounded-3xl bg-gradient-to-br ${roleConfig.cardBg} border ${roleConfig.border} ${roleConfig.glow} p-6`}>
        {/* Shimmer Light Sweep */}
        <div className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-shimmer" />

        {/* Ambient Card Orbs */}
        <div className="pointer-events-none -top-12 -right-12 absolute w-36 h-36 rounded-full bg-cyan-500/15 blur-2xl" />
        <div className="pointer-events-none -bottom-12 -left-12 absolute w-36 h-36 rounded-full bg-indigo-500/15 blur-2xl" />

        <div className="relative z-10 space-y-5">
          {/* Card Top Row */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center">
                <ShieldCheck className="w-4 h-4 text-cyan-300" />
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-slate-300">
                  MediConnect 2.0
                </div>
                <div className="text-[10px] text-slate-400">
                  {isGoogleAccount ? 'Google Verified Account' : 'Verified Member'}
                </div>
              </div>
            </div>

            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${roleConfig.pill}`}>
              {role.replace('_', ' ')}
            </span>
          </div>

          {/* Animated Character-by-Character ID Reveal */}
          <div className="p-4 rounded-2xl bg-black/45 border border-white/10 text-center space-y-2">
            <div className="text-[10px] font-bold tracking-[0.2em] text-cyan-300/90 uppercase">
              {roleConfig.idLabel}
            </div>

            <div className="flex items-center justify-center gap-2.5">
              <div className="font-mono text-2xl sm:text-3xl font-black tracking-wider select-all">
                {generatedId.split('').map((char, idx) => (
                  <span
                    key={`${char}-${idx}`}
                    className={`animate-digit drop-shadow-[0_0_12px_rgba(34,211,238,0.55)] ${
                      idx < 3
                        ? 'text-cyan-300'
                        : idx < 8
                        ? 'text-indigo-200'
                        : 'text-white'
                    }`}
                    style={{ animationDelay: `${idx * 45}ms` }}
                  >
                    {char}
                  </span>
                ))}
              </div>

              <button
                type="button"
                onClick={handleCopy}
                title="Copy ID"
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-all border border-white/10 shrink-0"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>

            {copied && (
              <div className="text-[11px] font-semibold text-emerald-400">
                Copied to clipboard!
              </div>
            )}
          </div>

          {/* Card Bottom Holder Metadata */}
          <div className="flex items-center justify-between pt-1 text-xs">
            <div className="flex items-center gap-3 min-w-0">
              {user.avatarUrl && (
                <img
                  src={user.avatarUrl}
                  alt={user.fullName}
                  className="w-10 h-10 rounded-full border border-white/25 object-cover shrink-0"
                />
              )}
              <div className="min-w-0">
                <div className="text-[10px] text-slate-400 uppercase tracking-wider">Card Holder</div>
                <div className="font-bold text-white truncate">{user.fullName}</div>
                <div className="text-[11px] text-slate-400 truncate">{user.email}</div>
              </div>
            </div>
            <div className="w-14 h-14 rounded-xl bg-white p-1 flex items-center justify-center shrink-0 shadow-md">
              <RealQRCode value={qrValue} size={48} className="rounded" alt={`QR for ${generatedId}`} />
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        {patient && (
          <button
            type="button"
            onClick={handleDownloadQr}
            className="sm:w-auto py-3.5 px-4 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-cyan-500/30 text-cyan-300 font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Download QR PNG</span>
          </button>
        )}
        <button
          type="button"
          onClick={onContinue}
          className={`flex-1 py-3.5 px-5 rounded-2xl bg-gradient-to-r ${roleConfig.btn} text-white font-bold text-xs sm:text-sm shadow-xl flex items-center justify-center gap-2 transition-all hover:scale-[1.01]`}
        >
          <span>{roleConfig.ctaText}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
