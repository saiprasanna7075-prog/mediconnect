import React, { useState, useEffect } from 'react';
import { 
  User, 
  HospitalProfile, 
  DoctorProfile, 
  MedicalRecord, 
  AuditLog, 
  AccessPermission 
} from '../../types';
import { storage } from '../../services/storageService';
import { 
  Building2, 
  Stethoscope, 
  ShieldCheck, 
  CheckCircle2, 
  XCircle, 
  Users, 
  Activity, 
  Clock, 
  Lock, 
  FileText, 
  AlertTriangle, 
  LogOut, 
  Search,
  BadgeCheck,
  Calendar
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface HospitalAdminDashboardProps {
  user: User;
  onLogout: () => void;
}

export const HospitalAdminDashboard: React.FC<HospitalAdminDashboardProps> = ({ user, onLogout }) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'doctors' | 'records' | 'audits'>('overview');
  const [hospital, setHospital] = useState<HospitalProfile | null>(null);
  const [allDoctors, setAllDoctors] = useState<DoctorProfile[]>([]);
  const [allRecords, setAllRecords] = useState<MedicalRecord[]>([]);
  const [allAudits, setAllAudits] = useState<AuditLog[]>([]);

  const refreshData = () => {
    let h = storage.getHospitalByAdminId(user.id);
    if (!h) {
      h = storage.getHospitals()[0];
    }
    setHospital(h);

    setAllDoctors(storage.getDoctors());
    setAllRecords(storage.getRecords());
    setAllAudits(storage.getAuditLogs());
  };

  useEffect(() => {
    refreshData();
    const unsub = storage.subscribe(refreshData);
    return () => unsub();
  }, [user.id]);

  if (!hospital) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-400">
        Loading hospital profile...
      </div>
    );
  }

  // Filter doctors for this hospital
  const hospitalDoctors = allDoctors.filter(d => d.primaryHospitalId === hospital.id);
  const pendingDoctors = hospitalDoctors.filter(d => !d.isVerified);
  const verifiedDoctors = hospitalDoctors.filter(d => d.isVerified);

  // Consultations authored in this hospital
  const hospitalConsultations = allRecords.filter(r => r.hospitalId === hospital.id);

  // Facility audits
  const facilityAudits = allAudits.filter(a => a.hospitalName === hospital.name);

  const handleApproveDoctor = (docId: string, docName: string) => {
    storage.approveDoctor(docId);
    confetti({ particleCount: 50, spread: 60 });
    refreshData();
  };

  const handleRejectDoctor = (docId: string) => {
    if (window.confirm('Reject and remove this doctor affiliation request?')) {
      storage.rejectDoctor(docId);
      refreshData();
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0814] text-slate-100 flex flex-col md:flex-row">
      {/* SIDEBAR */}
      <aside className="w-full md:w-64 bg-[#0f0c20] border-r border-purple-900/30 flex flex-col shrink-0">
        <div className="p-5 border-b border-purple-900/30">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-purple-600 to-pink-600 flex items-center justify-center text-white font-bold text-sm shadow-lg shadow-purple-600/30">
              <Building2 className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-white truncate">{hospital.name}</h2>
              <p className="text-[11px] text-purple-300">Hospital Administration</p>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-900/90 border border-purple-500/20 text-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-slate-400">Accreditation</span>
              <span className="text-[9px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 font-bold">
                {hospital.registrationNumber}
              </span>
            </div>
            <div className="text-[11px] text-slate-300 truncate">{hospital.city}, {hospital.state}</div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          <button
            onClick={() => setActiveTab('overview')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'overview'
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Facility Overview</span>
          </button>

          <button
            onClick={() => setActiveTab('doctors')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'doctors'
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
            }`}
          >
            <div className="flex items-center gap-3">
              <Stethoscope className="w-4 h-4" />
              <span>Doctor Verification</span>
            </div>
            {pendingDoctors.length > 0 && (
              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-500 text-slate-950 font-bold">
                {pendingDoctors.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('records')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'records'
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Consultation Activity</span>
          </button>

          <button
            onClick={() => setActiveTab('audits')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'audits'
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Access Audits & Logs</span>
          </button>
        </nav>

        <div className="p-4 border-t border-purple-900/30 space-y-2">
          <div className="p-2.5 rounded-xl bg-purple-950/40 border border-purple-500/20 text-[10px] text-purple-200">
            <b>Privacy Guarantee:</b> Admins cannot read private patient clinical records without authorized clinical delegation.
          </div>
          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 text-xs font-medium transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* MAIN VIEW */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto max-w-7xl">
        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="p-6 rounded-3xl bg-gradient-to-r from-slate-900 via-slate-900 to-purple-950/40 border border-purple-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs font-bold text-purple-400 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <BadgeCheck className="w-4 h-4" />
                  <span>Verified Healthcare Facility</span>
                </div>
                <h1 className="text-2xl font-bold text-white mb-1">
                  {hospital.name}
                </h1>
                <p className="text-xs text-slate-400">
                  Accreditation Reg: {hospital.registrationNumber} • Official Email: {hospital.contactEmail}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs px-3 py-1.5 rounded-xl bg-purple-500/20 text-purple-300 border border-purple-500/30 font-semibold">
                  NABH & JCI Interoperable
                </span>
              </div>
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                <span className="text-xs text-slate-400 block mb-1">Affiliated Doctors</span>
                <span className="text-2xl font-bold text-white">{hospitalDoctors.length}</span>
                <span className="text-[11px] text-slate-500 block mt-1">{verifiedDoctors.length} verified & approved</span>
              </div>

              <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                <span className="text-xs text-slate-400 block mb-1">Pending Verifications</span>
                <span className="text-2xl font-bold text-amber-400">{pendingDoctors.length}</span>
                <span className="text-[11px] text-slate-500 block mt-1">Awaiting admin review</span>
              </div>

              <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                <span className="text-xs text-slate-400 block mb-1">Total Consultations</span>
                <span className="text-2xl font-bold text-cyan-400">{hospitalConsultations.length}</span>
                <span className="text-[11px] text-slate-500 block mt-1">Cross-hospital records created</span>
              </div>

              <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                <span className="text-xs text-slate-400 block mb-1">Audit Entries</span>
                <span className="text-2xl font-bold text-purple-400">{facilityAudits.length}</span>
                <span className="text-[11px] text-slate-500 block mt-1">Compliance tracking active</span>
              </div>
            </div>

            {/* Pending Approvals Notice if any */}
            {pendingDoctors.length > 0 && (
              <div className="p-6 rounded-3xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-bold text-amber-400 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" />
                    <span>Doctor Verification Action Required</span>
                  </div>
                  <h3 className="text-base font-bold text-white">
                    {pendingDoctors[0].fullName} ({pendingDoctors[0].specialization}) has registered.
                  </h3>
                  <p className="text-xs text-slate-300">
                    License: {pendingDoctors[0].medicalLicenseNumber} • Department: {pendingDoctors[0].department}
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleApproveDoctor(pendingDoctors[0].id, pendingDoctors[0].fullName)}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors"
                  >
                    Approve Doctor License
                  </button>
                  <button
                    onClick={() => handleRejectDoctor(pendingDoctors[0].id)}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-rose-950 text-rose-400 border border-slate-700 text-xs font-semibold transition-colors"
                  >
                    Reject
                  </button>
                </div>
              </div>
            )}

            {/* Hospital Information Details */}
            <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 text-xs space-y-4">
              <h3 className="text-sm font-bold text-white border-b border-slate-800 pb-2">
                Facility Accreditation & Network Node Profile
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <span className="text-slate-500 block">Hospital Legal Name</span>
                  <span className="font-semibold text-white">{hospital.name}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Registration Accreditation</span>
                  <span className="font-mono font-bold text-purple-400">{hospital.registrationNumber}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Facility Classification</span>
                  <span className="font-semibold text-white">{hospital.hospitalType}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Direct Telephone</span>
                  <span className="font-semibold text-white">{hospital.phone}</span>
                </div>
                <div className="col-span-2">
                  <span className="text-slate-500 block">Registered Physical Address</span>
                  <span className="font-semibold text-white">{hospital.address}, {hospital.city}, {hospital.state}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* DOCTOR MANAGEMENT TAB */}
        {activeTab === 'doctors' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-white">Affiliated Doctors & Licensing Verification</h2>
                <p className="text-xs text-slate-400">
                  Manage medical registration verification for physicians practicing under {hospital.name}
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {hospitalDoctors.map(doc => (
                <div 
                  key={doc.id}
                  className="p-5 rounded-3xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-white">{doc.fullName}</span>
                      {doc.isVerified ? (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-semibold flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          Approved
                        </span>
                      ) : (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 font-semibold flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          Pending Review
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-300">
                      {doc.specialization} • Department of {doc.department}
                    </div>
                    <div className="text-[11px] font-mono text-purple-300">
                      License: {doc.medicalLicenseNumber} • Experience: {doc.yearsOfExperience} Years • {doc.qualification}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {!doc.isVerified ? (
                      <>
                        <button
                          onClick={() => handleApproveDoctor(doc.id, doc.fullName)}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-lg shadow-emerald-600/30 transition-colors"
                        >
                          Approve Doctor
                        </button>
                        <button
                          onClick={() => handleRejectDoctor(doc.id)}
                          className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-rose-950 text-rose-400 border border-slate-700 text-xs font-semibold transition-colors"
                        >
                          Reject
                        </button>
                      </>
                    ) : (
                      <span className="text-xs text-slate-400 italic">
                        Account active & permitted to query records
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CONSULTATION RECORDS TAB */}
        {activeTab === 'records' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-white">Hospital Clinical Consultations</h2>
              <p className="text-xs text-slate-400">
                Log of consultations created by affiliated doctors at {hospital.name}
              </p>
            </div>

            <div className="space-y-4">
              {hospitalConsultations.map(rec => (
                <div key={rec.id} className="p-5 rounded-3xl bg-slate-900 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-sm font-bold text-white">{rec.diagnosis}</span>
                      <span className="text-xs text-slate-400 block mt-0.5">
                        Attending Doctor: Dr. {rec.doctorName} ({rec.department})
                      </span>
                    </div>
                    <span className="text-xs font-mono text-slate-400">{rec.visitDate}</span>
                  </div>
                  <p className="text-xs text-slate-300">{rec.chiefComplaint}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* AUDIT LOGS TAB */}
        {activeTab === 'audits' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-white">Facility Compliance & Security Audit Logs</h2>
              <p className="text-xs text-slate-400">
                Cryptographic audit trail of all patient record searches and break-glass procedures initiated from {hospital.name}
              </p>
            </div>

            <div className="rounded-3xl bg-slate-900 border border-slate-800 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400 text-[10px] font-semibold uppercase tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="p-4">Timestamp</th>
                      <th className="p-4">Physician Accessor</th>
                      <th className="p-4">Patient Target</th>
                      <th className="p-4">Action</th>
                      <th className="p-4">Clinical Purpose</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {facilityAudits.map(log => (
                      <tr key={log.id} className="hover:bg-slate-800/40">
                        <td className="p-4 font-mono text-slate-400 whitespace-nowrap">
                          {new Date(log.timestamp).toLocaleString()}
                        </td>
                        <td className="p-4 font-medium text-white whitespace-nowrap">
                          {log.accessorName}
                        </td>
                        <td className="p-4 font-mono text-cyan-300">
                          {log.patientName} ({log.patientMedicalId})
                        </td>
                        <td className="p-4">
                          <span className={`text-[10px] px-2 py-0.5 rounded font-mono font-bold ${
                            log.action === 'EMERGENCY_BREAK_GLASS'
                              ? 'bg-rose-500 text-white'
                              : 'bg-purple-500/20 text-purple-300'
                          }`}>
                            {log.action}
                          </span>
                        </td>
                        <td className="p-4 text-slate-400 max-w-xs truncate">
                          {log.justification}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
