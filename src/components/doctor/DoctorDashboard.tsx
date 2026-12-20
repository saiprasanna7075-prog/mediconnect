import React, { useState, useEffect } from 'react';
import { 
  User, 
  DoctorProfile, 
  PatientProfile, 
  MedicalRecord, 
  Prescription, 
  LabReport, 
  Allergy, 
  MedicalCondition, 
  AccessPermission,
  Vitals,
  Appointment
} from '../../types';
import { storage } from '../../services/storageService';
import { generateAIMedicalSummary, AISummaryResult } from '../../services/aiService';
import { scanMedicalDocument, OCRScanResult } from '../../services/ocrService';
import { generateMedicalReportPDF, generatePrescriptionPDF } from '../../services/pdfService';
import { getGoogleMapsDirectionsUrl, formatHospitalDestination } from '../../services/hospitalSearchService';
import { extractPatientSnapshotFromQrPayload } from '../../services/qrService';
import { checkCloudSyncStatus } from '../../services/cloudSyncService';
import { DocumentUploadModal } from '../common/DocumentUploadModal';
import { DocumentPreviewModal } from '../common/DocumentPreviewModal';
import { SearchableHospitalSelect } from '../common/SearchableHospitalSelect';
import { QRScannerModal } from './QRScannerModal';
import { 
  Search, 
  Stethoscope, 
  ShieldCheck, 
  AlertTriangle, 
  FileText, 
  Building2, 
  Sparkles, 
  Activity, 
  Lock, 
  Unlock, 
  UserCheck, 
  Clock, 
  Pill, 
  FlaskConical, 
  Upload, 
  Plus, 
  CheckCircle2, 
  XCircle, 
  LogOut, 
  Download, 
  ScanLine, 
  Calendar,
  AlertCircle,
  Eye,
  FileBadge,
  MapPin,
  Navigation,
  ExternalLink,
  QrCode,
  Loader2,
  RefreshCw
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface DoctorDashboardProps {
  user: User;
  onLogout: () => void;
  initialPatientMedicalId?: string | null;
}

export const DoctorDashboard: React.FC<DoctorDashboardProps> = ({
  user,
  onLogout,
  initialPatientMedicalId
}) => {
  const [activeTab, setActiveTab] = useState<'search' | 'assigned' | 'overview' | 'consultations' | 'profile'>('search');
  const [doctor, setDoctor] = useState<DoctorProfile | null>(null);
  const [assignedPatients, setAssignedPatients] = useState<Array<{ patient: PatientProfile; permission: AccessPermission }>>([]);
  const [doctorAppointments, setDoctorAppointments] = useState<Appointment[]>([]);
  const [affiliationHospitalId, setAffiliationHospitalId] = useState('');
  const [affiliationDepartment, setAffiliationDepartment] = useState('');
  const [affiliationSavedMsg, setAffiliationSavedMsg] = useState<string | null>(null);
  const [showUploadFileModal, setShowUploadFileModal] = useState(false);
  const [showAddRxModal, setShowAddRxModal] = useState(false);
  const [showQrScannerModal, setShowQrScannerModal] = useState(false);
  const [previewReport, setPreviewReport] = useState<LabReport | null>(null);
  const [standaloneRxForm, setStandaloneRxForm] = useState({
    medicationName: '',
    dosage: '500 mg',
    frequency: 'Once daily after meals',
    durationDays: 30,
    instructions: 'Take with water after meals'
  });
  const [standaloneRxWarning, setStandaloneRxWarning] = useState<string | null>(null);
  
  // Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchError, setSearchError] = useState<string | null>(null);
  const [isSearchingPatient, setIsSearchingPatient] = useState(false);
  const [cloudSyncReady, setCloudSyncReady] = useState<boolean>(false);
  const [searchedPatient, setSearchedPatient] = useState<PatientProfile | null>(null);
  const [accessState, setAccessState] = useState<{
    hasAccess: boolean;
    permission?: AccessPermission;
    pendingPermission?: AccessPermission;
    isEmergency?: boolean;
  }>({ hasAccess: false });
  const [requestStatusBanner, setRequestStatusBanner] = useState<string | null>(null);

  // Clinical data for selected patient
  const [patientRecords, setPatientRecords] = useState<MedicalRecord[]>([]);
  const [patientPrescriptions, setPatientPrescriptions] = useState<Prescription[]>([]);
  const [patientLabs, setPatientLabs] = useState<LabReport[]>([]);
  const [patientAllergies, setPatientAllergies] = useState<Allergy[]>([]);
  const [patientConditions, setPatientConditions] = useState<MedicalCondition[]>([]);

  // AI Summary State
  const [aiSummary, setAiSummary] = useState<AISummaryResult | null>(null);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);

  // Break-Glass Emergency Modal State
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [emergencyJustification, setEmergencyJustification] = useState('');
  const [emergencyAcknowledged, setEmergencyAcknowledged] = useState(false);

  // Request Access Modal State
  const [showRequestAccessModal, setShowRequestAccessModal] = useState(false);
  const [requestAccessReason, setRequestAccessReason] = useState('Patient attending outpatient clinical evaluation');

  // Add Consultation Form State
  const [showAddConsultationModal, setShowAddConsultationModal] = useState(false);
  const [consultDepartment, setConsultDepartment] = useState('Cardiology');
  const [consultVisitType, setConsultVisitType] = useState<'OPD' | 'IPD' | 'Emergency' | 'Follow-up'>('OPD');
  const [consultChiefComplaint, setConsultChiefComplaint] = useState('');
  const [consultDiagnosis, setConsultDiagnosis] = useState('');
  const [consultSymptoms, setConsultSymptoms] = useState('');
  const [consultClinicalNotes, setConsultClinicalNotes] = useState('');
  const [consultTreatmentPlan, setConsultTreatmentPlan] = useState('');
  const [consultVitals, setConsultVitals] = useState<Vitals>({
    systolicBp: 120,
    diastolicBp: 80,
    heartRate: 72,
    temperatureC: 36.8,
    spo2Percent: 99
  });
  
  // Attached Prescriptions for new consultation
  const [newRxList, setNewRxList] = useState<Array<{
    medicationName: string;
    dosage: string;
    frequency: string;
    durationDays: number;
    instructions: string;
  }>>([]);
  const [currentRxInput, setCurrentRxInput] = useState({
    medicationName: '',
    dosage: '500mg',
    frequency: 'Once daily after breakfast',
    durationDays: 14,
    instructions: 'Take with plenty of water'
  });
  const [allergyWarning, setAllergyWarning] = useState<string | null>(null);

  // OCR Document Scanner Modal State
  const [showOcrModal, setShowOcrModal] = useState(false);
  const [isScanningOcr, setIsScanningOcr] = useState(false);
  const [ocrResult, setOcrResult] = useState<OCRScanResult | null>(null);

  const refreshDoctor = () => {
    let doc = storage.getDoctorByUserId(user.id);
    if (!doc) {
      doc = storage.getDoctors().find(d => d.email.toLowerCase() === user.email.toLowerCase());
    }
    setDoctor(doc || null);
    if (doc) {
      setAssignedPatients(storage.getAssignedPatientsForDoctor(doc.id));
      setDoctorAppointments(storage.getAppointmentsByDoctorId(doc.id));
    }
  };

  useEffect(() => {
    refreshDoctor();
    void checkCloudSyncStatus().then(setCloudSyncReady);
    const unsub = storage.subscribe(refreshDoctor);
    return () => unsub();
  }, [user.id]);

  useEffect(() => {
    if (!doctor || !searchedPatient || accessState.hasAccess) return;
    if (!accessState.pendingPermission) return;

    const timer = window.setInterval(() => {
      void (async () => {
        const { patient: latestPat } = await storage.findPatientAcrossDevices(searchedPatient.medicalId);
        if (!latestPat) return;
        const authCheck = storage.checkDoctorAccess(doctor.id, latestPat.id);
        if (authCheck.hasAccess) {
          setSearchedPatient(latestPat);
          setAccessState({
            hasAccess: true,
            permission: authCheck.permission,
            pendingPermission: undefined,
            isEmergency: authCheck.isEmergencyBreakGlass
          });
          setRequestStatusBanner('Patient approved your request! Full medical records unlocked.');
          loadPatientData(latestPat.id);
        }
      })();
    }, 6000);

    return () => window.clearInterval(timer);
  }, [doctor?.id, searchedPatient?.medicalId, accessState.hasAccess, accessState.pendingPermission]);

  useEffect(() => {
    if (doctor) {
      setAffiliationHospitalId(doctor.primaryHospitalId);
      setAffiliationDepartment(doctor.department || '');
    }
  }, [doctor?.id, doctor?.primaryHospitalId, doctor?.department]);

  useEffect(() => {
    if (initialPatientMedicalId && doctor) {
      setSearchQuery(initialPatientMedicalId);
      setActiveTab('search');
      handleSearchPatient(initialPatientMedicalId);
    }
  }, [initialPatientMedicalId, doctor?.id]);

  // Execute patient search (local + cross-device cloud fallback)
  const handleSearchPatient = async (targetId?: string) => {
    const idToSearch = (targetId || searchQuery).trim().toUpperCase();
    if (!idToSearch) return;

    setSearchError(null);
    setRequestStatusBanner(null);
    setSearchedPatient(null);
    setAiSummary(null);
    setAllergyWarning(null);
    setIsSearchingPatient(true);

    try {
      const { patient: pat } = await storage.findPatientAcrossDevices(idToSearch);
      if (!pat) {
        setSearchError(
          `No patient found with Medical ID "${idToSearch}" on this device or in Cloud Sync. ` +
          `If created on another device (like mobile), scan their MediConnect QR code, open their Sync Link, or connect Upstash Redis in Vercel Storage for instant bare-ID lookup.`
        );
        return;
      }

      setSearchedPatient(pat);

      // Check authorization for current doctor
      if (doctor) {
        const authCheck = storage.checkDoctorAccess(doctor.id, pat.id);
        setAccessState({
          hasAccess: authCheck.hasAccess,
          permission: authCheck.permission,
          pendingPermission: authCheck.pendingPermission,
          isEmergency: authCheck.isEmergencyBreakGlass
        });

        // If authorized, load full records and log audit
        if (authCheck.hasAccess) {
          loadPatientData(pat.id);
          storage.addAuditLog({
            patientId: pat.id,
            patientName: pat.fullName,
            patientMedicalId: pat.medicalId,
            accessorUserId: doctor.userId,
            accessorName: doctor.fullName,
            accessorRole: 'doctor',
            doctorName: doctor.fullName,
            hospitalName: doctor.primaryHospitalName,
            action: 'VIEW_FULL_HISTORY',
            accessType: authCheck.isEmergencyBreakGlass ? 'EMERGENCY_BREAK_GLASS' : 'AUTHORIZED_DOCTOR',
            justification: 'Doctor accessed authorized patient medical records via MediConnect network'
          });
        }
      }
    } finally {
      setIsSearchingPatient(false);
    }
  };

  const loadPatientData = (patientId: string) => {
    setPatientRecords(storage.getRecordsByPatientId(patientId));
    setPatientPrescriptions(storage.getPrescriptionsByPatientId(patientId));
    setPatientLabs(storage.getLabReportsByPatientId(patientId));
    setPatientAllergies(storage.getAllergiesByPatientId(patientId));
    setPatientConditions(storage.getConditionsByPatientId(patientId));
  };

  // Generate AI Clinical Summary
  const handleGenerateAISummary = async () => {
    if (!searchedPatient) return;
    setIsGeneratingAi(true);
    try {
      const summary = await generateAIMedicalSummary(
        searchedPatient,
        patientRecords,
        patientPrescriptions,
        patientLabs,
        patientAllergies,
        patientConditions
      );
      setAiSummary(summary);
      confetti({ particleCount: 30, spread: 50 });
    } catch (e) {
      console.error(e);
    } finally {
      setIsGeneratingAi(false);
    }
  };

  // Execute Break-Glass Emergency Override
  const handleExecuteBreakGlass = () => {
    if (!doctor || !searchedPatient || !emergencyJustification || !emergencyAcknowledged) {
      alert('Please fill out the medical justification and acknowledge emergency responsibility.');
      return;
    }

    try {
      const perm = storage.executeBreakGlassEmergencyAccess({
        doctorId: doctor.id,
        patientId: searchedPatient.id,
        justification: emergencyJustification
      });

      setAccessState({
        hasAccess: true,
        permission: perm,
        isEmergency: true
      });
      loadPatientData(searchedPatient.id);
      setShowEmergencyModal(false);
      setEmergencyJustification('');
      confetti({ particleCount: 50, spread: 70 });
    } catch (e: any) {
      alert(e.message || 'Emergency access failed');
    }
  };

  // Request Access from Patient
  const handleSendRequestAccess = async () => {
    if (!doctor || !searchedPatient) return;
    const pendingPerm = storage.requestAccess({
      doctorId: doctor.id,
      patientId: searchedPatient.id,
      reason: requestAccessReason
    });
    const syncedToCloud = await storage.syncPatientToCloudAsync(searchedPatient.medicalId);
    setAccessState(prev => ({
      ...prev,
      pendingPermission: pendingPerm
    }));
    setShowRequestAccessModal(false);
    setRequestStatusBanner(
      syncedToCloud
        ? `Access request sent to ${searchedPatient.fullName}'s MediConnect Patient Portal via Cloud Sync. Waiting for approval.`
        : `Access request queued on this device for ${searchedPatient.medicalId}. Check the Patient Portal ("Share Records") on the same device, or connect Upstash Redis in Vercel Storage for instant mobile ↔ laptop delivery.`
    );
  };

  const getAllergyWarningForMed = (name: string): string | null => {
    const lower = name.trim().toLowerCase();
    if (!lower) return null;

    const matchedAllergy = patientAllergies.find(a =>
      lower.includes(a.allergen.toLowerCase()) ||
      (a.allergen.toLowerCase().includes('penicillin') && (lower.includes('amoxicillin') || lower.includes('ampicillin') || lower.includes('penicillin'))) ||
      (a.allergen.toLowerCase().includes('sulfa') && (lower.includes('bactrim') || lower.includes('septra') || lower.includes('sulfamethoxazole'))) ||
      (a.allergen.toLowerCase().includes('aspirin') && (lower.includes('aspirin') || lower.includes('ibuprofen') || lower.includes('diclofenac')))
    );

    return matchedAllergy
      ? `CONTRAINDICATION WARNING: Patient has a recorded ${matchedAllergy.severity}-severity allergy to ${matchedAllergy.allergen}! Reaction: ${matchedAllergy.reactionDescription}`
      : null;
  };

  // Allergy safety check when typing medication name
  const handleRxMedicationChange = (name: string) => {
    setCurrentRxInput({ ...currentRxInput, medicationName: name });
    setAllergyWarning(getAllergyWarningForMed(name));
  };

  const handleStandaloneRxMedChange = (name: string) => {
    setStandaloneRxForm({ ...standaloneRxForm, medicationName: name });
    setStandaloneRxWarning(getAllergyWarningForMed(name));
  };

  const handleSaveStandaloneRx = (e: React.FormEvent) => {
    e.preventDefault();
    if (!doctor || !searchedPatient || !standaloneRxForm.medicationName.trim()) return;

    try {
      storage.addPrescription({
        patientId: searchedPatient.id,
        doctorId: doctor.id,
        medicationName: standaloneRxForm.medicationName,
        dosage: standaloneRxForm.dosage,
        frequency: standaloneRxForm.frequency,
        durationDays: standaloneRxForm.durationDays,
        instructions: standaloneRxForm.instructions
      });

      confetti({ particleCount: 45, spread: 60 });
      setShowAddRxModal(false);
      setStandaloneRxForm({
        medicationName: '',
        dosage: '500 mg',
        frequency: 'Once daily after meals',
        durationDays: 30,
        instructions: 'Take with water after meals'
      });
      setStandaloneRxWarning(null);
      loadPatientData(searchedPatient.id);
    } catch (err: any) {
      alert(err?.message || 'Only authorized doctors can add prescriptions.');
    }
  };

  const handleAddRxItem = () => {
    if (!currentRxInput.medicationName) return;
    setNewRxList([...newRxList, { ...currentRxInput }]);
    setCurrentRxInput({
      medicationName: '',
      dosage: '500mg',
      frequency: 'Once daily',
      durationDays: 7,
      instructions: 'Take after meals'
    });
    setAllergyWarning(null);
  };

  const handleSaveConsultation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!doctor || !searchedPatient || !consultDiagnosis || !consultChiefComplaint) {
      alert('Please fill out the chief complaint and diagnosis.');
      return;
    }

    storage.addMedicalRecord({
      patientId: searchedPatient.id,
      doctorId: doctor.id,
      doctorName: doctor.fullName,
      hospitalId: doctor.primaryHospitalId,
      hospitalName: doctor.primaryHospitalName,
      department: consultDepartment,
      visitType: consultVisitType,
      chiefComplaint: consultChiefComplaint,
      diagnosis: consultDiagnosis,
      symptoms: consultSymptoms,
      clinicalNotes: consultClinicalNotes,
      treatmentPlan: consultTreatmentPlan,
      vitals: consultVitals,
      prescriptions: newRxList
    });

    confetti({ particleCount: 60, spread: 70 });
    setShowAddConsultationModal(false);
    loadPatientData(searchedPatient.id);

    // Reset Form
    setConsultChiefComplaint('');
    setConsultDiagnosis('');
    setConsultSymptoms('');
    setConsultClinicalNotes('');
    setConsultTreatmentPlan('');
    setNewRxList([]);
  };

  // OCR Document Processing
  const handleRunOcrScan = async (sampleType: 'lab_report' | 'prescription') => {
    setIsScanningOcr(true);
    setOcrResult(null);
    try {
      const res = await scanMedicalDocument('Scanned_Medical_Doc.pdf', sampleType);
      setOcrResult(res);

      // Auto populate clinical notes or test
      if (sampleType === 'lab_report') {
        setConsultClinicalNotes(prev => 
          (prev ? prev + '\n\n' : '') + `[OCR Extracted Diagnostic Finding]:\n${res.extractedFields.resultValue}`
        );
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsScanningOcr(false);
    }
  };

  if (!doctor) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-400">
        Loading doctor credentials...
      </div>
    );
  }

  const allHospitals = storage.getHospitals();
  const affiliatedHospital = allHospitals.find(h => h.id === doctor.primaryHospitalId);

  const handleSaveHospitalAffiliation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!affiliationHospitalId) return;
    const updated = storage.updateDoctorHospitalAffiliation(
      doctor.id,
      affiliationHospitalId,
      affiliationDepartment
    );
    if (updated) {
      setDoctor(updated);
      setAffiliationSavedMsg(`Hospital affiliation updated to ${updated.primaryHospitalName}!`);
      confetti({ particleCount: 45, spread: 60 });
      setTimeout(() => setAffiliationSavedMsg(null), 5000);
    }
  };

  return (
    <div className="min-h-screen bg-[#051217] text-slate-100 flex flex-col md:flex-row">
      {/* DOCTOR SIDEBAR */}
      <aside className="w-full md:w-64 bg-[#071920] border-r border-cyan-900/30 flex flex-col shrink-0">
        {/* Doctor Header */}
        <div className="p-5 border-b border-cyan-900/30">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-500 to-teal-500 flex items-center justify-center text-slate-950 font-bold text-sm shadow-lg shadow-cyan-500/30">
              <Stethoscope className="w-5 h-5 text-slate-950" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-white truncate">
                {user.username ? `@${user.username}` : doctor.fullName}
              </h2>
              <p className="text-[11px] text-cyan-300 truncate">
                {doctor.fullName} • {doctor.specialization}
              </p>
            </div>
          </div>

          {/* Hospital Affiliation & Verification Badge */}
          <div className="p-2.5 rounded-xl bg-slate-900/90 border border-cyan-500/20 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-slate-400 font-medium">Belongs to Hospital</span>
              <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold flex items-center gap-1">
                <ShieldCheck className="w-2.5 h-2.5" />
                Verified
              </span>
            </div>
            <div className="text-xs font-semibold text-white leading-snug line-clamp-2">
              {doctor.primaryHospitalName}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
              <span className="font-mono text-cyan-300 font-semibold">
                {affiliatedHospital?.hospitalCode || doctor.primaryHospitalId}
              </span>
              {affiliatedHospital && (
                <span className="text-slate-400 truncate">
                  • {affiliatedHospital.city}, {affiliatedHospital.state}
                </span>
              )}
            </div>
            <div className="flex items-center justify-between pt-1 border-t border-slate-800/80">
              <span className="text-[10px] font-mono text-slate-500 truncate">
                Lic: {doctor.medicalLicenseNumber}
              </span>
              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                className="text-[10px] font-semibold text-cyan-400 hover:text-cyan-300 hover:underline shrink-0"
              >
                Change Hospital
              </button>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex-1 p-3 space-y-1">
          <button
            onClick={() => setActiveTab('search')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'search'
                ? 'bg-cyan-600 text-white shadow-lg shadow-cyan-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
            }`}
          >
            <Search className="w-4 h-4" />
            <span>Search Patient Records</span>
          </button>

          <button
            onClick={() => setActiveTab('assigned')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'assigned'
                ? 'bg-cyan-600 text-white shadow-lg shadow-cyan-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
            }`}
          >
            <div className="flex items-center gap-3">
              <UserCheck className="w-4 h-4" />
              <span>Assigned Patients</span>
            </div>
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono font-bold ${
              activeTab === 'assigned' ? 'bg-cyan-700 text-white' : 'bg-slate-800 text-cyan-300'
            }`}>
              {assignedPatients.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('overview')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'overview'
                ? 'bg-cyan-600 text-white shadow-lg shadow-cyan-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Doctor Dashboard</span>
          </button>

          <button
            onClick={() => setActiveTab('consultations')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'consultations'
                ? 'bg-cyan-600 text-white shadow-lg shadow-cyan-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>My Consultations</span>
          </button>

          <button
            onClick={() => setActiveTab('profile')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'profile'
                ? 'bg-cyan-600 text-white shadow-lg shadow-cyan-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
            }`}
          >
            <FileBadge className="w-4 h-4" />
            <span>Credentials &amp; Hospital</span>
          </button>
        </nav>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-cyan-900/30 space-y-2">
          <div className="text-[10px] text-slate-500 font-mono text-center">
            MediConnect Clinical Network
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
        {/* DOCTOR OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="p-6 rounded-3xl bg-gradient-to-r from-slate-900 via-slate-900 to-cyan-950/40 border border-cyan-500/30">
              <div className="text-xs font-bold text-cyan-400 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <Stethoscope className="w-4 h-4" />
                <span>Clinical Practice Hub</span>
              </div>
              <h1 className="text-2xl font-bold text-white mb-1">
                Good day, {doctor.fullName}
              </h1>
              <p className="text-xs text-slate-400">
                Primary Facility: <span className="text-white font-medium">{doctor.primaryHospitalName}</span> • Department of {doctor.department}
              </p>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                <span className="text-xs text-slate-400 block mb-1">Assigned Patients</span>
                <span className="text-2xl font-bold text-white">{assignedPatients.length}</span>
                <span className="text-[11px] text-slate-500 block mt-1">Only patients who granted you access</span>
              </div>
              <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                <span className="text-xs text-slate-400 block mb-1">Authorized Encounters</span>
                <span className="text-2xl font-bold text-cyan-400">
                  {storage.getRecords().filter(r => r.doctorId === doctor.id && storage.checkDoctorAccess(doctor.id, r.patientId).hasAccess).length}
                </span>
                <span className="text-[11px] text-slate-500 block mt-1">For your assigned patients</span>
              </div>
              <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                <span className="text-xs text-slate-400 block mb-1">Emergency Break-Glass</span>
                <span className="text-2xl font-bold text-rose-400">
                  {assignedPatients.filter(a => a.permission.accessType === 'emergency_break_glass').length}
                </span>
                <span className="text-[11px] text-slate-500 block mt-1">Active emergency overrides</span>
              </div>
              <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                <span className="text-xs text-slate-400 block mb-1">Network Hospitals</span>
                <span className="text-2xl font-bold text-teal-400">{storage.getHospitals().length}</span>
                <span className="text-[11px] text-slate-500 block mt-1">Interoperability active</span>
              </div>
            </div>

            <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 text-center space-y-4">
              <Search className="w-10 h-10 text-cyan-400 mx-auto" />
              <h3 className="text-base font-bold text-white">Ready to examine a patient?</h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Use the Patient Search functionality to look up records across participating hospitals using the patient's unique Medical ID.
              </p>
              <button
                onClick={() => setActiveTab('search')}
                className="px-6 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs shadow-lg shadow-cyan-600/30"
              >
                Go to Patient Medical ID Search
              </button>
            </div>

            {/* Scheduled Patient Appointments Queue */}
            <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-cyan-400" />
                    <span>Scheduled Patient Appointments ({doctorAppointments.filter(a => a.status !== 'cancelled').length})</span>
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Manage upcoming visits booked for you at {doctor.primaryHospitalName}
                  </p>
                </div>
              </div>

              {doctorAppointments.length === 0 ? (
                <div className="text-xs text-slate-500 italic py-4 text-center">
                  No appointments scheduled yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {doctorAppointments.map(apt => (
                    <div
                      key={apt.id}
                      className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-white">{apt.patientName}</span>
                          <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                            {apt.patientMedicalId}
                          </span>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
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
                        <div className="text-slate-400 font-mono text-[11px]">
                          {apt.appointmentDate} • {apt.timeSlot} • {apt.visitType}
                        </div>
                        <div className="text-slate-300 text-[11px]">Reason: {apt.reason}</div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {apt.status === 'scheduled' && (
                          <button
                            type="button"
                            onClick={() => {
                              storage.updateAppointmentStatus(apt.id, 'confirmed');
                              refreshDoctor();
                            }}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 border border-emerald-500/30 text-[11px] font-semibold"
                          >
                            Confirm
                          </button>
                        )}
                        {(apt.status === 'scheduled' || apt.status === 'confirmed') && (
                          <button
                            type="button"
                            onClick={() => {
                              storage.updateAppointmentStatus(apt.id, 'completed');
                              refreshDoctor();
                            }}
                            className="px-3 py-1.5 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/35 text-cyan-300 border border-cyan-500/30 text-[11px] font-semibold"
                          >
                            Mark Completed
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery(apt.patientMedicalId);
                            setActiveTab('search');
                            handleSearchPatient(apt.patientMedicalId);
                          }}
                          className="px-3 py-1.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/35 text-indigo-300 border border-indigo-500/30 text-[11px] font-semibold"
                        >
                          Open Record
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* SEARCH PATIENT FUNCTIONALITY (MASTER MODULE 4) */}
        {activeTab === 'search' && (
          <div className="space-y-6">
            {/* Search Input Bar */}
            <div className="p-6 rounded-3xl bg-slate-900 border border-cyan-500/30 shadow-2xl">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 text-cyan-400 text-xs font-bold uppercase tracking-wider">
                  <Search className="w-4 h-4" />
                  <span>Cross-Hospital Patient Search</span>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                  cloudSyncReady
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'bg-slate-800 text-slate-300 border border-slate-700'
                }`}>
                  {cloudSyncReady ? 'Cloud Cross-Device Sync Active' : 'QR / Link Cross-Device Sync Ready'}
                </span>
              </div>

              <form onSubmit={e => { e.preventDefault(); void handleSearchPatient(); }} className="flex flex-wrap sm:flex-nowrap gap-2 mb-3">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    required
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Enter Patient Medical ID (e.g. MC-2026-88412)"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-cyan-500 text-white font-mono text-xs placeholder-slate-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSearchingPatient}
                  className="px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-60 text-white font-semibold text-xs transition-colors shrink-0 flex items-center gap-1.5 shadow-lg shadow-cyan-600/25"
                >
                  {isSearchingPatient ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                  <span>{isSearchingPatient ? 'Searching...' : 'Search Patient'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowQrScannerModal(true)}
                  className="px-4 py-2.5 rounded-xl bg-indigo-600/25 hover:bg-indigo-600/40 text-indigo-200 border border-indigo-500/40 font-semibold text-xs transition-colors shrink-0 flex items-center gap-1.5"
                >
                  <QrCode className="w-3.5 h-3.5 text-cyan-300" />
                  <span>Scan Patient QR</span>
                </button>
              </form>

              {/* Assigned Patients Quick-Access Pills (ONLY patients assigned to this doctor) */}
              <div className="flex items-center gap-2 text-[11px] text-slate-400 flex-wrap">
                <span>Your Assigned Patients:</span>
                {assignedPatients.length === 0 ? (
                  <span className="text-slate-500 italic">
                    No patients currently assigned to you. Search by Medical ID to request access.
                  </span>
                ) : (
                  assignedPatients.map(({ patient: ap }) => (
                    <button
                      key={ap.id}
                      type="button"
                      onClick={() => {
                        setSearchQuery(ap.medicalId);
                        handleSearchPatient(ap.medicalId);
                      }}
                      className="px-2.5 py-0.5 rounded-lg bg-cyan-950/60 hover:bg-cyan-900/60 border border-cyan-500/30 text-cyan-300 font-mono text-[10px] transition-colors"
                    >
                      {ap.medicalId} ({ap.fullName})
                    </button>
                  ))
                )}
              </div>

              {searchError && (
                <div className="mt-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>{searchError}</span>
                </div>
              )}
            </div>

            {/* SEARCH RESULT CONTENT */}
            {searchedPatient && (
              <div className="space-y-6 animate-in fade-in duration-200">
                {/* Authorization Status Bar */}
                <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  accessState.hasAccess
                    ? accessState.isEmergency
                      ? 'bg-rose-950/40 border-rose-500/40'
                      : 'bg-emerald-950/30 border-emerald-500/40'
                    : 'bg-amber-950/40 border-amber-500/40'
                }`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold ${
                      accessState.hasAccess
                        ? accessState.isEmergency ? 'bg-rose-500 text-white' : 'bg-emerald-500 text-slate-950'
                        : 'bg-amber-500 text-slate-950'
                    }`}>
                      {accessState.hasAccess ? <Unlock className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white flex items-center gap-2">
                        <span>{accessState.hasAccess ? searchedPatient.fullName : 'Protected Patient Identity'}</span>
                        <span className="font-mono text-cyan-300 text-[11px]">({searchedPatient.medicalId})</span>
                        {accessState.isEmergency && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-rose-500 text-white font-bold uppercase animate-pulse">
                            Break-Glass Emergency
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {accessState.hasAccess
                          ? 'Patient consent verified. Full cross-hospital medical history unlocked.'
                          : accessState.pendingPermission
                          ? `Access Request Pending Approval from ${searchedPatient.fullName} (Requested for ${accessState.pendingPermission.hospitalName}).`
                          : 'Access Restricted: This patient is not assigned to you. Request patient consent or use Break-Glass Emergency Access.'}
                      </div>
                    </div>
                  </div>

                  {/* Actions if UNAUTHORIZED */}
                  {!accessState.hasAccess && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {accessState.pendingPermission ? (
                        <button
                          type="button"
                          onClick={() => void handleSearchPatient(searchedPatient.medicalId)}
                          className="px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border border-amber-500/40 text-xs font-semibold flex items-center gap-1.5"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Pending • Check Approval</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => setShowRequestAccessModal(true)}
                          className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold"
                        >
                          Request Patient Access
                        </button>
                      )}
                      <button
                        onClick={() => setShowEmergencyModal(true)}
                        className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-lg shadow-rose-600/30"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Break-Glass Emergency Access</span>
                      </button>
                    </div>
                  )}

                  {/* Actions if AUTHORIZED */}
                  {accessState.hasAccess && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        onClick={handleGenerateAISummary}
                        disabled={isGeneratingAi}
                        className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-teal-500 to-cyan-600 hover:from-teal-400 hover:to-cyan-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-lg shadow-cyan-600/30 transition-all"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{isGeneratingAi ? 'Synthesizing...' : 'Generate AI Summary'}</span>
                      </button>

                      <button
                        onClick={() => setShowAddRxModal(true)}
                        className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-lg shadow-indigo-600/25"
                      >
                        <Pill className="w-3.5 h-3.5" />
                        <span>Add Prescription (Rx)</span>
                      </button>

                      <button
                        onClick={() => setShowUploadFileModal(true)}
                        className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-lg shadow-emerald-600/20"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Patient File</span>
                      </button>

                      <button
                        onClick={() => setShowAddConsultationModal(true)}
                        className="px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add New Consultation</span>
                      </button>
                    </div>
                  )}
                </div>

                {requestStatusBanner && (
                  <div className="p-3.5 rounded-2xl bg-cyan-500/15 border border-cyan-500/40 text-xs text-cyan-200 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-cyan-300 shrink-0" />
                      <span>{requestStatusBanner}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setRequestStatusBanner(null)}
                      className="text-[11px] text-cyan-300 hover:underline shrink-0"
                    >
                      Dismiss
                    </button>
                  </div>
                )}

                {/* IF UNAUTHORIZED, SHOW SECURE SUMMARY CARD ONLY */}
                {!accessState.hasAccess && (
                  <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 text-center space-y-4">
                    {accessState.pendingPermission ? (
                      <>
                        <Clock className="w-12 h-12 text-amber-400 mx-auto animate-pulse" />
                        <h3 className="text-base font-bold text-white">Access Request Dispatched — Awaiting Patient Consent</h3>
                        <p className="text-xs text-slate-300 max-w-md mx-auto leading-relaxed">
                          Your request from <span className="font-semibold text-white">{accessState.pendingPermission.hospitalName}</span> is pending approval in{' '}
                          <span className="font-mono text-cyan-300">{searchedPatient.medicalId}</span>'s Patient Portal (<span className="font-semibold text-amber-300">Share Records</span> tab). Once the patient taps Approve, records unlock automatically.
                        </p>
                        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => void handleSearchPatient(searchedPatient.medicalId)}
                            className="px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/40 text-xs font-semibold flex items-center gap-1.5"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>Check Approval Status Now</span>
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <Lock className="w-12 h-12 text-amber-400 mx-auto" />
                        <h3 className="text-base font-bold text-white">Record Protected by Patient Consent</h3>
                        <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                          To protect patient healthcare privacy, previous hospital diagnoses, prescriptions, and test results are confidential. You can request digital consent from the patient or initiate the emergency break-glass procedure for trauma cases.
                        </p>
                      </>
                    )}
                  </div>
                )}

                {/* IF AUTHORIZED: UNLOCK COMPLETE HEALTH PROFILE */}
                {accessState.hasAccess && (
                  <div className="space-y-6">
                    {/* CRITICAL ALLERGY ALERT BANNER */}
                    {patientAllergies.length > 0 && (
                      <div className="p-4 rounded-2xl bg-rose-500/15 border-2 border-rose-500/50 text-xs">
                        <div className="flex items-center gap-2 text-rose-400 font-bold uppercase tracking-wider mb-1">
                          <AlertTriangle className="w-4 h-4" />
                          <span>Recorded Patient Allergies & Contraindications</span>
                        </div>
                        <div className="flex flex-wrap gap-2 mt-2">
                          {patientAllergies.map(alg => (
                            <span 
                              key={alg.id}
                              className="px-2.5 py-1 rounded-lg bg-rose-950/80 border border-rose-500/40 text-rose-200 font-medium text-xs flex items-center gap-1.5"
                            >
                              <span className="w-2 h-2 rounded-full bg-rose-400"></span>
                              <b>{alg.allergen}</b>: {alg.reactionDescription} ({alg.severity} Severity)
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* AI MEDICAL SUMMARY DISPLAY (MODULE 7) */}
                    {aiSummary && (
                      <div className="p-6 rounded-3xl bg-gradient-to-br from-slate-900 via-cyan-950/30 to-slate-900 border border-cyan-500/40 shadow-2xl relative animate-in fade-in duration-300">
                        <div className="flex items-center justify-between border-b border-cyan-800/40 pb-3 mb-4">
                          <div className="flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-cyan-400" />
                            <span className="text-xs font-bold text-white uppercase tracking-wider">
                              AI Clinical Synthesis Engine
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-400 font-mono">
                            Synthesized at {aiSummary.generatedAt} • Cross-Hospital Data
                          </span>
                        </div>

                        <p className="text-xs text-slate-200 leading-relaxed mb-4">
                          {aiSummary.patientOverview}
                        </p>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs mb-4">
                          <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800">
                            <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider block mb-1.5">
                              Clinical Trajectory Across Facilities
                            </span>
                            <p className="text-slate-300 text-xs leading-relaxed">
                              {aiSummary.clinicalTrajectory}
                            </p>
                          </div>

                          <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800">
                            <span className="text-[10px] font-bold text-rose-400 uppercase tracking-wider block mb-1.5">
                              Clinical Risk Factors & Red Flags
                            </span>
                            <ul className="space-y-1 text-slate-300">
                              {aiSummary.riskFactors.map((r, i) => (
                                <li key={i} className="flex items-start gap-1.5">
                                  <span className="text-rose-400 font-bold">•</span>
                                  <span>{r}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                          <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                            <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                              Active Medications on File
                            </span>
                            <div className="text-slate-300">{aiSummary.activeMedications.join(' | ')}</div>
                          </div>

                          <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                            <span className="text-[10px] font-bold text-amber-400 uppercase block mb-1">
                              Abnormal Lab Alerts
                            </span>
                            <div className="text-slate-300">{aiSummary.abnormalLabAlerts.join(' | ')}</div>
                          </div>
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-800/80 text-[10px] text-slate-500 italic">
                          * Grounded Clinical Notice: Summary is strictly generated from patient records stored on MediConnect network. It does not invent diagnoses or replace physician judgment.
                        </div>
                      </div>
                    )}

                    {/* Patient Overview Details */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
                        <span className="text-slate-500 block">DOB / Age / Gender</span>
                        <span className="font-semibold text-white">
                          {searchedPatient.dateOfBirth} ({searchedPatient.gender})
                        </span>
                      </div>
                      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
                        <span className="text-slate-500 block">Blood Group</span>
                        <span className="font-bold text-rose-400 text-sm">{searchedPatient.bloodGroup}</span>
                      </div>
                      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
                        <span className="text-slate-500 block">Emergency Contact</span>
                        <span className="font-semibold text-white">
                          {searchedPatient.emergencyContactName} ({searchedPatient.emergencyContactPhone})
                        </span>
                      </div>
                    </div>

                    {/* PATIENT PRESCRIPTIONS (DOCTOR-ONLY AUTHORED Rx) */}
                    <div className="p-5 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <h3 className="text-base font-bold text-white flex items-center gap-2">
                            <Pill className="w-4 h-4 text-indigo-400" />
                            <span>Active Prescriptions &amp; Medications ({patientPrescriptions.length})</span>
                          </h3>
                          <p className="text-xs text-slate-400">
                            Only verified assigned doctors can prescribe medications to a patient&apos;s profile
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowAddRxModal(true)}
                          className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Prescribe Medication (Rx)</span>
                        </button>
                      </div>

                      {patientPrescriptions.length === 0 ? (
                        <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-xs text-slate-400 text-center">
                          No active prescriptions recorded for this patient yet.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {patientPrescriptions.map(rx => (
                            <div key={rx.id} className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col justify-between gap-2">
                              <div>
                                <div className="flex items-center justify-between gap-2 mb-1">
                                  <span className="text-xs font-bold text-white">{rx.medicationName}</span>
                                  <span className="text-[10px] font-mono text-slate-400">{rx.prescribedDate}</span>
                                </div>
                                <div className="text-[11px] font-semibold text-cyan-300">
                                  {rx.dosage} • {rx.frequency} ({rx.durationDays} days)
                                </div>
                                <p className="text-[11px] text-slate-400 mt-1">{rx.instructions}</p>
                              </div>
                              <div className="flex items-center justify-between text-[10px] text-slate-500 pt-2 border-t border-slate-800/80">
                                <span>By {rx.doctorName} • {rx.hospitalName}</span>
                                <button
                                  type="button"
                                  onClick={() => generatePrescriptionPDF(searchedPatient, rx)}
                                  className="text-cyan-300 hover:text-cyan-200 font-semibold flex items-center gap-1"
                                >
                                  <Download className="w-3 h-3" />
                                  <span>Rx PDF</span>
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* PATIENT MEDICAL FILES & DIAGNOSTIC REPORTS */}
                    <div className="p-5 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <h3 className="text-base font-bold text-white flex items-center gap-2">
                            <FlaskConical className="w-4 h-4 text-emerald-400" />
                            <span>Patient Medical Files & Lab Reports ({patientLabs.length})</span>
                          </h3>
                          <p className="text-xs text-slate-400">
                            Upload test reports, scans, or documents directly to this patient's record
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowUploadFileModal(true)}
                          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload File</span>
                        </button>
                      </div>

                      {patientLabs.length === 0 ? (
                        <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-xs text-slate-400 text-center">
                          No medical files uploaded for this patient yet.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {patientLabs.map(lab => (
                            <div key={lab.id} className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                                    <span>{lab.testName}</span>
                                    {lab.isAbnormal && (
                                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-400 font-bold">
                                        Abnormal
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-slate-400">
                                    {lab.category} • {lab.hospitalName || 'Network Facility'}
                                  </div>
                                  {lab.fileName && (
                                    <div className="text-[10px] font-mono text-cyan-300 mt-0.5">
                                      File: {lab.fileName}
                                    </div>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setPreviewReport(lab)}
                                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 text-[10px] font-semibold flex items-center gap-1 shrink-0"
                                >
                                  <Eye className="w-3 h-3" />
                                  <span>View</span>
                                </button>
                              </div>
                              <p className="text-[11px] text-slate-300">{lab.resultSummary}</p>
                              <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-800/80">
                                <span>{lab.testDate}</span>
                                <span>
                                  {lab.uploadedByRole === 'doctor'
                                    ? `Uploaded by ${lab.uploadedByName || 'Doctor'}`
                                    : lab.uploadedByRole === 'patient'
                                    ? 'Uploaded by Patient'
                                    : 'Hospital Record'}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* UNIFIED CROSS-HOSPITAL CHRONOLOGICAL TIMELINE */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-base font-bold text-white flex items-center gap-2">
                            <Activity className="w-4 h-4 text-cyan-400" />
                            <span>Complete Cross-Hospital Medical History Timeline</span>
                          </h3>
                          <p className="text-xs text-slate-400">
                            Chronological consultations and treatment plans from all network hospitals
                          </p>
                        </div>
                        <button
                          onClick={() => generateMedicalReportPDF(searchedPatient, patientRecords, patientPrescriptions, patientAllergies, patientConditions)}
                          className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 border border-slate-700"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Export PDF</span>
                        </button>
                      </div>

                      <div className="space-y-4">
                        {patientRecords.map(rec => (
                          <div key={rec.id} className="p-5 rounded-3xl bg-slate-900 border border-slate-800 space-y-3">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-bold text-white">{rec.diagnosis}</span>
                                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 font-semibold">
                                    {rec.visitType}
                                  </span>
                                </div>
                                <div className="text-xs text-slate-400 mt-0.5">
                                  {rec.hospitalName} • Dr. {rec.doctorName} ({rec.department})
                                </div>
                              </div>
                              <span className="text-xs font-mono text-slate-400">{rec.visitDate}</span>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                              <div>
                                <span className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                                  Chief Complaint & Symptoms
                                </span>
                                <p className="text-slate-300">{rec.chiefComplaint}</p>
                                {rec.symptoms && <p className="text-slate-400 text-[11px] mt-1">{rec.symptoms}</p>}
                              </div>

                              <div>
                                <span className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                                  Vitals at Visit
                                </span>
                                <div className="text-slate-300 font-mono text-[11px]">
                                  BP: {rec.vitals.systolicBp}/{rec.vitals.diastolicBp} mmHg | Pulse: {rec.vitals.heartRate} bpm | SpO2: {rec.vitals.spo2Percent}%
                                </div>
                              </div>
                            </div>

                            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 text-xs">
                              <span className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                                Clinical Notes & Treatment Plan
                              </span>
                              <p className="text-slate-300 mb-1">{rec.clinicalNotes}</p>
                              <p className="text-cyan-300 font-semibold">Plan: {rec.treatmentPlan}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ASSIGNED PATIENTS TAB (STRICT ISOLATION) */}
        {activeTab === 'assigned' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-white">Your Assigned Patients</h2>
              <p className="text-xs text-slate-400">
                You can only view medical records, upload files, and add consultations for patients who have explicitly granted you access.
              </p>
            </div>

            {assignedPatients.length === 0 ? (
              <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 text-center space-y-3">
                <Lock className="w-10 h-10 text-amber-400 mx-auto" />
                <h3 className="text-base font-bold text-white">No Patients Assigned Yet</h3>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  Patients can assign you from their Patient Portal under "Share Medical Records", or you can search a patient by Medical ID and request access.
                </p>
                <button
                  onClick={() => setActiveTab('search')}
                  className="px-5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold"
                >
                  Search Patient by Medical ID
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {assignedPatients.map(({ patient: ap, permission }) => (
                  <div
                    key={ap.id}
                    className="p-5 rounded-3xl bg-slate-900 border border-cyan-500/25 hover:border-cyan-400/50 transition-all flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-base font-bold text-white">{ap.fullName}</span>
                        <span className="font-mono text-xs font-bold text-cyan-300 bg-cyan-950/80 px-2.5 py-0.5 rounded-lg border border-cyan-500/30">
                          {ap.medicalId}
                        </span>
                      </div>
                      <div className="text-xs text-slate-400">
                        DOB: {ap.dateOfBirth} • Blood Group: <span className="text-rose-400 font-bold">{ap.bloodGroup}</span> • {ap.gender}
                      </div>
                      <div className="text-[11px] text-emerald-400 mt-2">
                        Access: {permission.accessType} {permission.expiresAt ? `(Expires: ${permission.expiresAt.split('T')[0]})` : '(Permanent)'}
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery(ap.medicalId);
                          handleSearchPatient(ap.medicalId);
                          setActiveTab('search');
                        }}
                        className="flex-1 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold"
                      >
                        Open Patient Records
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSearchedPatient(ap);
                          setAccessState({ hasAccess: true, permission });
                          loadPatientData(ap.id);
                          setShowUploadFileModal(true);
                        }}
                        className="px-3.5 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 text-xs font-semibold flex items-center gap-1"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload File</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* MY CONSULTATIONS TAB */}
        {activeTab === 'consultations' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-white">Consultations Authored by You</h2>
              <p className="text-xs text-slate-400">
                Showing consultations only for patients currently assigned to you.
              </p>
            </div>
            <div className="space-y-4">
              {storage
                .getRecords()
                .filter(
                  r =>
                    r.doctorId === doctor.id &&
                    storage.checkDoctorAccess(doctor.id, r.patientId).hasAccess
                )
                .map(r => (
                  <div key={r.id} className="p-5 rounded-3xl bg-slate-900 border border-slate-800">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-bold text-white">{r.diagnosis}</span>
                      <span className="text-xs font-mono text-slate-400">{r.visitDate}</span>
                    </div>
                    <p className="text-xs text-slate-300">{r.clinicalNotes}</p>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* PROFILE & HOSPITAL AFFILIATION TAB */}
        {activeTab === 'profile' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-white">Doctor Credentials &amp; Hospital Affiliation</h2>
              <p className="text-xs text-slate-400">
                View your verified medical license details and select or update the hospital you belong to across India.
              </p>
            </div>

            {affiliationSavedMsg && (
              <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-200 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{affiliationSavedMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Credentials Card */}
              <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4 text-xs">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2 text-cyan-300 font-bold uppercase tracking-wider text-[11px]">
                    <Stethoscope className="w-4 h-4" />
                    <span>Practitioner Identity</span>
                  </div>
                  <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 font-semibold border border-emerald-500/30">
                    {doctor.isVerified ? 'Verified Doctor' : 'Pending Verification'}
                  </span>
                </div>

                <div>
                  <span className="text-slate-500 block">Full Name</span>
                  <span className="font-semibold text-white text-sm">{doctor.fullName}</span>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-slate-500 block">Medical License Registration</span>
                    <span className="font-mono font-bold text-cyan-400">{doctor.medicalLicenseNumber}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Qualification</span>
                    <span className="font-semibold text-white">{doctor.qualification}</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-slate-500 block">Specialization</span>
                    <span className="font-semibold text-white">{doctor.specialization}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Department</span>
                    <span className="font-semibold text-white">{doctor.department}</span>
                  </div>
                </div>
                <div>
                  <span className="text-slate-500 block">Current Affiliated Hospital</span>
                  <div className="mt-1 p-3 rounded-2xl bg-slate-950/90 border border-cyan-500/30 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                        {affiliatedHospital?.hospitalCode || doctor.primaryHospitalId}
                      </span>
                      {affiliatedHospital?.registrationNumber && (
                        <span className="font-mono text-[10px] text-slate-400">
                          {affiliatedHospital.registrationNumber}
                        </span>
                      )}
                    </div>
                    <div className="font-bold text-white text-sm">{doctor.primaryHospitalName}</div>
                    {affiliatedHospital && (
                      <a
                        href={getGoogleMapsDirectionsUrl(affiliatedHospital)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group block mt-1.5 p-2 rounded-xl bg-slate-900/80 hover:bg-cyan-950/40 border border-slate-800 hover:border-cyan-500/40 transition-colors"
                      >
                        <div className="text-[11px] text-slate-300 group-hover:text-white flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                          <span>{formatHospitalDestination(affiliatedHospital)}</span>
                        </div>
                        <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-cyan-300 group-hover:text-cyan-200">
                          <Navigation className="w-3 h-3" />
                          <span>Show Route on Google Maps</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </div>
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {/* Update Affiliated Hospital Card */}
              <form
                onSubmit={handleSaveHospitalAffiliation}
                className="p-6 rounded-3xl bg-slate-900 border border-cyan-500/30 space-y-4 text-xs"
              >
                <div className="flex items-center gap-2 text-cyan-300 font-bold uppercase tracking-wider text-[11px] border-b border-slate-800 pb-3">
                  <Building2 className="w-4 h-4" />
                  <span>Select / Change Your Affiliated Hospital</span>
                </div>

                <p className="text-slate-400 leading-relaxed">
                  Choose the hospital you belong to from the <b className="text-white">{allHospitals.length.toLocaleString()}</b> verified PAN-India hospitals. Patients will see this hospital next to your name when granting access or reviewing prescriptions.
                </p>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Hospital You Belong To *
                  </label>
                  <SearchableHospitalSelect
                    hospitals={allHospitals}
                    value={affiliationHospitalId}
                    onChange={setAffiliationHospitalId}
                    placeholder="Search hospital name, MC-HOSP ID, city or state..."
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Clinical Department
                  </label>
                  <input
                    type="text"
                    value={affiliationDepartment}
                    onChange={e => setAffiliationDepartment(e.target.value)}
                    placeholder="e.g. Cardiology, General Medicine, Orthopedics"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-cyan-500 text-xs text-white"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs flex items-center justify-center gap-2 transition-colors shadow-lg shadow-cyan-600/20"
                >
                  <Building2 className="w-4 h-4" />
                  <span>Save Hospital Affiliation</span>
                </button>
              </form>
            </div>
          </div>
        )}
      </main>

      {/* BREAK-GLASS EMERGENCY MODAL */}
      {showEmergencyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <div className="w-full max-w-lg rounded-3xl bg-[#140608] border-2 border-rose-500/60 p-6 sm:p-8 shadow-2xl text-left">
            <div className="flex items-center gap-2 text-rose-500 font-bold uppercase tracking-wider text-xs mb-3">
              <AlertTriangle className="w-5 h-5 animate-pulse" />
              <span>BREAK-GLASS EMERGENCY ACCESS PROTOCOL</span>
            </div>

            <h3 className="text-xl font-bold text-white mb-2">
              Critical Emergency Override for {searchedPatient?.medicalId}
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed mb-4">
              You are about to access protected patient medical records without explicit prior digital consent. This override is reserved strictly for emergency trauma situations where patient life or limb is in immediate jeopardy.
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-rose-300 mb-1">
                  Mandatory Clinical Justification *
                </label>
                <textarea
                  required
                  rows={3}
                  value={emergencyJustification}
                  onChange={e => setEmergencyJustification(e.target.value)}
                  placeholder="e.g. Unconscious patient presented to ER with acute cardiac distress. Immediate access required to inspect previous cardiac interventions and allergy contraindications."
                  className="w-full p-3 rounded-xl bg-slate-950 border border-rose-500/40 text-xs text-white placeholder-slate-500"
                />
              </div>

              <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/30 text-[11px] text-rose-200 space-y-1">
                <div>• Your Doctor Identity: <b>{doctor.fullName}</b></div>
                <div>• Medical License Number: <b>{doctor.medicalLicenseNumber}</b></div>
                <div>• Hospital: <b>{doctor.primaryHospitalName}</b></div>
                <div>• An immutable high-priority audit log will be filed immediately.</div>
              </div>

              <div className="flex items-start gap-2">
                <input
                  type="checkbox"
                  id="ackEmergency"
                  checked={emergencyAcknowledged}
                  onChange={e => setEmergencyAcknowledged(e.target.checked)}
                  className="mt-1 rounded border-rose-500 bg-slate-950 text-rose-600"
                />
                <label htmlFor="ackEmergency" className="text-xs text-slate-300">
                  I solemnly declare under my medical license that this emergency access is clinically vital to prevent irreversible patient harm.
                </label>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEmergencyModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-900 text-slate-300 font-semibold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!emergencyAcknowledged || !emergencyJustification}
                  onClick={handleExecuteBreakGlass}
                  className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-bold text-xs shadow-lg shadow-rose-600/30"
                >
                  Confirm Emergency Override
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* REQUEST ACCESS MODAL */}
      {showRequestAccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-cyan-500/30 p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-2">Request Medical Record Permission</h3>
            <p className="text-xs text-slate-400 mb-4">
              Send an authorization request directly to Patient ID <span className="font-mono text-cyan-300">{searchedPatient?.medicalId}</span>'s MediConnect portal.
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Clinical Reason *</label>
                <textarea
                  rows={3}
                  value={requestAccessReason}
                  onChange={e => setRequestAccessReason(e.target.value)}
                  className="w-full p-3 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowRequestAccessModal(false)}
                  className="flex-1 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleSendRequestAccess()}
                  className="flex-1 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold"
                >
                  Dispatch Request
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ADD CONSULTATION & NEW RECORD MODAL */}
      {showAddConsultationModal && searchedPatient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
          <div className="w-full max-w-2xl rounded-3xl bg-slate-900 border border-cyan-500/30 p-6 sm:p-8 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
              <div>
                <h3 className="text-lg font-bold text-white">Add New Clinical Consultation</h3>
                <p className="text-xs text-slate-400">
                  Patient: <span className="text-white font-semibold">{searchedPatient.fullName}</span> ({searchedPatient.medicalId})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowOcrModal(true)}
                className="px-3 py-1.5 rounded-xl bg-cyan-950 text-cyan-300 border border-cyan-500/30 text-xs font-semibold flex items-center gap-1.5"
              >
                <ScanLine className="w-3.5 h-3.5" />
                <span>Scan Physical Paper (OCR)</span>
              </button>
            </div>

            <form onSubmit={handleSaveConsultation} className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Department</label>
                  <input
                    type="text"
                    required
                    value={consultDepartment}
                    onChange={e => setConsultDepartment(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Visit Type</label>
                  <select
                    value={consultVisitType}
                    onChange={e => setConsultVisitType(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs"
                  >
                    <option value="OPD">OPD Consultation</option>
                    <option value="IPD">Inpatient / Ward</option>
                    <option value="Emergency">Emergency Room</option>
                    <option value="Follow-up">Follow-up Review</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Chief Complaint *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Recurrent retrosternal chest pain on exertion"
                  value={consultChiefComplaint}
                  onChange={e => setConsultChiefComplaint(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Primary Diagnosis *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Stable Angina Pectoris, Coronary Artery Disease"
                  value={consultDiagnosis}
                  onChange={e => setConsultDiagnosis(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs"
                />
              </div>

              {/* Vitals row */}
              <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                  Recorded Patient Vitals
                </span>
                <div className="grid grid-cols-4 gap-2 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-500 block">BP Systolic</span>
                    <input
                      type="number"
                      value={consultVitals.systolicBp}
                      onChange={e => setConsultVitals({ ...consultVitals, systolicBp: Number(e.target.value) })}
                      className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 text-white text-xs font-mono"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">BP Diastolic</span>
                    <input
                      type="number"
                      value={consultVitals.diastolicBp}
                      onChange={e => setConsultVitals({ ...consultVitals, diastolicBp: Number(e.target.value) })}
                      className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 text-white text-xs font-mono"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">Pulse (bpm)</span>
                    <input
                      type="number"
                      value={consultVitals.heartRate}
                      onChange={e => setConsultVitals({ ...consultVitals, heartRate: Number(e.target.value) })}
                      className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 text-white text-xs font-mono"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">SpO2 (%)</span>
                    <input
                      type="number"
                      value={consultVitals.spo2Percent}
                      onChange={e => setConsultVitals({ ...consultVitals, spo2Percent: Number(e.target.value) })}
                      className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 text-white text-xs font-mono"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Clinical Notes & Observations</label>
                <textarea
                  rows={3}
                  value={consultClinicalNotes}
                  onChange={e => setConsultClinicalNotes(e.target.value)}
                  placeholder="Clinical findings, examination details, or paste OCR extracted notes..."
                  className="w-full p-3 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Treatment Plan</label>
                <input
                  type="text"
                  value={consultTreatmentPlan}
                  onChange={e => setConsultTreatmentPlan(e.target.value)}
                  placeholder="e.g. Low sodium diet, schedule treadmill test in 4 weeks"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs"
                />
              </div>

              {/* ATTACH PRESCRIPTION WITH ALLERGY CHECK */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                <span className="text-xs font-bold text-white block">Prescribe Medications (Digital Rx)</span>

                {allergyWarning && (
                  <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-500/50 text-rose-300 text-xs font-semibold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                    <span>{allergyWarning}</span>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Medication Name (e.g. Telmisartan)"
                    value={currentRxInput.medicationName}
                    onChange={e => handleRxMedicationChange(e.target.value)}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Dosage (e.g. 40mg)"
                    value={currentRxInput.dosage}
                    onChange={e => setCurrentRxInput({ ...currentRxInput, dosage: e.target.value })}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs"
                  />
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Frequency (e.g. Once daily after breakfast)"
                    value={currentRxInput.frequency}
                    onChange={e => setCurrentRxInput({ ...currentRxInput, frequency: e.target.value })}
                    className="flex-1 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddRxItem}
                    className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold"
                  >
                    + Add Medication
                  </button>
                </div>

                {newRxList.length > 0 && (
                  <div className="space-y-1.5 pt-2">
                    {newRxList.map((item, idx) => (
                      <div key={idx} className="p-2 rounded bg-slate-900 border border-slate-800 flex items-center justify-between text-xs">
                        <span><b>{item.medicationName}</b> ({item.dosage}) - {item.frequency}</span>
                        <button
                          type="button"
                          onClick={() => setNewRxList(newRxList.filter((_, i) => i !== idx))}
                          className="text-rose-400 hover:text-rose-300"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddConsultationModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold shadow-lg shadow-cyan-600/30"
                >
                  Save Consultation & Associate Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* OCR SCANNER MODAL */}
      {showOcrModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl bg-slate-900 border border-cyan-500/40 p-6 shadow-2xl">
            <div className="flex items-center gap-2 text-cyan-400 font-bold uppercase tracking-wider text-xs mb-2">
              <ScanLine className="w-4 h-4" />
              <span>Medical Document OCR Scanner</span>
            </div>
            <h3 className="text-base font-bold text-white mb-2">
              Extract Data from Paper Prescriptions or Lab Slips
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Simulate scanning external diagnostic lab slips or handwritten prescriptions to auto-extract parameters directly into clinical notes.
            </p>

            <div className="space-y-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={isScanningOcr}
                  onClick={() => handleRunOcrScan('lab_report')}
                  className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold"
                >
                  {isScanningOcr ? 'Scanning Lab Report...' : 'Scan Lab Report Slip'}
                </button>
                <button
                  type="button"
                  disabled={isScanningOcr}
                  onClick={() => handleRunOcrScan('prescription')}
                  className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold"
                >
                  {isScanningOcr ? 'Scanning Prescription...' : 'Scan Prescription Slip'}
                </button>
              </div>

              {ocrResult && (
                <div className="p-4 rounded-2xl bg-slate-950 border border-cyan-500/30 text-xs space-y-2 animate-in fade-in">
                  <div className="text-emerald-400 font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>OCR Text Successfully Extracted!</span>
                  </div>
                  <pre className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 font-mono text-[11px] whitespace-pre-wrap text-slate-300">
                    {ocrResult.rawText}
                  </pre>
                  <p className="text-[11px] text-cyan-300">
                    Extracted text has been automatically copied into the consultation clinical notes.
                  </p>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowOcrModal(false)}
                className="w-full py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold mt-2"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DOCTOR-ONLY ADD PRESCRIPTION (Rx) MODAL */}
      {showAddRxModal && searchedPatient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-indigo-500/40 p-6 shadow-2xl">
            <div className="flex items-center gap-2 text-indigo-400 text-xs font-bold uppercase tracking-wider mb-1">
              <Pill className="w-4 h-4" />
              <span>Doctor-Only Prescription Authority</span>
            </div>
            <h3 className="text-lg font-bold text-white mb-1">
              Prescribe Medication for {searchedPatient.fullName}
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Prescribed by <b>{doctor.fullName}</b> ({doctor.primaryHospitalName})
            </p>

            {standaloneRxWarning && (
              <div className="mb-4 p-3 rounded-xl bg-rose-500/20 border border-rose-500/50 text-rose-200 text-xs font-semibold flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
                <span>{standaloneRxWarning}</span>
              </div>
            )}

            <form onSubmit={handleSaveStandaloneRx} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Medication Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Atorvastatin, Rosuvastatin, Metformin"
                  value={standaloneRxForm.medicationName}
                  onChange={e => handleStandaloneRxMedChange(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Dosage *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 20 mg"
                    value={standaloneRxForm.dosage}
                    onChange={e => setStandaloneRxForm({ ...standaloneRxForm, dosage: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Duration (Days) *</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={standaloneRxForm.durationDays}
                    onChange={e => setStandaloneRxForm({ ...standaloneRxForm, durationDays: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Frequency *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Once daily at bedtime"
                  value={standaloneRxForm.frequency}
                  onChange={e => setStandaloneRxForm({ ...standaloneRxForm, frequency: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Clinical Instructions</label>
                <input
                  type="text"
                  placeholder="e.g. Take after dinner with water"
                  value={standaloneRxForm.instructions}
                  onChange={e => setStandaloneRxForm({ ...standaloneRxForm, instructions: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddRxModal(false);
                    setStandaloneRxWarning(null);
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-lg shadow-indigo-600/30"
                >
                  Save Prescription (Rx)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DOCTOR DIRECT FILE UPLOAD MODAL */}
      {searchedPatient && (
        <DocumentUploadModal
          isOpen={showUploadFileModal}
          patientId={searchedPatient.id}
          patientName={searchedPatient.fullName}
          uploaderRole="doctor"
          uploaderUserId={user.id}
          uploaderName={doctor.fullName}
          defaultHospitalId={doctor.primaryHospitalId}
          doctorId={doctor.id}
          onClose={() => setShowUploadFileModal(false)}
          onSuccess={() => loadPatientData(searchedPatient.id)}
        />
      )}

      {/* DOCUMENT PREVIEW MODAL */}
      <DocumentPreviewModal
        report={previewReport}
        onClose={() => setPreviewReport(null)}
      />

      {/* PATIENT QR CODE SCANNER MODAL */}
      <QRScannerModal
        isOpen={showQrScannerModal}
        onClose={() => setShowQrScannerModal(false)}
        onScannedMedicalId={(medicalId, rawPayload) => {
          const snapshot = extractPatientSnapshotFromQrPayload(rawPayload);
          if (snapshot) {
            storage.importOrSyncExternalPatient(snapshot);
          }
          setSearchQuery(medicalId);
          setActiveTab('search');
          void handleSearchPatient(medicalId);
        }}
      />
    </div>
  );
};
