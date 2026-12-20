import React from 'react';
import { User } from '../../types';
import { storage } from '../../services/storageService';
import { Sparkles, LogOut, UserCheck, Stethoscope, Building2 } from 'lucide-react';

interface DemoSandboxBarProps {
  currentUser: User | null;
  onSelectUser: (user: User | null) => void;
}

export const DemoSandboxBar: React.FC<DemoSandboxBarProps> = ({ currentUser, onSelectUser }) => {
  if (!storage.isDemoMode() || !currentUser) return null;

  const switchTo = (key: 'patient' | 'doctor_1' | 'doctor_2' | 'hospital_admin') => {
    const next = storage.switchDemoSandboxRole(key);
    if (next) onSelectUser(next);
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-md rounded-2xl bg-slate-950/95 border border-cyan-500/40 p-3 shadow-2xl backdrop-blur-xl text-xs">
      <div className="flex items-center justify-between gap-3 mb-2">
        <div className="flex items-center gap-1.5 text-cyan-300 font-bold text-[11px] uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Interactive Sandbox Demo</span>
        </div>
        <button
          type="button"
          onClick={() => {
            storage.exitDemoSandbox();
            onSelectUser(null);
          }}
          className="px-2 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-[10px] font-semibold flex items-center gap-1"
        >
          <LogOut className="w-3 h-3" />
          <span>Exit Demo</span>
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        <button
          type="button"
          onClick={() => switchTo('patient')}
          className={`px-2 py-1.5 rounded-lg text-[10px] font-semibold flex items-center justify-center gap-1 border transition-colors ${
            currentUser.id === 'demo-u-pat'
              ? 'bg-indigo-600 text-white border-indigo-400'
              : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-white'
          }`}
        >
          <UserCheck className="w-3 h-3" />
          <span>Patient</span>
        </button>
        <button
          type="button"
          onClick={() => switchTo('doctor_1')}
          className={`px-2 py-1.5 rounded-lg text-[10px] font-semibold flex items-center justify-center gap-1 border transition-colors ${
            currentUser.id === 'demo-u-doc-1'
              ? 'bg-cyan-600 text-white border-cyan-400'
              : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-white'
          }`}
        >
          <Stethoscope className="w-3 h-3" />
          <span>Dr. Verma</span>
        </button>
        <button
          type="button"
          onClick={() => switchTo('doctor_2')}
          className={`px-2 py-1.5 rounded-lg text-[10px] font-semibold flex items-center justify-center gap-1 border transition-colors ${
            currentUser.id === 'demo-u-doc-2'
              ? 'bg-teal-600 text-white border-teal-400'
              : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-white'
          }`}
        >
          <Stethoscope className="w-3 h-3" />
          <span>Dr. Rao</span>
        </button>
        <button
          type="button"
          onClick={() => switchTo('hospital_admin')}
          className={`px-2 py-1.5 rounded-lg text-[10px] font-semibold flex items-center justify-center gap-1 border transition-colors ${
            currentUser.id === 'demo-u-admin'
              ? 'bg-purple-600 text-white border-purple-400'
              : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-white'
          }`}
        >
          <Building2 className="w-3 h-3" />
          <span>Admin</span>
        </button>
      </div>
    </div>
  );
};
