import React, { useState } from 'react';
import { UserRole } from '../../types';
import { storage } from '../../services/storageService';
import { HospitalDirectoryView } from '../common/HospitalDirectoryView';
import { 
  ShieldCheck, 
  Activity, 
  ArrowRight, 
  Search, 
  Lock, 
  FileText, 
  Building2, 
  Sparkles, 
  Stethoscope, 
  UserCheck, 
  CheckCircle2, 
  AlertTriangle, 
  HeartHandshake, 
  Clock, 
  ChevronDown,
  Layers,
  Smartphone,
  ScanLine
} from 'lucide-react';

interface LandingPageProps {
  onOpenAuth: (role?: UserRole, mode?: 'login' | 'register') => void;
  onExploreDemo: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onOpenAuth, onExploreDemo }) => {
  const [demoSearchInput, setDemoSearchInput] = useState('MC-2026-88412');
  const [demoSearchResult, setDemoSearchResult] = useState<any | null>(null);
  const [demoSearching, setDemoSearching] = useState(false);
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  const handleSimulatedSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setDemoSearching(true);
    setTimeout(() => {
      setDemoSearching(false);
      if (demoSearchInput.trim().toUpperCase() === 'MC-2026-88412') {
        setDemoSearchResult({
          found: true,
          name: 'Arjun Patel',
          dob: '1985-06-14',
          blood: 'B+',
          allergies: ['Penicillin (High Severity)', 'Sulfa Antibiotics'],
          conditions: ['Type 2 Diabetes Mellitus', 'Essential Hypertension'],
          hospitals: ['Metro Heart Hospital', 'Apex Super-Specialty Institute'],
          authorized: true
        });
      } else {
        setDemoSearchResult({
          found: false,
          msg: 'Patient Medical ID not found. Try demo ID: MC-2026-88412'
        });
      }
    }, 500);
  };

  const faqs = [
    {
      q: 'How does MediConnect solve the problem of carrying physical medical files?',
      a: 'Whenever you visit any participating hospital or clinic, doctors do not need to ask you for stacks of physical reports. By entering your unique Medical ID (e.g. MC-2026-88412), your complete chronological medical history, previous prescriptions, and lab tests from past hospitals are instantly accessible with your authorized permission.'
    },
    {
      q: 'Can any doctor view my medical records without my permission?',
      a: 'No. MediConnect follows a strict patient-consent-first protocol. You decide which doctors or hospitals can access your health data, for how long (24 hours, 7 days, 30 days, or permanent), and you can revoke permission at any moment with one click.'
    },
    {
      q: 'What is the Break-Glass Emergency Access protocol?',
      a: 'In life-threatening trauma or unconscious emergency scenarios where a patient cannot provide digital consent, verified doctors can initiate an Emergency Break-Glass override. This requires a documented medical justification, verification of doctor license, and creates an immutable high-priority audit log for full transparency.'
    },
    {
      q: 'Can hospital administrators read my private medical records?',
      a: 'No. Hospital administrators can only verify doctors, manage hospital department affiliations, and monitor compliance logs. They have zero unrestricted access to patients’ private clinical diagnoses or treatment notes.'
    },
    {
      q: 'How does the AI Clinical History Summary work?',
      a: 'When an authorized doctor views your record, our AI clinical engine synthesizes multi-hospital visits into a concise summary: chronic diagnoses, active medications, flagged abnormal labs, and critical drug allergies. The AI is grounded strictly in verified records and never fabricates diagnoses.'
    }
  ];

  return (
    <div className="relative overflow-hidden">
      {/* Background Ambient Glows */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[600px] pointer-events-none overflow-hidden -z-10">
        <div className="absolute -top-32 left-1/4 w-96 h-96 bg-cyan-500/15 rounded-full blur-3xl"></div>
        <div className="absolute -top-32 right-1/4 w-96 h-96 bg-indigo-600/15 rounded-full blur-3xl"></div>
      </div>

      {/* HERO SECTION */}
      <section className="relative pt-12 pb-20 sm:pt-20 sm:pb-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-900/90 border border-cyan-500/30 text-cyan-300 text-xs font-semibold mb-6 shadow-lg shadow-cyan-500/10">
            <span className="flex h-2 w-2 rounded-full bg-cyan-400 animate-ping"></span>
            <span>National Unified Healthcare Record Network</span>
            <span className="text-slate-500">•</span>
            <span className="text-indigo-300 font-mono">1 Patient. 1 Digital ID.</span>
          </div>

          {/* Main Headline */}
          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold text-white tracking-tight leading-[1.1] mb-6">
            Your Medical History.{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-teal-300 to-indigo-400">
              Connected Everywhere.
            </span>
          </h1>

          {/* Subtitle */}
          <p className="max-w-3xl mx-auto text-base sm:text-xl text-slate-300 leading-relaxed mb-10 font-normal">
            One secure platform connecting patients, doctors and hospitals through unified digital healthcare records. 
            No more lost reports, repeated tests, or carrying physical files from hospital to hospital.
          </p>

          {/* Action CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
            <button
              onClick={() => onOpenAuth('patient', 'register')}
              className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-gradient-to-r from-cyan-500 via-teal-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-bold text-sm shadow-xl shadow-cyan-500/25 flex items-center justify-center gap-2 transition-all hover:scale-[1.02]"
            >
              <UserCheck className="w-4 h-4" />
              <span>Get Your Digital Medical ID</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={() => onOpenAuth('doctor', 'login')}
              className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-slate-900/90 hover:bg-slate-800/90 border border-slate-700/80 hover:border-cyan-500/50 text-white font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-lg"
            >
              <Stethoscope className="w-4 h-4 text-cyan-400" />
              <span>Doctor & Hospital Portal</span>
            </button>

            <button
              onClick={onExploreDemo}
              className="w-full sm:w-auto px-6 py-4 rounded-2xl bg-indigo-950/40 hover:bg-indigo-900/50 border border-indigo-500/30 text-indigo-300 font-semibold text-sm flex items-center justify-center gap-2 transition-all"
            >
              <Sparkles className="w-4 h-4 text-indigo-400" />
              <span>Explore Interactive Demo</span>
            </button>
          </div>

          {/* INTERACTIVE LIVE SEARCH SIMULATOR */}
          <div className="max-w-2xl mx-auto p-1 rounded-3xl bg-gradient-to-b from-cyan-500/30 via-slate-800 to-slate-900/80 shadow-2xl">
            <div className="rounded-[22px] bg-slate-950/90 p-5 sm:p-7 backdrop-blur-xl text-left border border-slate-800">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="flex gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-rose-500/80"></div>
                    <div className="w-3 h-3 rounded-full bg-amber-500/80"></div>
                    <div className="w-3 h-3 rounded-full bg-emerald-500/80"></div>
                  </div>
                  <span className="text-xs font-mono text-slate-400 ml-2">
                    Doctor Live Search Simulation
                  </span>
                </div>
                <span className="text-[11px] px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-mono">
                  Cross-Hospital Query
                </span>
              </div>

              <form onSubmit={handleSimulatedSearch} className="flex gap-2 mb-4">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={demoSearchInput}
                    onChange={e => setDemoSearchInput(e.target.value)}
                    placeholder="Enter Patient Medical ID (e.g. MC-2026-88412)"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-cyan-500 text-white font-mono text-xs placeholder-slate-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={demoSearching}
                  className="px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 font-semibold text-white text-xs transition-colors shrink-0 flex items-center gap-1.5"
                >
                  {demoSearching ? 'Verifying...' : 'Search Patient'}
                </button>
              </form>

              {/* Simulated Output Result */}
              {demoSearchResult && (
                demoSearchResult.found ? (
                  <div className="p-4 rounded-2xl bg-slate-900/90 border border-cyan-500/30 animate-in fade-in duration-200">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-white">{demoSearchResult.name}</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-semibold flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            Consent Authorized
                          </span>
                        </div>
                        <span className="text-xs text-slate-400 font-mono">
                          ID: {demoSearchInput} • Blood: {demoSearchResult.blood}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400">Connected Facilities:</span>
                        <div className="text-[11px] font-semibold text-cyan-300">
                          2 Multi-Specialty Hospitals
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/20">
                        <span className="text-[10px] font-bold text-rose-400 uppercase tracking-wider block">
                          Critical Allergies Flagged
                        </span>
                        <div className="text-slate-200 text-[11px] mt-0.5">
                          {demoSearchResult.allergies.join(', ')}
                        </div>
                      </div>
                      <div className="p-2 rounded-lg bg-slate-800/80 border border-slate-700">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                          Documented Conditions
                        </span>
                        <div className="text-slate-200 text-[11px] mt-0.5">
                          {demoSearchResult.conditions.join(', ')}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs">
                    {demoSearchResult.msg}
                  </div>
                )
              )}

              <p className="text-[11px] text-slate-500 mt-3 text-center">
                Try searching <code className="text-cyan-400 font-mono">MC-2026-88412</code> (Arjun Patel) or <code className="text-cyan-400 font-mono">MC-2026-31904</code> (Priya Sharma).
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* REAL-WORLD PROBLEM & MEDICONNECT SOLUTION */}
      <section id="how-it-works" className="py-20 bg-slate-950/60 border-t border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-xs font-bold uppercase tracking-widest text-cyan-400 mb-2">
              The Real-World Healthcare Challenge
            </h2>
            <h3 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              From Fragmented Paper Records to Instant Digital Interoperability
            </h3>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
            {/* The Old Problem Card */}
            <div className="p-8 rounded-3xl bg-rose-950/15 border border-rose-500/30 flex flex-col justify-between">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/20 text-rose-400 text-xs font-bold uppercase tracking-wider mb-4">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>The Problem Today</span>
                </div>
                <h4 className="text-xl font-bold text-white mb-4">
                  Scattered Medical History Across Multiple Hospitals
                </h4>

                <div className="space-y-4 text-xs text-slate-300">
                  <div className="flex gap-3">
                    <span className="w-6 h-6 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center font-bold text-xs shrink-0">1</span>
                    <p>Patient visits <b>Hospital A</b> for a heart condition. Diagnostic tests, ECGs, and prescriptions are issued on physical paper.</p>
                  </div>
                  <div className="flex gap-3">
                    <span className="w-6 h-6 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center font-bold text-xs shrink-0">2</span>
                    <p>15 days later, patient visits <b>Hospital B</b> for a consultation. The patient forgets or loses their previous reports.</p>
                  </div>
                  <div className="flex gap-3">
                    <span className="w-6 h-6 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center font-bold text-xs shrink-0">3</span>
                    <p>The doctor at Hospital B has zero visibility into previous medications or allergies, forcing repeated expensive blood tests.</p>
                  </div>
                </div>
              </div>

              <div className="mt-8 p-3 rounded-2xl bg-rose-950/30 border border-rose-500/20 text-[11px] text-rose-300">
                Result: Delayed treatments, medication errors, and financial burden on patients.
              </div>
            </div>

            {/* The MediConnect Solution Card */}
            <div className="p-8 rounded-3xl bg-cyan-950/20 border border-cyan-500/40 flex flex-col justify-between shadow-xl shadow-cyan-500/5">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-400 text-xs font-bold uppercase tracking-wider mb-4">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>The MediConnect Solution</span>
                </div>
                <h4 className="text-xl font-bold text-white mb-4">
                  Unified Identity & Authorized Cross-Hospital Sharing
                </h4>

                <div className="space-y-4 text-xs text-slate-300">
                  <div className="flex gap-3">
                    <span className="w-6 h-6 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold text-xs shrink-0">1</span>
                    <p>Every patient receives one lifelong digital identity: <b>MC-2026-88412</b>.</p>
                  </div>
                  <div className="flex gap-3">
                    <span className="w-6 h-6 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold text-xs shrink-0">2</span>
                    <p>When visiting Hospital B, the doctor enters the Medical ID and receives instant authorization with the patient's consent.</p>
                  </div>
                  <div className="flex gap-3">
                    <span className="w-6 h-6 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold text-xs shrink-0">3</span>
                    <p>The doctor immediately reviews previous diagnoses from Hospital A, active prescriptions, and critical allergy alerts.</p>
                  </div>
                </div>
              </div>

              <div className="mt-8 p-3 rounded-2xl bg-cyan-950/40 border border-cyan-500/30 text-[11px] text-cyan-300 flex items-center justify-between">
                <span>Result: Seamless continuity of care with zero friction.</span>
                <span className="font-bold text-white font-mono">100% Patient Controlled</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CORE FEATURES (THE 4 PILLARS) */}
      <section id="features" className="py-20 bg-slate-900/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-xs font-bold uppercase tracking-widest text-indigo-400 mb-2">
              Architectural Capabilities
            </h2>
            <h3 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              Engineered for Real-World Healthcare Systems
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Pillar 1 */}
            <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 hover:border-indigo-500/40 transition-all group">
              <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                <UserCheck className="w-6 h-6" />
              </div>
              <h4 className="text-base font-bold text-white mb-2">
                Unified Medical Identity
              </h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Unique Patient Medical ID (`MC-2026-XXXXX`) and scannable QR code ensuring every encounter ties to one source of truth.
              </p>
            </div>

            {/* Pillar 2 */}
            <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 hover:border-cyan-500/40 transition-all group">
              <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                <Lock className="w-6 h-6" />
              </div>
              <h4 className="text-base font-bold text-white mb-2">
                Patient Consent Engine
              </h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Patients grant temporary or permanent access to specific doctors or hospitals, and can revoke permission at any moment.
              </p>
            </div>

            {/* Pillar 3 */}
            <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 hover:border-teal-500/40 transition-all group">
              <div className="w-12 h-12 rounded-2xl bg-teal-500/10 text-teal-400 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                <Sparkles className="w-6 h-6" />
              </div>
              <h4 className="text-base font-bold text-white mb-2">
                AI Clinical Synthesizer
              </h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                One-click AI clinical digest that summarizes years of multi-hospital records, chronic conditions, and lab trends without hallucinations.
              </p>
            </div>

            {/* Pillar 4 */}
            <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 hover:border-rose-500/40 transition-all group">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-400 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h4 className="text-base font-bold text-white mb-2">
                Break-Glass Emergency
              </h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Strict protocol for critical emergency room scenarios with mandatory doctor license confirmation and immutable audit recording.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* THREE ROLES BENEFITS */}
      <section className="py-20 border-t border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-xs font-bold uppercase tracking-widest text-cyan-400 mb-2">
              Ecosystem Value
            </h2>
            <h3 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              Designed for Patients, Doctors, and Hospital Leaders
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* For Patients */}
            <div className="p-8 rounded-3xl bg-slate-900/90 border border-indigo-500/30 flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center mb-4">
                  <UserCheck className="w-5 h-5" />
                </div>
                <h4 className="text-lg font-bold text-white mb-3">For Patients</h4>
                <ul className="space-y-2.5 text-xs text-slate-300">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-indigo-400 shrink-0" />
                    <span>Permanent digital medical history in your pocket</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-indigo-400 shrink-0" />
                    <span>Download reports and prescriptions as PDF</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-indigo-400 shrink-0" />
                    <span>View which doctor accessed your file and when</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-indigo-400 shrink-0" />
                    <span>Emergency card with blood type and allergy alerts</span>
                  </li>
                </ul>
              </div>
              <button
                onClick={() => onOpenAuth('patient', 'register')}
                className="mt-6 w-full py-2.5 rounded-xl bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-200 border border-indigo-500/30 text-xs font-semibold transition-colors"
              >
                Register as Patient
              </button>
            </div>

            {/* For Doctors */}
            <div className="p-8 rounded-3xl bg-slate-900/90 border border-cyan-500/30 flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center mb-4">
                  <Stethoscope className="w-5 h-5" />
                </div>
                <h4 className="text-lg font-bold text-white mb-3">For Doctors</h4>
                <ul className="space-y-2.5 text-xs text-slate-300">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
                    <span>Instant patient lookup using Medical ID</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
                    <span>Cross-hospital chronological consultation timeline</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
                    <span>AI-generated executive clinical summaries</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
                    <span>Medical document scanner with OCR parsing</span>
                  </li>
                </ul>
              </div>
              <button
                onClick={() => onOpenAuth('doctor', 'login')}
                className="mt-6 w-full py-2.5 rounded-xl bg-cyan-600/30 hover:bg-cyan-600/50 text-cyan-200 border border-cyan-500/30 text-xs font-semibold transition-colors"
              >
                Access Doctor Portal
              </button>
            </div>

            {/* For Hospitals */}
            <div className="p-8 rounded-3xl bg-slate-900/90 border border-purple-500/30 flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center mb-4">
                  <Building2 className="w-5 h-5" />
                </div>
                <h4 className="text-lg font-bold text-white mb-3">For Hospital Admins</h4>
                <ul className="space-y-2.5 text-xs text-slate-300">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0" />
                    <span>Approve or reject doctor license verifications</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0" />
                    <span>Monitor facility-wide consultation activity</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0" />
                    <span>Review emergency break-glass compliance audits</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0" />
                    <span>Strict segregation: Zero access to private patient data</span>
                  </li>
                </ul>
              </div>
              <button
                onClick={() => onOpenAuth('hospital_admin', 'login')}
                className="mt-6 w-full py-2.5 rounded-xl bg-purple-600/30 hover:bg-purple-600/50 text-purple-200 border border-purple-500/30 text-xs font-semibold transition-colors"
              >
                Hospital Admin Sign In
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* INDIA MULTI-HOSPITAL DIRECTORY SECTION */}
      <section id="hospitals" className="py-20 bg-slate-900/30 border-t border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <h2 className="text-xs font-bold uppercase tracking-widest text-cyan-400 mb-2">
              Pan-India Interoperability Grid
            </h2>
            <h3 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight mb-3">
              Search Participating Hospitals Across India
            </h3>
            <p className="text-xs sm:text-sm text-slate-400">
              Explore {storage.getHospitals().length} accredited hospitals across India by Hospital Name, MediConnect Hospital ID (`MC-HOSP-XXXX`), Registration ID (`NABH` / `JCI` / `GOV`), City, or State.
            </p>
          </div>

          <HospitalDirectoryView
            hospitals={storage.getHospitals()}
            compact={true}
          />
        </div>
      </section>

      {/* SECURITY & PRIVACY SECTION */}
      <section id="security" className="py-20 bg-slate-950/80 border-t border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="p-8 sm:p-12 rounded-3xl bg-gradient-to-r from-slate-900 via-slate-900/90 to-slate-950 border border-slate-800">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-semibold mb-4">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Healthcare Security & Privacy Standard</span>
                </div>
                <h3 className="text-2xl sm:text-3xl font-extrabold text-white mb-4">
                  Zero Trust, Row Level Security, and Complete Auditability
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed mb-6">
                  Medical records represent humanity's most sensitive data. MediConnect enforces database-level Row Level Security (RLS) policies on Supabase & PostgreSQL so frontend checks can never be bypassed. Every record access is immutably logged with accessor identity, doctor license number, timestamp, and clinical purpose.
                </p>

                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800">
                    <div className="text-white font-semibold">Row-Level Security (RLS)</div>
                    <div className="text-slate-400 text-[11px]">Database enforces access rules directly</div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800">
                    <div className="text-white font-semibold">Consent Verification</div>
                    <div className="text-slate-400 text-[11px]">Patient approval checked before query</div>
                  </div>
                </div>
              </div>

              <div className="p-6 rounded-2xl bg-slate-950 border border-slate-800/80 font-mono text-xs text-slate-300 space-y-2">
                <div className="text-emerald-400 font-bold mb-2">// PostgreSQL RLS Policy Enforcement</div>
                <div className="text-slate-400">CREATE POLICY "Authorized doctors view records"</div>
                <div className="text-slate-400 pl-4">ON public.medical_records FOR SELECT</div>
                <div className="text-slate-400 pl-4">USING (</div>
                <div className="text-cyan-300 pl-8">EXISTS (</div>
                <div className="text-cyan-300 pl-12">SELECT 1 FROM public.access_permissions ap</div>
                <div className="text-cyan-300 pl-12">WHERE ap.doctor_id = auth.uid()</div>
                <div className="text-cyan-300 pl-12">AND ap.permission_status = 'approved'</div>
                <div className="text-cyan-300 pl-8">)</div>
                <div className="text-slate-400 pl-4">);</div>
                <div className="mt-4 pt-4 border-t border-slate-800 text-[11px] text-slate-400">
                  Status: Active Policy • Enforced across all API endpoints
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* INTERACTIVE FAQ */}
      <section id="faq" className="py-20 bg-slate-900/30 border-t border-slate-800/80">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <h2 className="text-xs font-bold uppercase tracking-widest text-cyan-400 mb-2">
              Got Questions?
            </h2>
            <h3 className="text-3xl font-extrabold text-white">
              Frequently Asked Questions
            </h3>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, idx) => (
              <div 
                key={idx}
                className="rounded-2xl bg-slate-900/80 border border-slate-800 overflow-hidden transition-all"
              >
                <button
                  onClick={() => setActiveFaq(activeFaq === idx ? null : idx)}
                  className="w-full p-4 sm:p-5 text-left flex items-center justify-between text-xs sm:text-sm font-semibold text-white hover:text-cyan-300 transition-colors"
                >
                  <span>{faq.q}</span>
                  <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${activeFaq === idx ? 'rotate-180 text-cyan-400' : ''}`} />
                </button>
                {activeFaq === idx && (
                  <div className="px-4 pb-5 sm:px-5 text-xs text-slate-400 leading-relaxed border-t border-slate-800/60 pt-3">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FINAL CALL TO ACTION */}
      <section className="py-20 text-center relative border-t border-slate-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl sm:text-5xl font-extrabold text-white mb-4 tracking-tight">
            Ready to Connect Your Healthcare Identity?
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mb-8 max-w-xl mx-auto">
            Experience cross-hospital medical record sharing today. Join patients and doctors on the unified digital healthcare grid.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <button
              onClick={() => onOpenAuth('patient', 'register')}
              className="px-8 py-3.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-cyan-500/25 transition-all"
            >
              Register & Get Patient ID
            </button>
            <button
              onClick={onExploreDemo}
              className="px-8 py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 text-xs font-semibold transition-all"
            >
              Try Instant Demo
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
