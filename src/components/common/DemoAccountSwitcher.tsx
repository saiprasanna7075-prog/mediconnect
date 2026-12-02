import React, { useState } from 'react';
import { User, UserRole } from '../../types';
import { storage } from '../../services/storageService';
import { Shield, UserCheck, Stethoscope, Building2, ChevronUp, ChevronDown, Sparkles, RefreshCw } from 'lucide-react';
import confetti from 'canvas-confetti';

interface DemoAccountSwitcherProps {
  currentUser: User | null;
  onSelectUser: (user: User | null) => void;
  onOpenAuth: (role?: UserRole) => void;
}

export const DemoAccountSwitcher: React.FC<DemoAccountSwitcherProps> = ({
  currentUser,
  onSelectUser,
  onOpenAuth
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const handleSelectRole = (email: string, role: UserRole) => {
    const res = storage.login(email, role);
    if (res.success && res.user) {
      onSelectUser(res.user);
      confetti({
        particleCount: 40,
        spread: 60,
        origin: { y: 0.9 }
      });
      setIsOpen(false);
    }
  };

  const handleResetDemo = () => {
    if (window.confirm('Reset all demo patient records, doctors, and permissions to initial state?')) {
      storage.resetToFactoryDemo();
      onSelectUser(null);
      window.location.reload();
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-50">
      {/* Expanded Menu */}
      {isOpen && (
        <div className="mb-3 w-80 sm:w-96 rounded-2xl bg-slate-900/95 border border-cyan-500/30 p-4 shadow-2xl backdrop-blur-xl animate-in fade-in slide-in-from-bottom-4 duration-200">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                1-Click Instant Demo Switcher
              </span>
            </div>
            <button
              onClick={handleResetDemo}
              title="Reset Demo Data"
              className="text-xs text-slate-400 hover:text-amber-400 flex items-center gap-1 transition-colors"
            >
              <RefreshCw className="w-3 h-3" />
              Reset Data
            </button>
          </div>

          <p className="text-xs text-slate-400 mb-3">
            Switch between user roles instantly to test cross-hospital medical record sharing:
          </p>

          <div className="space-y-2">
            {/* Patient Option */}
            <button
              onClick={() => handleSelectRole('arjun.patel@example.com', 'patient')}
              className="w-full text-left p-2.5 rounded-xl bg-slate-800/80 hover:bg-indigo-950/60 border border-slate-700/60 hover:border-indigo-500/50 flex items-center gap-3 transition-all group"
            >
              <div className="w-9 h-9 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold text-xs group-hover:scale-105 transition-transform">
                PAT
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white group-hover:text-indigo-300 truncate">
                    Arjun Patel
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-mono">
                    MC-2026-88412
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 truncate">
                  Role: Patient (Diabetes & Heart review)
                </p>
              </div>
            </button>

            {/* Doctor 1 Option */}
            <button
              onClick={() => handleSelectRole('dr.verma@metroheart.org', 'doctor')}
              className="w-full text-left p-2.5 rounded-xl bg-slate-800/80 hover:bg-cyan-950/60 border border-slate-700/60 hover:border-cyan-500/50 flex items-center gap-3 transition-all group"
            >
              <div className="w-9 h-9 rounded-lg bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold text-xs group-hover:scale-105 transition-transform">
                DOC
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white group-hover:text-cyan-300 truncate">
                    Dr. Rajesh Verma
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300">
                    Metro Heart
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 truncate">
                  Role: Doctor (Interventional Cardiology)
                </p>
              </div>
            </button>

            {/* Doctor 2 Option */}
            <button
              onClick={() => handleSelectRole('dr.rao@apexhospital.org', 'doctor')}
              className="w-full text-left p-2.5 rounded-xl bg-slate-800/80 hover:bg-teal-950/60 border border-slate-700/60 hover:border-teal-500/50 flex items-center gap-3 transition-all group"
            >
              <div className="w-9 h-9 rounded-lg bg-teal-500/20 text-teal-400 flex items-center justify-center font-bold text-xs group-hover:scale-105 transition-transform">
                DOC
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white group-hover:text-teal-300 truncate">
                    Dr. Sunita Rao
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-teal-500/20 text-teal-300">
                    Apex Institute
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 truncate">
                  Role: Doctor (Endocrinology)
                </p>
              </div>
            </button>

            {/* Hospital Admin Option */}
            <button
              onClick={() => handleSelectRole('admin@metroheart.org', 'hospital_admin')}
              className="w-full text-left p-2.5 rounded-xl bg-slate-800/80 hover:bg-purple-950/60 border border-slate-700/60 hover:border-purple-500/50 flex items-center gap-3 transition-all group"
            >
              <div className="w-9 h-9 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center font-bold text-xs group-hover:scale-105 transition-transform">
                HOSP
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white group-hover:text-purple-300 truncate">
                    Metro Heart Admin
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300">
                    NABH
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 truncate">
                  Role: Hospital Administrator
                </p>
              </div>
            </button>
          </div>

          <div className="mt-3 pt-3 border-t border-slate-800 flex justify-between items-center text-xs">
            <button
              onClick={() => {
                onSelectUser(null);
                setIsOpen(false);
              }}
              className="text-slate-400 hover:text-white"
            >
              View Landing Page
            </button>
            <button
              onClick={() => {
                onOpenAuth();
                setIsOpen(false);
              }}
              className="text-cyan-400 hover:text-cyan-300 font-medium"
            >
              Open Auth Form
            </button>
          </div>
        </div>
      )}

      {/* Floating Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-gradient-to-r from-slate-900 to-slate-950 border border-cyan-500/50 shadow-lg shadow-cyan-500/20 hover:border-cyan-400 transition-all text-white font-medium text-xs group"
      >
        <span className="relative flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-cyan-500"></span>
        </span>
        
        {currentUser ? (
          <span className="flex items-center gap-1.5">
            <span className="text-slate-400">Acting as:</span>
            <span className="font-semibold text-cyan-300 truncate max-w-[120px]">
              {currentUser.fullName}
            </span>
          </span>
        ) : (
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>Switch Demo Accounts</span>
          </span>
        )}

        {isOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
      </button>
    </div>
  );
};
