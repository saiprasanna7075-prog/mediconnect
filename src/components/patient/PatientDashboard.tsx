import React, { useState, useEffect } from 'react';
import { 
  User, 
  PatientProfile, 
  MedicalRecord, 
  Prescription, 
  LabReport, 
  Allergy, 
  MedicalCondition, 
  AccessPermission, 
  AuditLog,
  HospitalProfile,
  DoctorProfile,
  Appointment
} from '../../types';
import { storage } from '../../services/storageService';
import { checkCloudSyncStatus } from '../../services/cloudSyncService';
import { generateMedicalReportPDF, generatePrescriptionPDF } from '../../services/pdfService';
import { formatHospitalDestination, getGoogleMapsDirectionsUrl } from '../../services/hospitalSearchService';
import { QRCodeModal } from '../common/QRCodeModal';
import { DocumentUploadModal } from '../common/DocumentUploadModal';
import { DocumentPreviewModal } from '../common/DocumentPreviewModal';
import { SearchableHospitalSelect } from '../common/SearchableHospitalSelect';
import { HospitalDirectoryView } from '../common/HospitalDirectoryView';
import { 
  LayoutDashboard, 
  User as UserIcon, 
  FileText, 
  Clock, 
  Pill, 
  FlaskConical, 
  AlertTriangle, 
  Share2, 
  History, 
  Settings, 
  LogOut, 
  QrCode, 
  Download, 
  Upload, 
  Plus, 
  Trash2, 
  ShieldCheck, 
  Building2, 
  Calendar, 
  Heart, 
  Activity, 
  CheckCircle2, 
  XCircle, 
  Copy, 
  Check, 
  ChevronRight,
  Filter,
  Eye,
  Lock,
  Search,
  Stethoscope,
  MapPin,
  Navigation,
  ExternalLink,
  Edit3,
  Save,
  X,
  RefreshCw
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  CartesianGrid 
} from 'recharts';
import confetti from 'canvas-confetti';

interface PatientDashboardProps {
  user: User;
  onLogout: () => void;
}

