import React, { useState, useEffect, useMemo } from 'react';
import { UserRole, User, PatientProfile } from '../../types';
import { storage } from '../../services/storageService';
import { supabase, isSupabaseConfigured } from '../../services/supabaseClient';
import {
  getConfiguredGoogleClientId,
  redirectToGoogleAccounts
} from '../../services/googleAuthService';
import { NewIdRevealView } from './NewIdRevealView';
import { SearchableHospitalSelect } from '../common/SearchableHospitalSelect';
import {
  X,
  UserCheck,
  Stethoscope,
  Building2,
  Mail,
  KeyRound,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  Eye,
  EyeOff,
  ArrowLeft,
  ChevronRight,
  ExternalLink
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface AuthModalProps {
  isOpen: boolean;
  initialRole?: UserRole;
  initialMode?: 'login' | 'register';
  onClose: () => void;
  onSuccess: (user: User) => void;
}

type AuthStep = 'credentials' | 'google_picker' | 'complete_profile' | 'id_reveal';

interface PendingIdReveal {
  user: User;
  role: UserRole;
  generatedId: string;
  patient?: PatientProfile;
  subtitle?: string;
  isGoogleAccount: boolean;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialRole = 'patient',
  initialMode = 'login',
  onClose,
  onSuccess
}) => {
  const [role, setRole] = useState<UserRole>(initialRole);
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [authStep, setAuthStep] = useState<AuthStep>('credentials');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [pendingReveal, setPendingReveal] = useState<PendingIdReveal | null>(null);

  // Local Gmail sign-in inputs
  const [gmailName, setGmailName] = useState('');
  const [gmailAddress, setGmailAddress] = useState('');
  const [gmailHospitalId, setGmailHospitalId] = useState('hosp-1');
  const [pendingGoogleEmail, setPendingGoogleEmail] = useState('');
  const [patientAddressInput, setPatientAddressInput] = useState('');

  // Login form state
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // Patient Registration state
  const [patientForm, setPatientForm] = useState({
    username: '',
    fullName: '',
    email: '',
    password: '',
    phone: '',
    dateOfBirth: '1995-05-15',
    gender: 'Male' as 'Male' | 'Female' | 'Other',
    bloodGroup: 'O+' as 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-',
    city: 'New Delhi',
    emergencyContactName: '',
    emergencyContactPhone: '',
    emergencyContactRelation: 'Family',
    isOrganDonor: true,
  });

  // Doctor Registration state
  const [doctorForm, setDoctorForm] = useState({
    username: '',
    fullName: '',
    email: '',
    password: '',
    phone: '',
    medicalLicenseNumber: '',
    specialization: 'General Medicine',
    primaryHospitalId: 'hosp-1',
    qualification: 'MBBS, MD',
    yearsOfExperience: 5,
    department: 'General Medicine'
  });

  // Hospital Admin Registration state
  const [adminForm, setAdminForm] = useState({
    username: '',
    email: '',
    password: '',
    hospitalName: '',
    city: 'New Delhi',
    state: 'Delhi'
  });

  // Sync modal props when opened
  useEffect(() => {
    if (isOpen) {
      setRole(initialRole);
      setMode(initialMode);
      setAuthStep('credentials');
      setError(null);
      setSuccessMsg(null);
      setPendingReveal(null);
      setPendingGoogleEmail('');
      setPatientAddressInput('');
      setGmailName('');
      setGmailAddress('');
      setGmailHospitalId('hosp-1');
    }
  }, [isOpen, initialRole, initialMode]);

  const allHospitals = useMemo(() => storage.getHospitals(), [isOpen]);

  if (!isOpen) return null;

  // Thematic styles per role
  const getRoleTheme = () => {
    switch (role) {
      case 'patient':
        return {
          title: 'Patient Portal',
          subtitle: 'Access and control your unified digital medical passport',
          bgModal: 'bg-[#0a0f1d]',
          borderModal: 'border-indigo-500/40 shadow-indigo-500/20',
          btnPrimary: 'bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white shadow-lg shadow-indigo-600/30',
          iconColor: 'text-indigo-400',
        };
      case 'doctor':
        return {
          title: 'Doctor Portal',
          subtitle: 'Search and review authorized patient medical histories',
          bgModal: 'bg-[#05141a]',
          borderModal: 'border-cyan-500/40 shadow-cyan-500/20',
          btnPrimary: 'bg-gradient-to-r from-cyan-600 via-teal-500 to-emerald-600 hover:from-cyan-500 hover:to-emerald-500 text-white shadow-lg shadow-cyan-600/30',
          iconColor: 'text-cyan-400',
        };
      case 'hospital_admin':
        return {
          title: 'Hospital Administration',
          subtitle: 'Accreditation, doctor verification and access governance',
          bgModal: 'bg-[#0e0a1a]',
          borderModal: 'border-purple-500/40 shadow-purple-500/20',
          btnPrimary: 'bg-gradient-to-r from-purple-600 via-fuchsia-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white shadow-lg shadow-purple-600/30',
          iconColor: 'text-purple-400',
        };
    }
  };

  const theme = getRoleTheme();
  const hasRealGoogleConfig = Boolean(isSupabaseConfigured || getConfiguredGoogleClientId());

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await storage.loginAccountWithCloud(loginIdentifier, password, role);
      if (res.success && res.user) {
        confetti({ particleCount: 50, spread: 70, origin: { y: 0.7 } });
        onSuccess(res.user);
        onClose();
      } else {
        setError(res.message || 'Login failed. Please check your credentials.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterPatient = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const username = patientForm.username.trim();
      const fullName = (patientForm.fullName || username).trim();
      if (!username || !patientForm.email.trim() || !patientForm.password) {
        throw new Error('Username, email address, and password are required.');
      }
      if (patientForm.password.length < 6) {
        throw new Error('Password must be at least 6 characters.');
      }

      const res = await storage.registerAccountWithCloud({
        role: 'patient',
        username,
        fullName,
        email: patientForm.email.trim().toLowerCase(),
        password: patientForm.password,
        phone: patientForm.phone.trim() || 'Not listed',
        dateOfBirth: patientForm.dateOfBirth,
        gender: patientForm.gender,
        bloodGroup: patientForm.bloodGroup,
        city: patientForm.city,
        emergencyContactName: patientForm.emergencyContactName.trim() || fullName,
        emergencyContactPhone: patientForm.emergencyContactPhone.trim() || patientForm.phone.trim() || 'Not listed',
        emergencyContactRelation: patientForm.emergencyContactRelation,
        isOrganDonor: patientForm.isOrganDonor
      });

      setPendingReveal({
        user: res.user,
        role: 'patient',
        generatedId: res.generatedId || res.patient?.medicalId || '',
        patient: res.patient,
        subtitle: res.savedToDatabase
          ? 'Saved to MediConnect cloud database! Your unified Patient Medical ID and QR Card are active across every device.'
          : 'Your unified Patient Medical ID and QR Card have been generated.',
        isGoogleAccount: false
      });
      setAuthStep('id_reveal');
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const username = doctorForm.username.trim();
      const fullName = (doctorForm.fullName || username).trim();
      if (!username || !doctorForm.email.trim() || !doctorForm.password || !doctorForm.medicalLicenseNumber.trim()) {
        throw new Error('Please fill in username, email, password, and medical license number.');
      }
      if (doctorForm.password.length < 6) {
        throw new Error('Password must be at least 6 characters.');
      }

      const res = await storage.registerAccountWithCloud({
        role: 'doctor',
        username,
        fullName,
        email: doctorForm.email.trim().toLowerCase(),
        password: doctorForm.password,
        phone: doctorForm.phone.trim() || 'Not listed',
        medicalLicenseNumber: doctorForm.medicalLicenseNumber.trim(),
        specialization: doctorForm.specialization.trim(),
        primaryHospitalId: doctorForm.primaryHospitalId,
        qualification: doctorForm.qualification,
        yearsOfExperience: doctorForm.yearsOfExperience,
        department: doctorForm.department
      });

      setPendingReveal({
        user: res.user,
        role: 'doctor',
        generatedId: res.generatedId || res.doctor?.medicalLicenseNumber || '',
        subtitle: 'Doctor account saved to database! You can sign in from any laptop or phone and look up patient Medical IDs.',
        isGoogleAccount: false
      });
      setAuthStep('id_reveal');
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const username = adminForm.username.trim();
      if (!username || !adminForm.email.trim() || !adminForm.password || !adminForm.hospitalName.trim()) {
        throw new Error('Username, email, password, and hospital name are required.');
      }
      if (adminForm.password.length < 6) {
        throw new Error('Password must be at least 6 characters.');
      }

      const res = await storage.registerAccountWithCloud({
        role: 'hospital_admin',
        username,
        fullName: username,
        email: adminForm.email.trim().toLowerCase(),
        password: adminForm.password,
        hospitalName: adminForm.hospitalName.trim(),
        city: adminForm.city.trim(),
        state: adminForm.state.trim()
      });

      storage.setCurrentUser(res.user);
      confetti({ particleCount: 50, spread: 70, origin: { y: 0.7 } });
      onSuccess(res.user);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Admin registration failed');
    } finally {
      setLoading(false);
    }
  };

  // Opens local Gmail Sign-In picker (works for any Gmail without Google Cloud limits)
  const handleOpenLocalGooglePicker = () => {
    setError(null);
    setSuccessMsg(null);
    setAuthStep('google_picker');
  };

  // Local Gmail sign-in execution
  const executeLocalGoogleLogin = (profile: {
    email: string;
    fullName: string;
    hospitalId?: string;
    patientDetails?: Parameters<typeof storage.loginWithGoogle>[1]['patientDetails'];
    doctorDetails?: Parameters<typeof storage.loginWithGoogle>[1]['doctorDetails'];
  }) => {
    setError(null);
    setLoading(true);

    setTimeout(() => {
      try {
        const result = storage.loginWithGoogle(role, profile, false);
        setLoading(false);

        if (result.isNewAccount && result.generatedId) {
          setPendingReveal({
            user: result.user,
            role,
            generatedId: result.generatedId,
            patient: result.patient,
            subtitle:
              role === 'patient'
                ? 'Account created locally! Your new Patient Medical ID & Scannable QR Card are ready for cross-hospital care.'
                : role === 'doctor'
                ? 'Account created locally! Your Clinician Credential ID has been provisioned.'
                : 'Account created locally! Your Hospital Network Node ID is active.',
            isGoogleAccount: true
          });
          setAuthStep('id_reveal');
        } else {
          storage.setCurrentUser(result.user);
          confetti({ particleCount: 55, spread: 70, origin: { y: 0.65 } });
          onSuccess(result.user);
          onClose();
        }
      } catch (err: any) {
        setLoading(false);
        setError(err?.message || 'Unable to sign in with this Gmail account.');
      }
    }, 350);
  };

  const handleLocalGmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const rawEmail = gmailAddress.trim().toLowerCase();
    const rawName = gmailName.trim();

    if (!rawEmail) {
      setError('Please enter your Gmail address.');
      return;
    }

    const formattedEmail = rawEmail.includes('@') ? rawEmail : `${rawEmail}@gmail.com`;
    const derivedName = rawName || formattedEmail.split('@')[0];

    const existingUser = storage.findUserByEmail(formattedEmail);
    if (existingUser) {
      if (existingUser.role !== role) {
        setError(
          `This Gmail (${formattedEmail}) is already registered as a ${existingUser.role.replace('_', ' ')}. Please select that role tab.`
        );
        return;
      }
      executeLocalGoogleLogin({
        email: formattedEmail,
        fullName: existingUser.fullName || derivedName
      });
      return;
    }

    // New patient or new doctor logging in for the first time -> ask them to fill their details first!
    if (role === 'patient') {
      setPendingGoogleEmail(formattedEmail);
      setPatientForm(prev => ({
        ...prev,
        fullName: derivedName,
        email: formattedEmail
      }));
      setAuthStep('complete_profile');
      return;
    }

    if (role === 'doctor') {
      setPendingGoogleEmail(formattedEmail);
      setDoctorForm(prev => ({
        ...prev,
        fullName: derivedName.startsWith('Dr.') ? derivedName : `Dr. ${derivedName}`,
        email: formattedEmail,
        primaryHospitalId: gmailHospitalId
      }));
      setAuthStep('complete_profile');
      return;
    }

    executeLocalGoogleLogin({
      email: formattedEmail,
      fullName: derivedName
    });
  };

  const handleCompleteOnboardingProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!pendingGoogleEmail) return;

    if (role === 'patient') {
      if (!patientForm.fullName.trim() || !patientForm.phone.trim() || !patientForm.emergencyContactName.trim() || !patientForm.emergencyContactPhone.trim()) {
        setError('Please complete all required personal & emergency contact fields.');
        return;
      }
      executeLocalGoogleLogin({
        email: pendingGoogleEmail,
        fullName: patientForm.fullName.trim(),
        patientDetails: {
          phone: patientForm.phone.trim(),
          dateOfBirth: patientForm.dateOfBirth,
          gender: patientForm.gender,
          bloodGroup: patientForm.bloodGroup,
          city: patientForm.city.trim() || 'New Delhi',
          address: patientAddressInput.trim(),
          emergencyContactName: patientForm.emergencyContactName.trim(),
          emergencyContactPhone: patientForm.emergencyContactPhone.trim(),
          emergencyContactRelation: patientForm.emergencyContactRelation.trim() || 'Family',
          isOrganDonor: patientForm.isOrganDonor
        }
      });
      return;
    }

    if (role === 'doctor') {
      if (!doctorForm.fullName.trim() || !doctorForm.phone.trim() || !doctorForm.specialization.trim()) {
        setError('Please complete all required doctor credential fields.');
        return;
      }
      executeLocalGoogleLogin({
        email: pendingGoogleEmail,
        fullName: doctorForm.fullName.trim(),
        hospitalId: doctorForm.primaryHospitalId,
        doctorDetails: {
          phone: doctorForm.phone.trim(),
          medicalLicenseNumber: doctorForm.medicalLicenseNumber.trim() || undefined,
          specialization: doctorForm.specialization.trim(),
          qualification: doctorForm.qualification.trim() || 'MBBS, MD',
          department: doctorForm.department.trim() || doctorForm.specialization.trim(),
          yearsOfExperience: Number(doctorForm.yearsOfExperience) || 1,
          hospitalId: doctorForm.primaryHospitalId
        }
      });
    }
  };

  // Optional live redirect to accounts.google.com
  const handleLiveGoogleRedirect = async () => {
    setError(null);
    if (isSupabaseConfigured && supabase) {
      localStorage.setItem('mediconnect_pending_oauth_role', role);
      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin, queryParams: { prompt: 'select_account' } }
      });
      if (oauthErr) setError(oauthErr.message);
      return;
    }
    try {
      redirectToGoogleAccounts(role);
    } catch (err: any) {
      setError(err?.message || 'Unable to redirect to Google.');
    }
  };

  const handleFinishIdReveal = () => {
    if (!pendingReveal) return;
    storage.setCurrentUser(pendingReveal.user);
    onSuccess(pendingReveal.user);
    onClose();
  };

  // Existing local Gmail accounts saved on this device for the active role
  const savedGmailUsers = storage
    .getUsers()
    .filter(u => u.email.toLowerCase().includes('@gmail.com') && u.role === role);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto animate-in fade-in duration-200">
      <div
        className={`relative w-full max-w-lg rounded-3xl ${theme.bgModal} border ${theme.borderModal} p-6 sm:p-8 shadow-2xl transition-all duration-300 my-8`}
      >
        {/* Close Button */}
        <button
          onClick={() => {
            if (authStep === 'id_reveal' && pendingReveal) {
              handleFinishIdReveal();
            } else {
              onClose();
            }
          }}
          className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors z-20"
        >
          <X className="w-5 h-5" />
        </button>

        {/* STEP 3: ANIMATED NEW ID REVEAL SCREEN */}
        {authStep === 'id_reveal' && pendingReveal ? (
          <NewIdRevealView
            user={pendingReveal.user}
            role={pendingReveal.role}
            generatedId={pendingReveal.generatedId}
            patient={pendingReveal.patient}
            subtitle={pendingReveal.subtitle}
            isGoogleAccount={pendingReveal.isGoogleAccount}
            onContinue={handleFinishIdReveal}
          />
        ) : authStep === 'complete_profile' ? (
          /* FIRST-TIME NEW USER DETAILS STEP (PATIENT OR DOCTOR) */
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => {
                setAuthStep('google_picker');
                setError(null);
              }}
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Gmail Sign-In</span>
            </button>

            <div className="text-center space-y-1">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-[10px] font-bold uppercase tracking-wider">
                <Sparkles className="w-3 h-3" />
                <span>First-Time Setup • {pendingGoogleEmail}</span>
              </div>
              <h2 className="text-xl font-bold text-white">
                {role === 'patient' ? 'Enter Your Patient Details First' : 'Enter Your Doctor Details & Hospital'}
              </h2>
              <p className="text-xs text-slate-400">
                {role === 'patient'
                  ? 'Fill in your real details so your Digital Medical ID, Scannable QR Card, and emergency info are accurate.'
                  : 'Fill in your clinical details and select which PAN-India hospital you belong to.'}
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5 text-xs text-rose-300">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div>{error}</div>
              </div>
            )}

            <form onSubmit={handleCompleteOnboardingProfile} className="space-y-3">
              {role === 'patient' ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">Full Legal Name *</label>
                      <input
                        type="text"
                        required
                        value={patientForm.fullName}
                        onChange={e => setPatientForm({ ...patientForm, fullName: e.target.value })}
                        placeholder="e.g. Sai Prasanna"
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">Phone Number *</label>
                      <input
                        type="tel"
                        required
                        value={patientForm.phone}
                        onChange={e => setPatientForm({ ...patientForm, phone: e.target.value })}
                        placeholder="+91 98765 43210"
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">Date of Birth *</label>
                      <input
                        type="date"
                        required
                        value={patientForm.dateOfBirth}
                        onChange={e => setPatientForm({ ...patientForm, dateOfBirth: e.target.value })}
                        className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">Gender</label>
                      <select
                        value={patientForm.gender}
                        onChange={e => setPatientForm({ ...patientForm, gender: e.target.value as any })}
                        className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">Blood Group</label>
                      <select
                        value={patientForm.bloodGroup}
                        onChange={e => setPatientForm({ ...patientForm, bloodGroup: e.target.value as any })}
                        className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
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

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">City *</label>
                      <input
                        type="text"
                        required
                        value={patientForm.city}
                        onChange={e => setPatientForm({ ...patientForm, city: e.target.value })}
                        placeholder="e.g. Hyderabad, New Delhi"
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">Residential Address</label>
                      <input
                        type="text"
                        value={patientAddressInput}
                        onChange={e => setPatientAddressInput(e.target.value)}
                        placeholder="House / Street / Locality"
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                      />
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2.5">
                    <div className="text-[11px] font-bold text-rose-300 uppercase tracking-wider">
                      Emergency Contact Details *
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        required
                        placeholder="Contact Name"
                        value={patientForm.emergencyContactName}
                        onChange={e => setPatientForm({ ...patientForm, emergencyContactName: e.target.value })}
                        className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
                      />
                      <input
                        type="tel"
                        required
                        placeholder="Contact Phone"
                        value={patientForm.emergencyContactPhone}
                        onChange={e => setPatientForm({ ...patientForm, emergencyContactPhone: e.target.value })}
                        className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Relation (Spouse/Parent)"
                        value={patientForm.emergencyContactRelation}
                        onChange={e => setPatientForm({ ...patientForm, emergencyContactRelation: e.target.value })}
                        className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
                      />
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={patientForm.isOrganDonor}
                      onChange={e => setPatientForm({ ...patientForm, isOrganDonor: e.target.checked })}
                      className="rounded border-slate-600 bg-slate-900 text-indigo-500"
                    />
                    <span>Register as Organ Donor on MediConnect ID</span>
                  </label>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">Doctor Full Name *</label>
                      <input
                        type="text"
                        required
                        value={doctorForm.fullName}
                        onChange={e => setDoctorForm({ ...doctorForm, fullName: e.target.value })}
                        placeholder="Dr. Anand Deshmukh"
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">Phone Number *</label>
                      <input
                        type="tel"
                        required
                        value={doctorForm.phone}
                        onChange={e => setDoctorForm({ ...doctorForm, phone: e.target.value })}
                        placeholder="+91 98111 00000"
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">Specialization *</label>
                      <input
                        type="text"
                        required
                        value={doctorForm.specialization}
                        onChange={e => setDoctorForm({ ...doctorForm, specialization: e.target.value })}
                        placeholder="e.g. Cardiology, General Medicine"
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">Qualification *</label>
                      <input
                        type="text"
                        required
                        value={doctorForm.qualification}
                        onChange={e => setDoctorForm({ ...doctorForm, qualification: e.target.value })}
                        placeholder="e.g. MBBS, MD"
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">Department</label>
                      <input
                        type="text"
                        value={doctorForm.department}
                        onChange={e => setDoctorForm({ ...doctorForm, department: e.target.value })}
                        placeholder="Cardiology"
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">Experience (Yrs)</label>
                      <input
                        type="number"
                        min={0}
                        max={65}
                        value={doctorForm.yearsOfExperience}
                        onChange={e => setDoctorForm({ ...doctorForm, yearsOfExperience: Number(e.target.value) })}
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">Medical License No.</label>
                      <input
                        type="text"
                        value={doctorForm.medicalLicenseNumber}
                        onChange={e => setDoctorForm({ ...doctorForm, medicalLicenseNumber: e.target.value })}
                        placeholder="Auto if blank"
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Hospital You Belong To *
                    </label>
                    <SearchableHospitalSelect
                      hospitals={allHospitals}
                      value={doctorForm.primaryHospitalId}
                      onChange={id => setDoctorForm(prev => ({ ...prev, primaryHospitalId: id }))}
                      placeholder="Search hospital name, MC-HOSP ID, city or state..."
                    />
                  </div>
                </>
              )}

              <button
                type="submit"
                disabled={loading}
                className={`w-full py-3 rounded-xl font-semibold text-xs ${theme.btnPrimary} transition-all`}
              >
                {loading
                  ? 'Saving Details & Minting ID...'
                  : role === 'patient'
                  ? 'Save Details & Generate Medical ID + QR'
                  : 'Save Details & Generate Clinician ID'}
              </button>
            </form>
          </div>
        ) : authStep === 'google_picker' ? (
          /* STEP 2: LOCAL GMAIL ACCOUNT SIGN-IN (WORKS FOR ANY EMAIL LOCALLY) */
          <div className="space-y-5">
            <button
              type="button"
              onClick={() => {
                setAuthStep('credentials');
                setError(null);
              }}
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to sign in</span>
            </button>

            <div className="text-center space-y-2">
              <div className="mx-auto w-12 h-12 rounded-2xl bg-white flex items-center justify-center shadow-lg">
                <svg className="w-6 h-6" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
              </div>
              <h2 className="text-xl font-bold text-white">Local Google / Gmail Sign-In</h2>
              <p className="text-xs text-slate-400">
                Sign in locally with any Gmail account for <span className="text-cyan-300 font-semibold">{theme.title}</span> — no Google Cloud limits.
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5 text-xs text-rose-300">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div>{error}</div>
              </div>
            )}

            {/* Saved Local Gmail Accounts on this device */}
            {savedGmailUsers.length > 0 && (
              <div className="space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Saved Local Accounts ({theme.title})
                </div>
                {savedGmailUsers.map(acc => {
                  const patientId = role === 'patient' ? storage.getPatientByUserId(acc.id)?.medicalId : undefined;
                  const doctorProfile = role === 'doctor' ? storage.getDoctorByUserId(acc.id) : undefined;
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      disabled={loading}
                      onClick={() => executeLocalGoogleLogin({ fullName: acc.fullName, email: acc.email })}
                      className="w-full p-3 rounded-2xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 hover:border-cyan-500/50 flex items-center justify-between gap-3 transition-all text-left group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-cyan-500 to-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                          {acc.fullName.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate group-hover:text-cyan-300 transition-colors">
                            {acc.fullName}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {acc.email}
                            {doctorProfile ? ` • ${doctorProfile.primaryHospitalName}` : ''}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-mono font-semibold">
                          {patientId || doctorProfile?.medicalLicenseNumber || 'Existing ID'}
                        </span>
                        <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-white" />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Enter any Gmail address locally */}
            <form onSubmit={handleLocalGmailSubmit} className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-3">
              <div className="text-[11px] font-bold text-cyan-300 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Sign In / Register with Any Gmail</span>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={gmailName}
                  onChange={e => setGmailName(e.target.value)}
                  placeholder="e.g. Sai Prasanna"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 focus:border-cyan-500 text-white text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Gmail Address *</label>
                <input
                  type="email"
                  required
                  value={gmailAddress}
                  onChange={e => setGmailAddress(e.target.value)}
                  placeholder="yourname@gmail.com"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 focus:border-cyan-500 text-white text-xs"
                />
              </div>

              {role === 'doctor' && (
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Affiliated Hospital (Which Hospital You Belong To) *
                  </label>
                  <SearchableHospitalSelect
                    hospitals={allHospitals}
                    value={gmailHospitalId}
                    onChange={setGmailHospitalId}
                    placeholder="Search hospital name, MC-HOSP ID, city or state..."
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className={`w-full py-2.5 rounded-xl font-semibold text-xs ${theme.btnPrimary} transition-all`}
              >
                {loading ? 'Checking Account...' : 'Continue'}
              </button>
            </form>

            {/* Optional live Google OAuth redirect link */}
            {hasRealGoogleConfig && (
              <div className="pt-1 text-center border-t border-slate-800/80">
                <button
                  type="button"
                  onClick={handleLiveGoogleRedirect}
                  className="mt-3 inline-flex items-center gap-1.5 text-[11px] text-slate-400 hover:text-cyan-300 transition-colors"
                >
                  <span>Or redirect via Live Google OAuth (accounts.google.com)</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        ) : (
          /* STEP 1: CREDENTIALS / REGISTRATION */
          <>
            {/* Role Selector Tabs */}
            <div className="flex p-1.5 rounded-2xl bg-slate-900/90 border border-slate-800 mb-6">
              <button
                type="button"
                onClick={() => { setRole('patient'); setError(null); }}
                className={`flex-1 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                  role === 'patient'
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/40'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Patient</span>
              </button>

              <button
                type="button"
                onClick={() => { setRole('doctor'); setError(null); }}
                className={`flex-1 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                  role === 'doctor'
                    ? 'bg-cyan-600 text-white shadow-md shadow-cyan-600/40'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Stethoscope className="w-3.5 h-3.5" />
                <span>Doctor</span>
              </button>

              <button
                type="button"
                onClick={() => { setRole('hospital_admin'); setError(null); }}
                className={`flex-1 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                  role === 'hospital_admin'
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-600/40'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>Hospital</span>
              </button>
            </div>

            {/* Header */}
            <div className="text-center mb-6">
              <h2 className="text-2xl font-bold text-white mb-1 tracking-tight">
                {mode === 'login' ? `Sign In to ${theme.title}` : `Create ${theme.title} Account`}
              </h2>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                {theme.subtitle}
              </p>
            </div>

            {/* Success or Error Notice */}
            {error && (
              <div className="mb-5 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5 text-xs text-rose-300">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div>{error}</div>
              </div>
            )}

            {successMsg && (
              <div className="mb-5 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-2.5 text-xs text-emerald-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>{successMsg}</div>
              </div>
            )}

            {/* Local Google / Gmail Sign-In Button */}
            <button
              type="button"
              onClick={handleOpenLocalGooglePicker}
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 hover:border-slate-600 text-white text-xs font-semibold flex items-center justify-center gap-3 transition-all mb-5 group shadow-sm"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Continue with Google Account</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-semibold">
                Local Ready
              </span>
            </button>

            <div className="relative flex items-center justify-center mb-5">
              <div className="border-t border-slate-800 w-full"></div>
              <span className="bg-slate-950 px-3 text-[11px] text-slate-500 uppercase tracking-wider">
                or use credentials
              </span>
            </div>

            {/* LOGIN FORM */}
            {mode === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    {role === 'patient'
                      ? 'Username, Email, or Medical ID'
                      : role === 'doctor'
                      ? 'Username, Email, or Medical License No.'
                      : 'Admin Username or Email'}
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      required
                      value={loginIdentifier}
                      onChange={e => setLoginIdentifier(e.target.value)}
                      placeholder={
                        role === 'patient'
                          ? 'Enter username, email, or MC-2026-XXXXX'
                          : role === 'doctor'
                          ? 'Enter username, email, or license number'
                          : 'Enter admin username or email'
                      }
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700/80 focus:border-cyan-500 text-white placeholder-slate-500 text-xs transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-slate-300">Password</label>
                  </div>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-900 border border-slate-700/80 focus:border-cyan-500 text-white placeholder-slate-500 text-xs transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-3 text-slate-400 hover:text-white"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className={`w-full py-3 rounded-xl font-semibold text-xs ${theme.btnPrimary} transition-all`}
                >
                  {loading ? 'Authenticating...' : `Sign In to ${theme.title}`}
                </button>
              </form>
            ) : (
              /* REGISTRATION FORMS */
              role === 'patient' ? (
                <form onSubmit={handleRegisterPatient} className="space-y-3.5 max-h-[60vh] overflow-y-auto pr-1">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">Username *</label>
                      <input
                        type="text"
                        required
                        value={patientForm.username}
                        onChange={e => setPatientForm({ ...patientForm, username: e.target.value })}
                        placeholder="e.g. sai_prasanna"
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">Full Legal Name</label>
                      <input
                        type="text"
                        value={patientForm.fullName}
                        onChange={e => setPatientForm({ ...patientForm, fullName: e.target.value })}
                        placeholder="Defaults to username if blank"
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">Email Address *</label>
                      <input
                        type="email"
                        required
                        value={patientForm.email}
                        onChange={e => setPatientForm({ ...patientForm, email: e.target.value })}
                        placeholder="you@example.com"
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">Password * (min 6 chars)</label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={patientForm.password}
                        onChange={e => setPatientForm({ ...patientForm, password: e.target.value })}
                        placeholder="Create a password"
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Phone Number</label>
                    <input
                      type="tel"
                      value={patientForm.phone}
                      onChange={e => setPatientForm({ ...patientForm, phone: e.target.value })}
                      placeholder="+91 98765 00000"
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">Date of Birth</label>
                      <input
                        type="date"
                        value={patientForm.dateOfBirth}
                        onChange={e => setPatientForm({ ...patientForm, dateOfBirth: e.target.value })}
                        className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">Gender</label>
                      <select
                        value={patientForm.gender}
                        onChange={e => setPatientForm({ ...patientForm, gender: e.target.value as any })}
                        className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">Blood Group</label>
                      <select
                        value={patientForm.bloodGroup}
                        onChange={e => setPatientForm({ ...patientForm, bloodGroup: e.target.value as any })}
                        className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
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

                  <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2.5">
                    <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                      Emergency Medical Contact (Optional)
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="Contact Name"
                        value={patientForm.emergencyContactName}
                        onChange={e => setPatientForm({ ...patientForm, emergencyContactName: e.target.value })}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs"
                      />
                      <input
                        type="tel"
                        placeholder="Contact Phone"
                        value={patientForm.emergencyContactPhone}
                        onChange={e => setPatientForm({ ...patientForm, emergencyContactPhone: e.target.value })}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs"
                      />
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-[11px] flex items-center gap-2">
                    <Sparkles className="w-4 h-4 shrink-0 text-indigo-400" />
                    <span>Your account is saved to the cloud database with a unique Patient Medical ID (<b>MC-YYYY-XXXXX</b>).</span>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className={`w-full py-3 rounded-xl font-semibold text-xs ${theme.btnPrimary} transition-all`}
                  >
                    {loading ? 'Saving Account & Generating ID...' : 'Create Account & Generate ID'}
                  </button>
                </form>
              ) : role === 'doctor' ? (
                <form onSubmit={handleRegisterDoctor} className="space-y-3.5 max-h-[60vh] overflow-y-auto pr-1">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">Username *</label>
                      <input
                        type="text"
                        required
                        value={doctorForm.username}
                        onChange={e => setDoctorForm({ ...doctorForm, username: e.target.value })}
                        placeholder="e.g. dr_anand"
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">Doctor Full Name</label>
                      <input
                        type="text"
                        value={doctorForm.fullName}
                        onChange={e => setDoctorForm({ ...doctorForm, fullName: e.target.value })}
                        placeholder="Dr. Anand Deshmukh"
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">Email Address *</label>
                      <input
                        type="email"
                        required
                        value={doctorForm.email}
                        onChange={e => setDoctorForm({ ...doctorForm, email: e.target.value })}
                        placeholder="doctor@hospital.org"
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">Password * (min 6 chars)</label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={doctorForm.password}
                        onChange={e => setDoctorForm({ ...doctorForm, password: e.target.value })}
                        placeholder="Create a password"
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">Medical License Number *</label>
                      <input
                        type="text"
                        required
                        value={doctorForm.medicalLicenseNumber}
                        onChange={e => setDoctorForm({ ...doctorForm, medicalLicenseNumber: e.target.value })}
                        placeholder="e.g. MCI-MED-99210"
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">Specialization *</label>
                      <input
                        type="text"
                        required
                        value={doctorForm.specialization}
                        onChange={e => setDoctorForm({ ...doctorForm, specialization: e.target.value })}
                        placeholder="e.g. Cardiology"
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Phone</label>
                    <input
                      type="tel"
                      value={doctorForm.phone}
                      onChange={e => setDoctorForm({ ...doctorForm, phone: e.target.value })}
                      placeholder="+91 98111 00000"
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Primary Hospital Affiliation</label>
                    <SearchableHospitalSelect
                      hospitals={allHospitals}
                      value={doctorForm.primaryHospitalId}
                      onChange={id => setDoctorForm({ ...doctorForm, primaryHospitalId: id })}
                      placeholder="Search hospital name, ID (MC-HOSP-...), city or state..."
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className={`w-full py-3 rounded-xl font-semibold text-xs ${theme.btnPrimary} transition-all`}
                  >
                    {loading ? 'Saving Doctor Account...' : 'Create Doctor Account'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleRegisterAdmin} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Admin Username *</label>
                    <input
                      type="text"
                      required
                      value={adminForm.username}
                      onChange={e => setAdminForm({ ...adminForm, username: e.target.value })}
                      placeholder="e.g. metro_admin"
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">Email Address *</label>
                      <input
                        type="email"
                        required
                        value={adminForm.email}
                        onChange={e => setAdminForm({ ...adminForm, email: e.target.value })}
                        placeholder="admin@hospital.org"
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">Password * (min 6 chars)</label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={adminForm.password}
                        onChange={e => setAdminForm({ ...adminForm, password: e.target.value })}
                        placeholder="Create a password"
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Hospital Name *</label>
                    <input
                      type="text"
                      required
                      value={adminForm.hospitalName}
                      onChange={e => setAdminForm({ ...adminForm, hospitalName: e.target.value })}
                      placeholder="e.g. Sunrise Multi-Specialty Hospital"
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className={`w-full py-3 rounded-xl font-semibold text-xs ${theme.btnPrimary} transition-all`}
                  >
                    {loading ? 'Creating Hospital Admin...' : 'Create Hospital Admin Account'}
                  </button>
                </form>
              )
            )}

            {/* Mode Toggle & Sandbox Demo Footer */}
            <div className="mt-6 pt-4 border-t border-slate-800 text-center space-y-2.5">
              {mode === 'login' ? (
                <p className="text-xs text-slate-400">
                  Don't have a MediConnect account?{' '}
                  <button
                    type="button"
                    onClick={() => { setMode('register'); setError(null); }}
                    className={`font-semibold ${theme.iconColor} hover:underline`}
                  >
                    Create Account Now
                  </button>
                </p>
              ) : (
                <p className="text-xs text-slate-400">
                  Already registered with an existing ID?{' '}
                  <button
                    type="button"
                    onClick={() => { setMode('login'); setError(null); }}
                    className={`font-semibold ${theme.iconColor} hover:underline`}
                  >
                    Sign In
                  </button>
                </p>
              )}

              <div>
                <button
                  type="button"
                  onClick={() => {
                    const demoUser = storage.startDemoSandbox(role);
                    onSuccess(demoUser);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-[11px] font-medium text-cyan-300 transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Try Instant {role === 'doctor' ? 'Doctor' : role === 'hospital_admin' ? 'Admin' : 'Patient'} Sandbox Demo</span>
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
