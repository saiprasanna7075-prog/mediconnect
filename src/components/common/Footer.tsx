import React from 'react';
import { Activity, ShieldCheck, Lock, Heart, FileText, Database } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-slate-800/80 bg-slate-950 text-slate-400 text-xs py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-10">
          {/* Col 1 */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center p-0.5">
                <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                  <Activity className="w-4 h-4 text-cyan-400" />
                </div>
              </div>
              <span className="text-base font-bold text-white">
                Medi<span className="text-cyan-400">Connect</span>
              </span>
            </div>
            <p className="text-slate-400 text-xs leading-relaxed">
              Unified Patient Medical Record Management System. Solving the real-world challenge of fragmented health data across hospitals through one secure digital medical identity.
            </p>
            <div className="flex items-center gap-2 text-cyan-400 text-[11px] font-semibold">
              <ShieldCheck className="w-4 h-4" />
              <span>Patient-Controlled Authorization Protocol</span>
            </div>
          </div>

          {/* Col 2 */}
          <div>
            <h4 className="text-white font-semibold mb-3 text-xs uppercase tracking-wider">
              Platform Modules
            </h4>
            <ul className="space-y-2">
              <li className="hover:text-cyan-300 cursor-pointer">Patient Portal & Health Passport</li>
              <li className="hover:text-cyan-300 cursor-pointer">Doctor Cross-Hospital Clinical Lookup</li>
              <li className="hover:text-cyan-300 cursor-pointer">Hospital Administration & Accreditation</li>
              <li className="hover:text-cyan-300 cursor-pointer">AI Clinical History Synthesizer</li>
              <li className="hover:text-cyan-300 cursor-pointer">Break-Glass Emergency Protocol</li>
            </ul>
          </div>

          {/* Col 3 */}
          <div>
            <h4 className="text-white font-semibold mb-3 text-xs uppercase tracking-wider">
              Security Architecture
            </h4>
            <ul className="space-y-2">
              <li className="flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-emerald-400" />
                <span>Row Level Security (RLS) Enforced</span>
              </li>
              <li className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Zero Unrestricted Admin Access</span>
              </li>
              <li className="flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-emerald-400" />
                <span>Immutable Cryptographic Audit Logs</span>
              </li>
              <li className="flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-emerald-400" />
                <span>PostgreSQL & Supabase Architecture</span>
              </li>
            </ul>
          </div>

          {/* Col 4 */}
          <div>
            <h4 className="text-white font-semibold mb-3 text-xs uppercase tracking-wider">
              Network Support & Emergency
            </h4>
            <p className="text-xs text-slate-400 mb-2">
              24/7 Clinical Identity Operations Desk:
            </p>
            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs space-y-1">
              <div className="text-white font-mono font-medium">support@mediconnect.health</div>
              <div className="text-cyan-400 font-mono">+91 1800 200 MEDI (6334)</div>
              <div className="text-[10px] text-slate-500">
                National Healthcare Interoperability Grid
              </div>
            </div>
          </div>
        </div>

        <div className="pt-8 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-500">
          <div>
            © {new Date().getFullYear()} MediConnect Healthcare Technologies. All rights reserved.
          </div>
          <div className="flex items-center gap-6">
            <span className="hover:text-slate-300 cursor-pointer">Privacy Policy</span>
            <span className="hover:text-slate-300 cursor-pointer">Patient Consent Charter</span>
            <span className="hover:text-slate-300 cursor-pointer">Hospital Integration API</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