export const PatientDashboard: React.FC<PatientDashboardProps> = ({ user, onLogout }) => {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [patient, setPatient] = useState<PatientProfile | null>(null);
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [labs, setLabs] = useState<LabReport[]>([]);
  const [allergies, setAllergies] = useState<Allergy[]>([]);
  const [conditions, setConditions] = useState<MedicalCondition[]>([]);
  const [permissions, setPermissions] = useState<AccessPermission[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [hospitals, setHospitals] = useState<HospitalProfile[]>([]);
  const [doctors, setDoctors] = useState<DoctorProfile[]>([]);

  // Modals & UI States
  const [showQRModal, setShowQRModal] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [hospitalFilter, setHospitalFilter] = useState('ALL');
  const [selectedRecordForDetail, setSelectedRecordForDetail] = useState<MedicalRecord | null>(null);

  // New Permission Modal / Form state
  const [showGrantModal, setShowGrantModal] = useState(false);
  const [grantHospitalId, setGrantHospitalId] = useState('');
  const [grantDoctorId, setGrantDoctorId] = useState('');
  const [grantDurationDays, setGrantDurationDays] = useState<number | undefined>(30);
  const [grantReason, setGrantReason] = useState('Routine consultation and medical history access');

  // Lab Report Upload & Preview modals
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [preselectedUploadHospitalId, setPreselectedUploadHospitalId] = useState<string | undefined>(undefined);
  const [previewReport, setPreviewReport] = useState<LabReport | null>(null);
  const [doctorSearchQuery, setDoctorSearchQuery] = useState('');
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);
  const [cloudSyncReady, setCloudSyncReady] = useState(false);

  // Patient Profile Editing
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileSavedMsg, setProfileSavedMsg] = useState<string | null>(null);
  const [editProfileForm, setEditProfileForm] = useState({
    fullName: '',
    phone: '',
    dateOfBirth: '',
    gender: 'Male' as PatientProfile['gender'],
    bloodGroup: 'O+' as PatientProfile['bloodGroup'],
    city: '',
    address: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    emergencyContactRelation: '',
    isOrganDonor: true
  });

  // New Allergy form state
  const [showAddAllergyModal, setShowAddAllergyModal] = useState(false);
  const [allergenName, setAllergenName] = useState('');
  const [allergenType, setAllergenType] = useState<'Drug' | 'Food' | 'Environmental' | 'Other'>('Drug');
  const [allergenSeverity, setAllergenSeverity] = useState<'High' | 'Moderate' | 'Low'>('High');
  const [allergenReaction, setAllergenReaction] = useState('');

  // Appointments & Medication Schedule state
  const todayIso = new Date().toISOString().split('T')[0];
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [takenDoseKeys, setTakenDoseKeys] = useState<string[]>([]);
  const [showBookModal, setShowBookModal] = useState(false);
  const [bookingDoctor, setBookingDoctor] = useState<DoctorProfile | null>(null);
  const [bookingForm, setBookingForm] = useState({
    appointmentDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    timeSlot: '10:30 AM',
    visitType: 'OPD' as Appointment['visitType'],
    reason: ''
  });
  const [appointmentBanner, setAppointmentBanner] = useState<string | null>(null);

  // Refresh data from storage
  const refreshData = () => {
    let p = storage.getPatientByUserId(user.id);
    if (!p) {
      p = storage.getPatients().find(pat => pat.email.toLowerCase() === user.email.toLowerCase());
    }
    setPatient(p || null);

    if (p) {
      setRecords(storage.getRecordsByPatientId(p.id));
      setPrescriptions(storage.getPrescriptionsByPatientId(p.id));
      setLabs(storage.getLabReportsByPatientId(p.id));
      setAllergies(storage.getAllergiesByPatientId(p.id));
      setConditions(storage.getConditionsByPatientId(p.id));
      setPermissions(storage.getPermissionsByPatientId(p.id));
      setAuditLogs(storage.getAuditLogsByPatientId(p.id));
      setAppointments(storage.getAppointmentsByPatientId(p.id));
      setTakenDoseKeys(storage.getMedicationTakenKeys(p.id, todayIso));
    }
    setHospitals(storage.getHospitals());
    setDoctors(storage.getDoctors());
  };

  const syncFromCloud = async (medicalIdOverride?: string) => {
    const targetMedicalId = (medicalIdOverride || patient?.medicalId || '').trim().toUpperCase();
    if (!targetMedicalId) return;
    setIsSyncingCloud(true);
    try {
      await storage.findPatientAcrossDevices(targetMedicalId);
      const ready = await checkCloudSyncStatus();
      setCloudSyncReady(ready);
      refreshData();
    } finally {
      setIsSyncingCloud(false);
    }
  };

  useEffect(() => {
    refreshData();
    void storage.syncDoctorsFromCloud();
    const initialPatient =
      storage.getPatientByUserId(user.id) ||
      storage.getPatients().find(pat => pat.email.toLowerCase() === user.email.toLowerCase());
    if (initialPatient?.medicalId) {
      // Ensure newly registered profile is pushed and any doctor requests are pulled
      void storage.syncPatientToCloudAsync(initialPatient.id).then(() => syncFromCloud(initialPatient.medicalId));
    }

    const unsubscribe = storage.subscribe(refreshData);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState !== 'hidden') {
        const currentPat =
          storage.getPatientByUserId(user.id) ||
          storage.getPatients().find(pat => pat.email.toLowerCase() === user.email.toLowerCase());
        if (currentPat?.medicalId) {
          void syncFromCloud(currentPat.medicalId);
        }
      }
    };
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    const pollInterval = window.setInterval(() => {
      const currentPat =
        storage.getPatientByUserId(user.id) ||
        storage.getPatients().find(pat => pat.email.toLowerCase() === user.email.toLowerCase());
      if (currentPat?.medicalId) {
        void storage.findPatientAcrossDevices(currentPat.medicalId);
      }
    }, 6000);

    return () => {
      unsubscribe();
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.clearInterval(pollInterval);
    };
  }, [user.id]);

  useEffect(() => {
    if (activeTab === 'sharing' && patient?.medicalId) {
      void syncFromCloud(patient.medicalId);
    }
  }, [activeTab, patient?.medicalId]);

  if (!patient) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-400">
        Loading patient profile...
      </div>
    );
  }

  const handleCopyId = () => {
    navigator.clipboard.writeText(patient.medicalId);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  const handleDownloadFullReport = () => {
    generateMedicalReportPDF(patient, records, prescriptions, allergies, conditions);
  };

  const handleDownloadSinglePrescription = (rx: Prescription) => {
    generatePrescriptionPDF(patient, rx);
  };

  const handleGrantAccessSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!grantHospitalId) return;

    storage.grantPermission({
      patientId: patient.id,
      doctorId: grantDoctorId || undefined,
      hospitalId: grantHospitalId,
      durationDays: grantDurationDays,
      requestReason: grantReason
    });

    confetti({ particleCount: 50, spread: 60 });
    setShowGrantModal(false);
    refreshData();
  };

  const handleRevokePermission = (permId: string) => {
    if (window.confirm('Are you sure you want to revoke this hospital/doctor access?')) {
      storage.revokePermission(permId);
      refreshData();
    }
  };

  const handleApproveRequest = (permId: string) => {
    storage.approveAccessRequest(permId, 30);
    confetti({ particleCount: 40, spread: 50 });
    refreshData();
  };

  const handleRejectRequest = (permId: string) => {
    storage.rejectAccessRequest(permId);
    refreshData();
  };

  const handleDeleteLabReport = (lab: LabReport) => {
    if (window.confirm(`Delete "${lab.fileName || lab.testName}" from your medical records?`)) {
      storage.deleteLabReport(lab.id, patient.id);
      refreshData();
    }
  };

  const handleAddAllergySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!allergenName) return;

    storage.addAllergy({
      patientId: patient.id,
      allergen: allergenName,
      allergyType: allergenType,
      severity: allergenSeverity,
      reactionDescription: allergenReaction,
      diagnosedDate: new Date().toISOString().split('T')[0]
    });

    setShowAddAllergyModal(false);
    setAllergenName('');
    setAllergenReaction('');
    refreshData();
  };

  // Vitals Trend Chart Data
  const vitalsChartData = records
    .slice()
    .reverse()
    .map(r => ({
      date: r.visitDate.substring(5),
      systolic: r.vitals.systolicBp,
      diastolic: r.vitals.diastolicBp,
      heartRate: r.vitals.heartRate
    }));

  const filteredRecords = hospitalFilter === 'ALL'
    ? records
    : records.filter(r => r.hospitalId === hospitalFilter);

  const pendingRequests = permissions.filter(p => p.permissionStatus === 'pending');

  const navItems = [
    { id: 'dashboard', label: 'Dashboard Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'profile', label: 'My Profile & ID', icon: <UserIcon className="w-4 h-4" /> },
    { id: 'history', label: 'Medical History', icon: <FileText className="w-4 h-4" />, count: records.length },
    { id: 'prescriptions', label: 'Prescriptions', icon: <Pill className="w-4 h-4" />, count: prescriptions.length },
    { id: 'reports', label: 'Lab Reports', icon: <FlaskConical className="w-4 h-4" />, count: labs.length },
    { id: 'allergies', label: 'Allergies & Conditions', icon: <AlertTriangle className="w-4 h-4" />, count: allergies.length },
    {
      id: 'sharing',
      label: 'Share Records',
      icon: <Share2 className="w-4 h-4" />,
      count: permissions.filter(p => p.permissionStatus === 'approved').length,
      pendingBadge: pendingRequests.length > 0 ? `${pendingRequests.length} req` : undefined
    },
    { id: 'doctors', label: 'Doctors & Hospitals', icon: <Stethoscope className="w-4 h-4" />, count: doctors.length },
    { id: 'appointments', label: 'Appointments', icon: <Calendar className="w-4 h-4" />, count: appointments.filter(a => a.status !== 'cancelled' && a.status !== 'completed').length },
    { id: 'hospitals', label: 'India Hospitals', icon: <Building2 className="w-4 h-4" />, count: hospitals.length },
    { id: 'audit', label: 'Access History & Audit', icon: <History className="w-4 h-4" />, count: auditLogs.length },
  ];

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col md:flex-row">
      {/* SIDEBAR NAVIGATION */}
      <aside className="w-full md:w-64 bg-slate-950/80 border-r border-slate-800/80 flex flex-col shrink-0">
        {/* Patient Identity Badge in Sidebar */}
        <div className="p-5 border-b border-slate-800/80">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center text-white font-bold text-sm shadow-lg shadow-indigo-600/30">
              {patient.fullName.charAt(0)}
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-white truncate">
                {user.username ? `@${user.username}` : patient.fullName}
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                {user.username && user.username !== patient.fullName ? `${patient.fullName} • ` : ''}Patient Account
              </p>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-900 border border-indigo-500/30 flex items-center justify-between">
            <div>
              <span className="text-[9px] font-bold text-indigo-400 uppercase tracking-wider block">
                Digital Medical ID
              </span>
              <span className="font-mono text-xs font-bold text-white tracking-wider">
                {patient.medicalId}
              </span>
            </div>
            <button
              onClick={handleCopyId}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
              title="Copy ID"
            >
              {copiedId ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all ${
                activeTab === item.id
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <div className="flex items-center gap-3">
                {item.icon}
                <span>{item.label}</span>
              </div>
              {'pendingBadge' in item && item.pendingBadge ? (
                <span className="text-[10px] px-1.5 py-0.5 rounded-full font-mono font-bold bg-amber-500 text-slate-950 animate-pulse">
                  {item.pendingBadge}
                </span>
              ) : (
                item.count !== undefined && item.count > 0 && (
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono font-bold ${
                    activeTab === item.id ? 'bg-indigo-700 text-white' : 'bg-slate-800 text-slate-400'
                  }`}>
                    {item.count}
                  </span>
                )
              )}
            </button>
          ))}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-slate-800/80 space-y-2">
          <button
            onClick={() => setShowQRModal(true)}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-xs font-medium transition-colors"
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>Show Digital QR Card</span>
          </button>
          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 text-xs font-medium transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto max-w-7xl">
        {/* OVERVIEW / DASHBOARD TAB */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Top Header Card */}
            <div className="p-6 rounded-3xl bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950/40 border border-indigo-500/25 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-indigo-400 text-xs font-semibold uppercase tracking-wider mb-1">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Unified Medical Identity Passport</span>
                </div>
                <h1 className="text-2xl font-bold text-white mb-1">
                  Welcome, {user.username ? `@${user.username}` : patient.fullName}
                </h1>
                <p className="text-xs text-slate-400">
                  Your medical history is securely synchronized across {new Set(records.map(r => r.hospitalName)).size || 1} hospital network(s).
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={() => setShowQRModal(true)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold flex items-center gap-2 border border-slate-700 transition-colors"
                >
                  <QrCode className="w-4 h-4 text-cyan-400" />
                  <span>Show QR ID</span>
                </button>
                <button
                  onClick={handleDownloadFullReport}
                  className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-indigo-600/30 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Health Record PDF</span>
                </button>
              </div>
            </div>

            {/* Pending Doctor Access Requests Alert Banner */}
            {pendingRequests.length > 0 && (
              <div className="p-4 rounded-2xl bg-amber-500/15 border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-amber-200 uppercase tracking-wider">
                      {pendingRequests.length} Pending Doctor Access Request{pendingRequests.length > 1 ? 's' : ''}
                    </div>
                    <p className="text-xs text-amber-100/90 mt-0.5">
                      {pendingRequests
                        .map(r => `${r.doctorName ? (r.doctorName.startsWith('Dr.') ? r.doctorName : `Dr. ${r.doctorName}`) : 'Doctor'} (${r.hospitalName})`)
                        .join(', ')}{' '}
                      requested consent to view your MediConnect records.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleApproveRequest(pendingRequests[0].id)}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
                  >
                    Approve (30d)
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('sharing')}
                    className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-200 border border-amber-500/30 text-xs font-semibold transition-colors"
                  >
                    Review All
                  </button>
                </div>
              </div>
            )}

            {/* Critical Allergy Alert Banner */}
            {allergies.some(a => a.severity === 'High') && (
              <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <div className="text-xs font-bold text-rose-300 uppercase tracking-wider">
                    High-Severity Drug Allergy Alert
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5">
                    {allergies
                      .filter(a => a.severity === 'High')
                      .map(a => `${a.allergen}: ${a.reactionDescription}`)
                      .join(' | ')}
                  </p>
                </div>
              </div>
            )}

            {/* Quick Metrics Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-medium">Hospital Consultations</span>
                  <Activity className="w-4 h-4 text-indigo-400" />
                </div>
                <div className="text-2xl font-bold text-white">{records.length}</div>
                <div className="text-[11px] text-slate-500 mt-1">Cross-hospital records</div>
              </div>

              <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-medium">Active Prescriptions</span>
                  <Pill className="w-4 h-4 text-cyan-400" />
                </div>
                <div className="text-2xl font-bold text-white">
                  {prescriptions.filter(p => p.isActive).length}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">Ongoing medications</div>
              </div>

              <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-medium">Diagnostic Lab Reports</span>
                  <FlaskConical className="w-4 h-4 text-teal-400" />
                </div>
                <div className="text-2xl font-bold text-white">{labs.length}</div>
                <div className="text-[11px] text-slate-500 mt-1">
                  {labs.filter(l => l.isAbnormal).length} flagged abnormal
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-medium">Authorized Doctors</span>
                  <Share2 className="w-4 h-4 text-purple-400" />
                </div>
                <div className="text-2xl font-bold text-white">
                  {permissions.filter(p => p.permissionStatus === 'approved').length}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">Active data shares</div>
              </div>
            </div>

            {/* Blood Pressure & Heart Rate Trends Chart */}
            {vitalsChartData.length > 0 && (
              <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-bold text-white">Vitals & Hemodynamics Trend</h3>
                    <p className="text-xs text-slate-400">Chronological Blood Pressure and Heart Rate across visits</p>
                  </div>
                  <div className="flex items-center gap-4 text-xs font-medium">
                    <span className="flex items-center gap-1.5 text-cyan-400">
                      <span className="w-2.5 h-2.5 rounded-full bg-cyan-400"></span> Systolic BP
                    </span>
                    <span className="flex items-center gap-1.5 text-indigo-400">
                      <span className="w-2.5 h-2.5 rounded-full bg-indigo-400"></span> Diastolic BP
                    </span>
                    <span className="flex items-center gap-1.5 text-rose-400">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-400"></span> Heart Rate
                    </span>
                  </div>
                </div>

                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={vitalsChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="date" stroke="#64748b" fontSize={11} />
                      <YAxis stroke="#64748b" fontSize={11} domain={[50, 160]} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '11px' }} />
                      <Line type="monotone" dataKey="systolic" stroke="#06b6d4" strokeWidth={2.5} dot={{ r: 4 }} />
                      <Line type="monotone" dataKey="diastolic" stroke="#6366f1" strokeWidth={2.5} dot={{ r: 4 }} />
                      <Line type="monotone" dataKey="heartRate" stroke="#f43f5e" strokeWidth={2} dot={{ r: 3 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* Recent Medical Consultations & Active Access Shares */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Left: Recent Consultations */}
              <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold text-white">Recent Hospital Encounters</h3>
                  <button
                    onClick={() => setActiveTab('history')}
                    className="text-xs text-indigo-400 hover:text-indigo-300 font-medium"
                  >
                    View All Timeline →
                  </button>
                </div>

                <div className="space-y-3">
                  {records.slice(0, 3).map(rec => (
                    <div
                      key={rec.id}
                      onClick={() => {
                        setSelectedRecordForDetail(rec);
                        setActiveTab('history');
                      }}
                      className="p-3.5 rounded-2xl bg-slate-950/60 hover:bg-slate-800/60 border border-slate-800 cursor-pointer transition-all group"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold text-white group-hover:text-cyan-300 transition-colors">
                          {rec.diagnosis}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">{rec.visitDate}</span>
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {rec.hospitalName} • {rec.doctorName} ({rec.department})
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right: Active Sharing Permissions */}
              <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold text-white">Active Doctor & Hospital Access</h3>
                  <button
                    onClick={() => setActiveTab('sharing')}
                    className="text-xs text-indigo-400 hover:text-indigo-300 font-medium"
                  >
                    Manage Sharing →
                  </button>
                </div>

                <div className="space-y-3">
                  {permissions.filter(p => p.permissionStatus === 'approved').slice(0, 3).map(perm => (
                    <div
                      key={perm.id}
                      className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800 flex items-center justify-between"
                    >
                      <div>
                        <div className="text-xs font-bold text-white">
                          {perm.doctorName ? (perm.doctorName.startsWith('Dr.') ? perm.doctorName : `Dr. ${perm.doctorName}`) : perm.hospitalName}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {perm.hospitalName} • Access: <span className="text-cyan-300">{perm.accessType}</span>
                        </div>
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-semibold">
                        Authorized
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* PROFILE TAB */}
        {activeTab === 'profile' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-white">Personal Profile &amp; Emergency Info</h2>
                <p className="text-xs text-slate-400">
                  Verified digital medical identity registered on MediConnect network (QR Card updates automatically when details are saved)
                </p>
              </div>
              <div className="flex items-center gap-2">
                {!isEditingProfile && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditProfileForm({
                        fullName: patient.fullName,
                        phone: patient.phone,
                        dateOfBirth: patient.dateOfBirth,
                        gender: patient.gender,
                        bloodGroup: patient.bloodGroup,
                        city: patient.city || '',
                        address: patient.address || '',
                        emergencyContactName: patient.emergencyContactName,
                        emergencyContactPhone: patient.emergencyContactPhone,
                        emergencyContactRelation: patient.emergencyContactRelation,
                        isOrganDonor: patient.isOrganDonor
                      });
                      setIsEditingProfile(true);
                    }}
                    className="px-4 py-2 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/35 border border-cyan-500/40 text-cyan-200 text-xs font-semibold flex items-center gap-2 transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit Details</span>
                  </button>
                )}
                <button
                  onClick={() => setShowQRModal(true)}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-2"
                >
                  <QrCode className="w-4 h-4" />
                  <span>Show QR Code</span>
                </button>
              </div>
            </div>

            {profileSavedMsg && (
              <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-200 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{profileSavedMsg}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setProfileSavedMsg(null)}
                  className="text-emerald-300 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {isEditingProfile ? (
              <form
                onSubmit={e => {
                  e.preventDefault();
                  const updated = storage.updatePatientProfile(patient.id, editProfileForm);
                  if (updated) {
                    setPatient(updated);
                    setIsEditingProfile(false);
                    setProfileSavedMsg('Your details and Digital QR Medical Card have been updated!');
                    confetti({ particleCount: 40, spread: 60 });
                    setTimeout(() => setProfileSavedMsg(null), 5000);
                  }
                }}
                className="grid grid-cols-1 md:grid-cols-2 gap-6"
              >
                {/* Edit Demographics Card */}
                <div className="p-6 rounded-3xl bg-slate-900 border border-cyan-500/40 space-y-4 text-xs">
                  <h3 className="text-sm font-bold text-white border-b border-slate-800 pb-2 flex items-center gap-2">
                    <Edit3 className="w-4 h-4 text-cyan-400" />
                    <span>Edit Demographic Details</span>
                  </h3>

                  <div>
                    <label className="block text-slate-400 mb-1">Full Legal Name *</label>
                    <input
                      type="text"
                      required
                      value={editProfileForm.fullName}
                      onChange={e => setEditProfileForm({ ...editProfileForm, fullName: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 focus:border-cyan-500 text-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-400 mb-1">Phone Number *</label>
                      <input
                        type="tel"
                        required
                        value={editProfileForm.phone}
                        onChange={e => setEditProfileForm({ ...editProfileForm, phone: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 focus:border-cyan-500 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1">Date of Birth *</label>
                      <input
                        type="date"
                        required
                        value={editProfileForm.dateOfBirth}
                        onChange={e => setEditProfileForm({ ...editProfileForm, dateOfBirth: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 focus:border-cyan-500 text-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-400 mb-1">Gender</label>
                      <select
                        value={editProfileForm.gender}
                        onChange={e => setEditProfileForm({ ...editProfileForm, gender: e.target.value as PatientProfile['gender'] })}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1">Blood Group</label>
                      <select
                        value={editProfileForm.bloodGroup}
                        onChange={e => setEditProfileForm({ ...editProfileForm, bloodGroup: e.target.value as PatientProfile['bloodGroup'] })}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                      >
                        <option value="A+">A+</option>
                        <option value="A-">A-</option>
                        <option value="B+">B+</option>
                        <option value="B-">B-</option>
                        <option value="AB+">AB+</option>
                        <option value="AB-">AB-</option>
                        <option value="O+">O+</option>
                        <option value="O-">O-</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-400 mb-1">City</label>
                      <input
                        type="text"
                        value={editProfileForm.city}
                        onChange={e => setEditProfileForm({ ...editProfileForm, city: e.target.value })}
                        placeholder="e.g. Hyderabad, Mumbai"
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                      />
                    </div>
                    <div className="flex items-end pb-2">
                      <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                        <input
                          type="checkbox"
                          checked={editProfileForm.isOrganDonor}
                          onChange={e => setEditProfileForm({ ...editProfileForm, isOrganDonor: e.target.checked })}
                          className="rounded border-slate-600 bg-slate-950 text-cyan-500"
                        />
                        <span>Registered Organ Donor</span>
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Residential Address</label>
                    <input
                      type="text"
                      value={editProfileForm.address}
                      onChange={e => setEditProfileForm({ ...editProfileForm, address: e.target.value })}
                      placeholder="House / Street / Locality"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                    />
                  </div>
                </div>

                {/* Edit Emergency Contact Card */}
                <div className="p-6 rounded-3xl bg-slate-900 border border-cyan-500/40 space-y-4 text-xs flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 text-rose-400 font-bold uppercase tracking-wider border-b border-slate-800 pb-2">
                      <Heart className="w-4 h-4" />
                      <span>Edit Emergency Medical Contact</span>
                    </div>

                    <div>
                      <label className="block text-slate-400 mb-1">Primary Contact Name *</label>
                      <input
                        type="text"
                        required
                        value={editProfileForm.emergencyContactName}
                        onChange={e => setEditProfileForm({ ...editProfileForm, emergencyContactName: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-400 mb-1">Relationship *</label>
                        <input
                          type="text"
                          required
                          value={editProfileForm.emergencyContactRelation}
                          onChange={e => setEditProfileForm({ ...editProfileForm, emergencyContactRelation: e.target.value })}
                          placeholder="e.g. Spouse, Father, Mother"
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-400 mb-1">Emergency Phone *</label>
                        <input
                          type="tel"
                          required
                          value={editProfileForm.emergencyContactPhone}
                          onChange={e => setEditProfileForm({ ...editProfileForm, emergencyContactPhone: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3 pt-4 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={() => setIsEditingProfile(false)}
                      className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold flex items-center justify-center gap-1.5 shadow-lg shadow-cyan-600/25"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Save Changes</span>
                    </button>
                  </div>
                </div>
              </form>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Profile Card */}
                <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
                  <h3 className="text-sm font-bold text-white border-b border-slate-800 pb-2">
                    Demographic Details
                  </h3>

                  <div className="grid grid-cols-2 gap-4 text-xs">
                    <div>
                      <span className="text-slate-500 block">Full Legal Name</span>
                      <span className="font-semibold text-white">{patient.fullName}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Patient Medical ID</span>
                      <span className="font-mono font-bold text-cyan-400">{patient.medicalId}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Date of Birth</span>
                      <span className="font-semibold text-white">{patient.dateOfBirth}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Gender</span>
                      <span className="font-semibold text-white">{patient.gender}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Blood Group</span>
                      <span className="font-bold text-rose-400 text-sm">{patient.bloodGroup}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Organ Donor Status</span>
                      <span className="font-semibold text-emerald-400">
                        {patient.isOrganDonor ? 'Registered Donor' : 'Not Registered'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Email Address</span>
                      <span className="font-semibold text-white">{patient.email}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Phone Number</span>
                      <span className="font-semibold text-white">{patient.phone}</span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-slate-500 block">Residential City / Address</span>
                      <span className="font-semibold text-white">
                        {[patient.address, patient.city].filter(Boolean).join(', ') || 'New Delhi, India'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Emergency Profile Card */}
                <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
                  <div className="flex items-center gap-2 text-rose-400 text-xs font-bold uppercase tracking-wider border-b border-slate-800 pb-2">
                    <Heart className="w-4 h-4" />
                    <span>Emergency Medical Contact</span>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div>
                      <span className="text-slate-500 block">Primary Contact Person</span>
                      <span className="font-semibold text-white text-sm">
                        {patient.emergencyContactName} ({patient.emergencyContactRelation})
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Emergency Phone Number</span>
                      <span className="font-mono font-bold text-white text-sm">
                        {patient.emergencyContactPhone}
                      </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 mt-4 space-y-2">
                      <div className="text-[11px] font-bold text-slate-300">
                        Emergency Room Break-Glass Protocol
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        In life-threatening situations where consent cannot be given, accredited trauma doctors can activate the Break-Glass override. Every break-glass action creates an immediate permanent audit entry.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* MEDICAL HISTORY TIMELINE TAB */}
        {activeTab === 'history' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-white">Chronological Medical History</h2>
                <p className="text-xs text-slate-400">
                  Comprehensive multi-hospital timeline linking diagnoses, doctor notes, and prescriptions
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
                {/* Searchable Hospital Filter */}
                <div className="w-full sm:w-72">
                  <SearchableHospitalSelect
                    hospitals={hospitals}
                    value={hospitalFilter}
                    onChange={setHospitalFilter}
                    includeAllOption={true}
                    allOptionLabel={`All Network Hospitals (${hospitals.length})`}
                    placeholder="Filter history by hospital name or ID..."
                  />
                </div>

                <button
                  onClick={handleDownloadFullReport}
                  className="px-3.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </button>
              </div>
            </div>

            {/* Detailed Record Modal if clicked */}
            {selectedRecordForDetail && (
              <div className="p-6 rounded-3xl bg-slate-900 border border-cyan-500/40 shadow-2xl relative animate-in fade-in duration-200">
                <button
                  onClick={() => setSelectedRecordForDetail(null)}
                  className="absolute top-5 right-5 text-slate-400 hover:text-white text-xs font-semibold"
                >
                  ✕ Close Details
                </button>

                <div className="flex items-center gap-2 text-cyan-400 text-xs font-bold uppercase tracking-wider mb-2">
                  <Building2 className="w-4 h-4" />
                  <span>{selectedRecordForDetail.hospitalName} • {selectedRecordForDetail.department}</span>
                </div>

                <h3 className="text-lg font-bold text-white mb-1">
                  Diagnosis: {selectedRecordForDetail.diagnosis}
                </h3>
                <p className="text-xs text-slate-400 mb-4">
                  Visit Date: {selectedRecordForDetail.visitDate} • Doctor: {selectedRecordForDetail.doctorName}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs mb-4">
                  <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                      Chief Complaint & Symptoms
                    </span>
                    <p className="text-slate-200">{selectedRecordForDetail.chiefComplaint}</p>
                    {selectedRecordForDetail.symptoms && (
                      <p className="text-slate-400 text-[11px] mt-1">{selectedRecordForDetail.symptoms}</p>
                    )}
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                      Vitals Recorded at Visit
                    </span>
                    <div className="grid grid-cols-3 gap-2 mt-2">
                      <div className="p-2 rounded bg-slate-900 text-center">
                        <span className="text-[10px] text-slate-500 block">BP (mmHg)</span>
                        <span className="font-bold text-white">
                          {selectedRecordForDetail.vitals.systolicBp}/{selectedRecordForDetail.vitals.diastolicBp}
                        </span>
                      </div>
                      <div className="p-2 rounded bg-slate-900 text-center">
                        <span className="text-[10px] text-slate-500 block">Pulse</span>
                        <span className="font-bold text-white">{selectedRecordForDetail.vitals.heartRate} bpm</span>
                      </div>
                      <div className="p-2 rounded bg-slate-900 text-center">
                        <span className="text-[10px] text-slate-500 block">SpO2</span>
                        <span className="font-bold text-white">{selectedRecordForDetail.vitals.spo2Percent}%</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-xs">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Clinical Examination & Treatment Plan
                  </span>
                  <p className="text-slate-300 leading-relaxed mb-2">
                    {selectedRecordForDetail.clinicalNotes}
                  </p>
                  <p className="text-cyan-300 font-medium">
                    Plan: {selectedRecordForDetail.treatmentPlan}
                  </p>
                </div>
              </div>
            )}

            {/* Timeline Nodes */}
            <div className="relative pl-6 sm:pl-8 border-l-2 border-indigo-500/30 space-y-8">
              {filteredRecords.map((rec) => (
                <div key={rec.id} className="relative group">
                  {/* Timeline bullet */}
                  <div className="absolute -left-[31px] sm:-left-[39px] top-1.5 w-5 h-5 rounded-full bg-slate-950 border-2 border-indigo-400 flex items-center justify-center">
                    <div className="w-2 h-2 rounded-full bg-indigo-400"></div>
                  </div>

                  <div className="p-5 sm:p-6 rounded-3xl bg-slate-900 border border-slate-800 hover:border-indigo-500/40 transition-all">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-white">{rec.diagnosis}</span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-semibold">
                            {rec.visitType}
                          </span>
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          {rec.hospitalName} • Dr. {rec.doctorName} ({rec.department})
                        </div>
                      </div>
                      <div className="text-xs text-slate-400 font-mono flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-500" />
                        <span>{rec.visitDate}</span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed mb-3">
                      {rec.clinicalNotes}
                    </p>

                    <div className="flex items-center justify-between pt-3 border-t border-slate-800 text-xs">
                      <span className="text-slate-400 font-mono text-[11px]">
                        BP: {rec.vitals.systolicBp}/{rec.vitals.diastolicBp} | Pulse: {rec.vitals.heartRate} bpm
                      </span>
                      <button
                        onClick={() => setSelectedRecordForDetail(rec)}
                        className="text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1"
                      >
                        <span>Full Record</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PRESCRIPTIONS TAB */}
        {activeTab === 'prescriptions' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-white">Active Prescriptions &amp; Medications</h2>
                <p className="text-xs text-slate-400">Digital prescriptions issued by attending doctors across all hospitals</p>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/10 border border-cyan-500/25 text-cyan-300 text-[11px] font-semibold shrink-0">
                <Lock className="w-3.5 h-3.5" />
                <span>Doctor-Issued Only (Read &amp; Download)</span>
              </div>
            </div>

            {prescriptions.length === 0 ? (
              <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 text-center space-y-2">
                <Pill className="w-10 h-10 text-cyan-400 mx-auto" />
                <h3 className="text-sm font-bold text-white">No Prescriptions Issued Yet</h3>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  Only verified doctors assigned to your profile can prescribe medications. Any prescription added by your doctor will appear here automatically.
                </p>
              </div>
            ) : (
            <div className="space-y-6">
              {/* Today's Medication Schedule & Adherence Tracker */}
              {(() => {
                const slots: Array<'Morning' | 'Afternoon' | 'Evening / Night'> = ['Morning', 'Afternoon', 'Evening / Night'];
                const getSlotsForFreq = (freq: string): Array<'Morning' | 'Afternoon' | 'Evening / Night'> => {
                  const f = (freq || '').toLowerCase();
                  if (f.includes('three') || f.includes('thrice') || f.includes('tid')) return ['Morning', 'Afternoon', 'Evening / Night'];
                  if (f.includes('twice') || f.includes('bd') || f.includes('two times')) return ['Morning', 'Evening / Night'];
                  if (f.includes('night') || f.includes('bedtime') || f.includes('dinner') || f.includes('hs')) return ['Evening / Night'];
                  if (f.includes('afternoon') || f.includes('lunch')) return ['Afternoon'];
                  return ['Morning'];
                };
                const totalDoses = prescriptions.reduce((sum, rx) => sum + getSlotsForFreq(rx.frequency).length, 0);
                const takenCount = prescriptions.reduce((sum, rx) => {
                  return sum + getSlotsForFreq(rx.frequency).filter(s => takenDoseKeys.includes(`${rx.id}:${s}`)).length;
                }, 0);
                const pct = totalDoses > 0 ? Math.round((takenCount / totalDoses) * 100) : 0;

                return (
                  <div className="p-5 rounded-3xl bg-slate-900 border border-indigo-500/30 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-white flex items-center gap-2">
                          <Clock className="w-4 h-4 text-cyan-400" />
                          <span>Today&apos;s Medication Dose Tracker ({todayIso})</span>
                        </h3>
                        <p className="text-[11px] text-slate-400">
                          Tap each dose as you take it to track daily adherence
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-mono font-bold text-emerald-300">
                          {takenCount} / {totalDoses} Doses Taken ({pct}%)
                        </span>
                      </div>
                    </div>

                    <div className="w-full h-2 rounded-full bg-slate-950 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-cyan-500 to-emerald-500 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {slots.map(slot => {
                        const slotMeds = prescriptions.filter(rx => getSlotsForFreq(rx.frequency).includes(slot));
                        return (
                          <div key={slot} className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-300">
                              {slot} ({slotMeds.length})
                            </div>
                            {slotMeds.length === 0 ? (
                              <div className="text-[11px] text-slate-500 italic">No doses scheduled</div>
                            ) : (
                              <div className="space-y-1.5">
                                {slotMeds.map(rx => {
                                  const key = `${rx.id}:${slot}`;
                                  const isTaken = takenDoseKeys.includes(key);
                                  return (
                                    <button
                                      key={key}
                                      type="button"
                                      onClick={() => {
                                        const next = storage.toggleMedicationDose(patient.id, key, todayIso);
                                        setTakenDoseKeys(next);
                                      }}
                                      className={`w-full px-2.5 py-2 rounded-xl border text-left text-[11px] flex items-center justify-between gap-2 transition-colors ${
                                        isTaken
                                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                                          : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200'
                                      }`}
                                    >
                                      <div className="min-w-0">
                                        <div className={`font-semibold truncate ${isTaken ? 'line-through opacity-80' : ''}`}>
                                          {rx.medicationName}
                                        </div>
                                        <div className="text-[10px] text-slate-400">{rx.dosage}</div>
                                      </div>
                                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                                        isTaken ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                                      }`}>
                                        {isTaken ? 'Taken' : 'Mark'}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {prescriptions.map(rx => (
                <div key={rx.id} className="p-5 rounded-3xl bg-slate-900 border border-slate-800 hover:border-cyan-500/30 transition-all flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 uppercase tracking-wider">
                        Rx Medication
                      </span>
                      <span className="text-xs text-slate-400 font-mono">{rx.prescribedDate}</span>
                    </div>

                    <h3 className="text-base font-bold text-white mb-1">{rx.medicationName}</h3>
                    <div className="text-xs text-cyan-300 font-semibold mb-2">
                      Dosage: {rx.dosage} • {rx.frequency}
                    </div>

                    <p className="text-xs text-slate-300 mb-3 bg-slate-950 p-3 rounded-xl border border-slate-800">
                      <b>Instructions:</b> {rx.instructions}
                    </p>

                    <div className="text-[11px] text-slate-400">
                      Prescribed by: <span className="text-white">{rx.doctorName}</span> ({rx.hospitalName})
                    </div>
                  </div>

                  <button
                    onClick={() => handleDownloadSinglePrescription(rx)}
                    className="mt-4 w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors border border-slate-700"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Prescription PDF</span>
                  </button>
                </div>
              ))}
              </div>
            </div>
            )}
          </div>
        )}

        {/* LAB REPORTS & HOSPITAL FILES TAB */}
        {activeTab === 'reports' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-white">Diagnostic Reports & Hospital Files</h2>
                <p className="text-xs text-slate-400">
                  Files uploaded by your assigned doctors or added by you from any hospital. Delete any incorrect report anytime.
                </p>
              </div>
              <button
                onClick={() => setShowUploadModal(true)}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-2 shrink-0"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Add Hospital File / Report</span>
              </button>
            </div>

            {labs.length === 0 ? (
              <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 text-center space-y-3">
                <FlaskConical className="w-10 h-10 text-indigo-400 mx-auto" />
                <h3 className="text-sm font-bold text-white">No Medical Files Uploaded Yet</h3>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  Upload lab reports, scans, or discharge summaries provided by your hospital. Duplicate identical files are automatically prevented.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {labs.map(lab => (
                  <div key={lab.id} className="p-5 rounded-3xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-all">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-white">{lab.testName}</span>
                          {lab.isAbnormal ? (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-400 font-bold">
                              Abnormal
                            </span>
                          ) : (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold">
                              Normal
                            </span>
                          )}
                          {lab.uploadedByRole === 'doctor' ? (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 font-semibold">
                              Uploaded by {lab.uploadedByName || 'Doctor'}
                            </span>
                          ) : lab.uploadedByRole === 'patient' ? (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-semibold">
                              Added by You
                            </span>
                          ) : null}
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          Category: {lab.category} • Hospital: {lab.hospitalName || 'Network Laboratory'}
                          {lab.fileName && (
                            <span className="ml-2 font-mono text-[11px] text-cyan-300">
                              • File: {lab.fileName}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-mono text-slate-400 mr-1">{lab.testDate}</span>
                        <button
                          type="button"
                          onClick={() => setPreviewReport(lab)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 text-[11px] font-semibold flex items-center gap-1 border border-slate-700"
                          title="View / Download File"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteLabReport(lab)}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-[11px] font-semibold flex items-center gap-1 border border-rose-500/30 transition-colors"
                          title="Delete if wrong"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 mb-3">
                      <span className="text-[10px] text-slate-500 block uppercase font-bold">Result Value & Reference Range</span>
                      <span className="font-semibold text-white">{lab.resultSummary}</span>
                      <span className="text-slate-400 block text-[11px] mt-0.5">Reference: {lab.normalRange}</span>
                    </div>

                    {lab.ocrExtractedText && (
                      <details className="text-xs text-slate-400">
                        <summary className="cursor-pointer hover:text-cyan-300 font-mono text-[11px]">
                          View OCR Scanned Document Text
                        </summary>
                        <pre className="mt-2 p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] whitespace-pre-wrap text-slate-300">
                          {lab.ocrExtractedText}
                        </pre>
                      </details>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ALLERGIES & CONDITIONS TAB */}
        {activeTab === 'allergies' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-white">Allergies & Medical Conditions</h2>
                <p className="text-xs text-slate-400">Vital contraindications and diagnosed chronic health profiles</p>
              </div>
              <button
                onClick={() => setShowAddAllergyModal(true)}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-2"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Known Allergy</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Allergies column */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400" />
                  <span>Documented Allergies ({allergies.length})</span>
                </h3>

                {allergies.map(alg => (
                  <div key={alg.id} className="p-4 rounded-2xl bg-slate-900 border border-rose-500/30">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-white">{alg.allergen}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                        alg.severity === 'High' ? 'bg-rose-500/20 text-rose-400' : 'bg-amber-500/20 text-amber-400'
                      }`}>
                        {alg.severity} Severity
                      </span>
                    </div>
                    <p className="text-xs text-slate-300">{alg.reactionDescription}</p>
                    <span className="text-[10px] text-slate-500 block mt-1">Type: {alg.allergyType} Allergy</span>
                  </div>
                ))}
              </div>

              {/* Conditions column */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Activity className="w-4 h-4 text-cyan-400" />
                  <span>Chronic Medical Conditions ({conditions.length})</span>
                </h3>

                {conditions.map(c => (
                  <div key={c.id} className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-white">{c.conditionName}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-400 font-semibold">
                        {c.status}
                      </span>
                    </div>
                    {c.notes && <p className="text-xs text-slate-400">{c.notes}</p>}
                    <span className="text-[10px] text-slate-500 block mt-1">Diagnosed: {c.diagnosedDate}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SHARE RECORDS & PERMISSIONS TAB */}
        {activeTab === 'sharing' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-bold text-white">Patient Record Sharing & Consent</h2>
                  {pendingRequests.length > 0 && (
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-bold">
                      {pendingRequests.length} Pending
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400">
                  Review incoming doctor access requests from any hospital and grant or revoke consent
                  {!cloudSyncReady && ' • Cross-device sync requests require Upstash Redis connected in Vercel Storage'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void syncFromCloud()}
                  disabled={isSyncingCloud}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-60 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncingCloud ? 'animate-spin' : ''}`} />
                  <span>{isSyncingCloud ? 'Checking...' : 'Check New Requests'}</span>
                </button>
                <button
                  onClick={() => setShowGrantModal(true)}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-2"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Grant New Hospital Access</span>
                </button>
              </div>
            </div>

            {permissions.length === 0 ? (
              <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 text-center space-y-2">
                <ShieldCheck className="w-8 h-8 text-slate-500 mx-auto" />
                <div className="text-sm font-semibold text-white">No doctor requests or active shares yet</div>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  When any doctor searches your Medical ID or scans your QR code and clicks Request Access, their request will appear right here for you to approve or reject.
                </p>
              </div>
            ) : (
            <div className="space-y-4">
              {[...permissions]
                .sort((a, b) => {
                  const rank = (s: AccessPermission['permissionStatus']) =>
                    s === 'pending' ? 0 : s === 'approved' ? 1 : 2;
                  return rank(a.permissionStatus) - rank(b.permissionStatus);
                })
                .map(perm => {
                const hosp = hospitals.find(h => h.id === perm.hospitalId);
                const mapsUrl = getGoogleMapsDirectionsUrl(
                  hosp || { name: perm.hospitalName }
                );
                return (
                <div
                  key={perm.id}
                  className={`p-5 rounded-3xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    perm.permissionStatus === 'pending'
                      ? 'bg-amber-950/20 border-amber-500/40'
                      : 'bg-slate-900 border-slate-800'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="text-sm font-bold text-white">
                        {perm.doctorName ? (perm.doctorName.startsWith('Dr.') ? perm.doctorName : `Dr. ${perm.doctorName}`) : perm.hospitalName}
                      </span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                        perm.permissionStatus === 'approved'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : perm.permissionStatus === 'pending'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          : 'bg-rose-500/20 text-rose-400'
                      }`}>
                        {perm.permissionStatus === 'pending' ? 'PENDING APPROVAL' : perm.permissionStatus.toUpperCase()}
                      </span>
                      {perm.accessType === 'emergency_break_glass' && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500 text-white font-bold animate-pulse">
                          BREAK-GLASS EMERGENCY
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400">
                      Hospital: {perm.hospitalName} • Access Type: {perm.accessType}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-cyan-400 shrink-0" />
                        <span>Destination: {hosp ? formatHospitalDestination(hosp) : perm.hospitalName}</span>
                      </span>
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-cyan-300 hover:text-cyan-200 font-semibold hover:underline"
                      >
                        <Navigation className="w-3 h-3" />
                        <span>Route in Google Maps</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    </div>
                    {perm.requestReason && (
                      <p className="text-xs text-slate-400 mt-1 italic">
                        "{perm.requestReason}"
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {perm.permissionStatus === 'pending' && (
                      <>
                        <button
                          onClick={() => handleApproveRequest(perm.id)}
                          className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
                        >
                          Approve (30d)
                        </button>
                        <button
                          onClick={() => {
                            storage.approveAccessRequest(perm.id, undefined);
                            confetti({ particleCount: 40, spread: 50 });
                            refreshData();
                          }}
                          className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors"
                        >
                          Approve Always
                        </button>
                        <button
                          onClick={() => handleRejectRequest(perm.id)}
                          className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-rose-950 text-rose-400 border border-slate-700 text-xs font-semibold transition-colors"
                        >
                          Reject
                        </button>
                      </>
                    )}
                    {perm.permissionStatus === 'approved' && (
                      <button
                        onClick={() => handleRevokePermission(perm.id)}
                        className="px-3.5 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-semibold transition-colors"
                      >
                        Revoke Access
                      </button>
                    )}
                  </div>
                </div>
                );
              })}
            </div>
            )}
          </div>
        )}

        {/* DOCTORS & AFFILIATED HOSPITALS TAB */}
        {activeTab === 'doctors' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-white">Doctors &amp; Hospital Affiliations</h2>
                <p className="text-xs text-slate-400">
                  See which hospital each registered doctor belongs to across India and grant record access in one click.
                </p>
              </div>
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={doctorSearchQuery}
                  onChange={e => setDoctorSearchQuery(e.target.value)}
                  placeholder="Search doctor, specialty, hospital, or city..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700 focus:border-cyan-500 text-xs text-white placeholder-slate-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {doctors
                .filter(d => {
                  const q = doctorSearchQuery.trim().toLowerCase();
                  if (!q) return true;
                  const hosp = hospitals.find(h => h.id === d.primaryHospitalId);
                  return (
                    d.fullName.toLowerCase().includes(q) ||
                    d.specialization.toLowerCase().includes(q) ||
                    d.department.toLowerCase().includes(q) ||
                    d.medicalLicenseNumber.toLowerCase().includes(q) ||
                    d.primaryHospitalName.toLowerCase().includes(q) ||
                    (hosp?.hospitalCode || '').toLowerCase().includes(q) ||
                    (hosp?.city || '').toLowerCase().includes(q) ||
                    (hosp?.state || '').toLowerCase().includes(q)
                  );
                })
                .map(d => {
                  const hosp = hospitals.find(h => h.id === d.primaryHospitalId);
                  const hasApprovedAccess = permissions.some(
                    p => p.permissionStatus === 'approved' && (p.doctorId === d.id || (!p.doctorId && p.hospitalId === d.primaryHospitalId))
                  );
                  return (
                    <div
                      key={d.id}
                      className="p-5 rounded-3xl bg-slate-900 border border-slate-800 hover:border-cyan-500/40 transition-all flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-500/20 to-indigo-500/20 border border-cyan-500/30 flex items-center justify-center shrink-0">
                              <Stethoscope className="w-5 h-5 text-cyan-300" />
                            </div>
                            <div className="min-w-0">
                              <h3 className="text-sm font-bold text-white truncate">{d.fullName}</h3>
                              <p className="text-[11px] text-cyan-300 font-medium truncate">
                                {d.specialization} • {d.department}
                              </p>
                            </div>
                          </div>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold shrink-0 ${
                            d.isVerified ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30' : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                          }`}>
                            {d.isVerified ? 'Verified' : 'Pending'}
                          </span>
                        </div>

                        <div className="text-[11px] font-mono text-slate-400">
                          License: <span className="text-slate-200">{d.medicalLicenseNumber}</span> • {d.yearsOfExperience} yrs exp
                        </div>

                        {/* Belongs to Hospital & Destination Route Card */}
                        <div className="p-3 rounded-2xl bg-slate-950/90 border border-slate-800 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-300 flex items-center gap-1">
                              <Building2 className="w-3 h-3" />
                              Belongs to Hospital
                            </span>
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                              {hosp?.hospitalCode || d.primaryHospitalId}
                            </span>
                          </div>
                          <div className="text-xs font-semibold text-white leading-snug">
                            {d.primaryHospitalName}
                          </div>
                          <a
                            href={getGoogleMapsDirectionsUrl(hosp || { name: d.primaryHospitalName })}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group block p-2 rounded-xl bg-slate-900/90 hover:bg-cyan-950/50 border border-slate-800 hover:border-cyan-500/40 transition-colors"
                            title="Click to open hospital route in Google Maps"
                          >
                            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 group-hover:text-cyan-300 mb-0.5">
                              Hospital Destination
                            </div>
                            <div className="text-[11px] text-slate-300 group-hover:text-white flex items-start gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                              <span>{hosp ? formatHospitalDestination(hosp) : d.primaryHospitalName}</span>
                            </div>
                            <div className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-300 group-hover:text-cyan-200">
                              <Navigation className="w-3 h-3" />
                              <span>Show Route on Google Maps</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </div>
                          </a>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                        {hasApprovedAccess ? (
                          <span className="text-[11px] font-semibold text-emerald-300 flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Access Assigned
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-500">Not assigned yet</span>
                        )}
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setBookingDoctor(d);
                              setBookingForm({
                                appointmentDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
                                timeSlot: '10:30 AM',
                                visitType: 'OPD',
                                reason: ''
                              });
                              setShowBookModal(true);
                            }}
                            className="px-2.5 py-1.5 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/35 text-cyan-200 border border-cyan-500/30 text-[11px] font-semibold flex items-center gap-1 transition-colors"
                          >
                            <Calendar className="w-3 h-3" />
                            <span>Book Visit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setGrantHospitalId(d.primaryHospitalId);
                              setGrantDoctorId(d.id);
                              setShowGrantModal(true);
                            }}
                            className="px-2.5 py-1.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/35 text-indigo-300 border border-indigo-500/30 text-[11px] font-semibold flex items-center gap-1 transition-colors"
                          >
                            <Share2 className="w-3 h-3" />
                            <span>{hasApprovedAccess ? 'Manage' : 'Assign'}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* APPOINTMENTS TAB */}
        {activeTab === 'appointments' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-white">Hospital Appointments &amp; Visit Schedule</h2>
                <p className="text-xs text-slate-400">
                  Manage your upcoming hospital visits, view confirmation status, and launch Google Maps directions
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('doctors')}
                className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold flex items-center gap-2 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Book New Appointment</span>
              </button>
            </div>

            {appointmentBanner && (
              <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-200 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{appointmentBanner}</span>
                </div>
                <button type="button" onClick={() => setAppointmentBanner(null)} className="text-emerald-300 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {appointments.length === 0 ? (
              <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 text-center space-y-3">
                <Calendar className="w-10 h-10 text-cyan-400 mx-auto" />
                <div className="text-sm font-bold text-white">No Appointments Scheduled</div>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  Browse verified doctors and their affiliated hospitals to book your next OPD or follow-up visit.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('doctors')}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
                >
                  Browse Doctors &amp; Hospitals
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {appointments.map(apt => {
                  const hosp = hospitals.find(h => h.id === apt.hospitalId);
                  return (
                    <div
                      key={apt.id}
                      className="p-5 rounded-3xl bg-slate-900 border border-slate-800 hover:border-cyan-500/30 transition-all flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-white">{apt.doctorName}</span>
                              <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-semibold">
                                {apt.visitType}
                              </span>
                            </div>
                            <div className="text-xs text-cyan-300">
                              {apt.doctorSpecialization} • {apt.department}
                            </div>
                          </div>
                          <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase ${
                            apt.status === 'confirmed'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : apt.status === 'completed'
                              ? 'bg-cyan-500/20 text-cyan-300'
                              : apt.status === 'cancelled'
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}>
                            {apt.status}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-slate-200 bg-slate-950/90 px-3 py-2 rounded-xl border border-slate-800">
                          <span className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-cyan-400" />
                            {apt.appointmentDate}
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-indigo-400" />
                            {apt.timeSlot}
                          </span>
                        </div>

                        <div className="text-xs text-slate-300">
                          <span className="text-slate-500">Reason: </span>
                          {apt.reason}
                        </div>

                        <a
                          href={getGoogleMapsDirectionsUrl(hosp || { name: apt.hospitalName })}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group block p-2.5 rounded-xl bg-slate-950/80 hover:bg-cyan-950/40 border border-slate-800 hover:border-cyan-500/40 transition-colors"
                        >
                          <div className="text-xs font-semibold text-white">
                            {apt.hospitalName}{' '}
                            {apt.hospitalCode && (
                              <span className="text-[10px] font-mono text-cyan-300">({apt.hospitalCode})</span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 group-hover:text-slate-200 flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3 h-3 text-cyan-400 shrink-0" />
                            <span className="truncate">{hosp ? formatHospitalDestination(hosp) : apt.hospitalName}</span>
                          </div>
                          <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-300">
                            <Navigation className="w-3 h-3" />
                            <span>Show Route on Google Maps</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </div>
                        </a>
                      </div>

                      {(apt.status === 'scheduled' || apt.status === 'confirmed') && (
                        <div className="flex justify-end pt-2 border-t border-slate-800">
                          <button
                            type="button"
                            onClick={() => {
                              storage.updateAppointmentStatus(apt.id, 'cancelled');
                              refreshData();
                            }}
                            className="px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[11px] font-semibold"
                          >
                            Cancel Visit
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* INDIA HOSPITALS DIRECTORY TAB */}
        {activeTab === 'hospitals' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-white">India Hospital Network Directory</h2>
              <p className="text-xs text-slate-400">
                Search all {hospitals.length} connected hospitals across India by Name, Hospital ID (MC-HOSP-XXXX), Registration No., City, or State.
              </p>
            </div>

            <HospitalDirectoryView
              hospitals={hospitals}
              onGrantAccess={hospitalId => {
                setGrantHospitalId(hospitalId);
                setGrantDoctorId('');
                setShowGrantModal(true);
              }}
              onUploadFromHospital={hospitalId => {
                setPreselectedUploadHospitalId(hospitalId);
                setShowUploadModal(true);
              }}
            />
          </div>
        )}

        {/* ACCESS HISTORY & AUDIT LOGS TAB */}
        {activeTab === 'audit' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-white">Access History & Security Audit Logs</h2>
              <p className="text-xs text-slate-400">
                Transparent immutable record of every authorized doctor and emergency access to your clinical profile
              </p>
            </div>

            <div className="rounded-3xl bg-slate-900 border border-slate-800 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800 font-semibold uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="p-4">Timestamp</th>
                      <th className="p-4">Accessor</th>
                      <th className="p-4">Facility</th>
                      <th className="p-4">Action</th>
                      <th className="p-4">Clinical Justification</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {auditLogs.map(log => (
                      <tr key={log.id} className="hover:bg-slate-800/40">
                        <td className="p-4 font-mono text-slate-400 whitespace-nowrap">
                          {new Date(log.timestamp).toLocaleString()}
                        </td>
                        <td className="p-4 font-medium text-white whitespace-nowrap">
                          {log.accessorName} ({log.accessorRole})
                        </td>
                        <td className="p-4 text-slate-300">
                          {log.hospitalName || 'MediConnect Portal'}
                        </td>
                        <td className="p-4">
                          <span className={`text-[10px] px-2 py-0.5 rounded font-mono font-semibold ${
                            log.action === 'EMERGENCY_BREAK_GLASS'
                              ? 'bg-rose-500 text-white'
                              : 'bg-cyan-500/20 text-cyan-300'
                          }`}>
                            {log.action}
                          </span>
                        </td>
                        <td className="p-4 text-slate-400 max-w-xs truncate">
                          {log.justification || 'Standard clinical encounter'}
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

      {/* QR CODE MODAL */}
      <QRCodeModal
        patient={patient}
        isOpen={showQRModal}
        onClose={() => setShowQRModal(false)}
      />

      {/* GRANT ACCESS MODAL */}
      {showGrantModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-indigo-500/30 p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-2">Grant Record Sharing Permission</h3>
            <p className="text-xs text-slate-400 mb-4">
              Select which participating hospital or doctor can view your medical history.
            </p>

            <form onSubmit={handleGrantAccessSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Select Hospital *</label>
                <SearchableHospitalSelect
                  hospitals={hospitals}
                  value={grantHospitalId}
                  onChange={id => {
                    setGrantHospitalId(id);
                    setGrantDoctorId('');
                  }}
                  placeholder="Search hospital name, ID (MC-HOSP-...), city or state..."
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Assign Specific Doctor *</label>
                <select
                  value={grantDoctorId}
                  onChange={e => {
                    const docId = e.target.value;
                    setGrantDoctorId(docId);
                    if (docId) {
                      const doc = doctors.find(d => d.id === docId);
                      if (doc?.primaryHospitalId) {
                        setGrantHospitalId(doc.primaryHospitalId);
                      }
                    }
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                >
                  <option value="">Any verified doctor at this hospital</option>
                  {doctors
                    .filter(d => !grantHospitalId || d.primaryHospitalId === grantHospitalId)
                    .map(d => (
                      <option key={d.id} value={d.id}>
                        {d.fullName} — {d.specialization} ({d.primaryHospitalName})
                      </option>
                    ))}
                </select>
                <p className="text-[10px] text-slate-500 mt-1">
                  Only the doctor(s) you assign here can view or upload files to your record. Each doctor lists the hospital they belong to.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Duration of Access</label>
                <select
                  value={grantDurationDays || 'permanent'}
                  onChange={e => setGrantDurationDays(e.target.value === 'permanent' ? undefined : Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                >
                  <option value="1">24 Hours (Single Visit)</option>
                  <option value="7">7 Days</option>
                  <option value="30">30 Days</option>
                  <option value="permanent">Permanent (Until Revoked)</option>
                </select>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowGrantModal(false)}
                  className="flex-1 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
                >
                  Authorize Access
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* UPLOAD HOSPITAL REPORT / FILE MODAL */}
      <DocumentUploadModal
        isOpen={showUploadModal}
        patientId={patient.id}
        patientName={patient.fullName}
        uploaderRole="patient"
        uploaderUserId={user.id}
        uploaderName={patient.fullName}
        defaultHospitalId={preselectedUploadHospitalId}
        onClose={() => {
          setShowUploadModal(false);
          setPreselectedUploadHospitalId(undefined);
        }}
        onSuccess={refreshData}
      />

      {/* DOCUMENT PREVIEW / DOWNLOAD MODAL */}
      <DocumentPreviewModal
        report={previewReport}
        onClose={() => setPreviewReport(null)}
      />

      {/* ADD ALLERGY MODAL */}
      {showAddAllergyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-rose-500/30 p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-2">Record Allergy Contraindication</h3>
            <p className="text-xs text-slate-400 mb-4">
              Alerts doctors automatically when viewing your file or prescribing medications.
            </p>

            <form onSubmit={handleAddAllergySubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Allergen Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ciprofloxacin, Peanuts, Latex"
                  value={allergenName}
                  onChange={e => setAllergenName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Allergy Type</label>
                  <select
                    value={allergenType}
                    onChange={e => setAllergenType(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  >
                    <option value="Drug">Drug / Medication</option>
                    <option value="Food">Food</option>
                    <option value="Environmental">Environmental</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Severity Level</label>
                  <select
                    value={allergenSeverity}
                    onChange={e => setAllergenSeverity(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  >
                    <option value="High">High (Anaphylaxis)</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Reaction Symptoms</label>
                <input
                  type="text"
                  placeholder="e.g. Skin rashes, shortness of breath, urticaria"
                  value={allergenReaction}
                  onChange={e => setAllergenReaction(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>

              <div className="flex gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddAllergyModal(false)}
                  className="flex-1 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold"
                >
                  Save Allergy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* BOOK HOSPITAL APPOINTMENT MODAL */}
      {showBookModal && bookingDoctor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-cyan-500/40 p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-lg font-bold text-white">Book Hospital Appointment</h3>
                <p className="text-xs text-slate-400">
                  {bookingDoctor.fullName} ({bookingDoctor.specialization})
                </p>
                <p className="text-[11px] text-cyan-300 font-medium">
                  Hospital: {bookingDoctor.primaryHospitalName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBookModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={e => {
                e.preventDefault();
                storage.bookAppointment({
                  patientId: patient.id,
                  doctorId: bookingDoctor.id,
                  appointmentDate: bookingForm.appointmentDate,
                  timeSlot: bookingForm.timeSlot,
                  visitType: bookingForm.visitType,
                  reason: bookingForm.reason
                });
                setShowBookModal(false);
                setActiveTab('appointments');
                setAppointmentBanner(
                  `Appointment booked with ${bookingDoctor.fullName} at ${bookingDoctor.primaryHospitalName} on ${bookingForm.appointmentDate} (${bookingForm.timeSlot}).`
                );
                confetti({ particleCount: 45, spread: 60 });
                refreshData();
              }}
              className="space-y-3.5 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-300 mb-1">Visit Date *</label>
                  <input
                    type="date"
                    required
                    value={bookingForm.appointmentDate}
                    onChange={e => setBookingForm({ ...bookingForm, appointmentDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-300 mb-1">Time Slot *</label>
                  <select
                    value={bookingForm.timeSlot}
                    onChange={e => setBookingForm({ ...bookingForm, timeSlot: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  >
                    <option value="09:30 AM">09:30 AM</option>
                    <option value="10:30 AM">10:30 AM</option>
                    <option value="12:00 PM">12:00 PM</option>
                    <option value="03:00 PM">03:00 PM</option>
                    <option value="04:30 PM">04:30 PM</option>
                    <option value="06:00 PM">06:00 PM</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-300 mb-1">Consultation Type</label>
                <select
                  value={bookingForm.visitType}
                  onChange={e => setBookingForm({ ...bookingForm, visitType: e.target.value as Appointment['visitType'] })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                >
                  <option value="OPD">In-Person Hospital OPD</option>
                  <option value="Follow-up">Follow-up Review</option>
                  <option value="Tele-Consult">Tele-Consult</option>
                  <option value="Emergency">Urgent Priority Visit</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-300 mb-1">Reason for Visit *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Chest discomfort follow-up, lab report discussion"
                  value={bookingForm.reason}
                  onChange={e => setBookingForm({ ...bookingForm, reason: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowBookModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-800 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold"
                >
                  Confirm Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
