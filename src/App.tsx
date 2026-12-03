import React, { useState, useEffect, Suspense, lazy } from 'react';
import { User, UserRole, PatientProfile } from './types';
import { storage } from './services/storageService';
import { supabase, isSupabaseConfigured } from './services/supabaseClient';
import { consumeGoogleRedirectCallback } from './services/googleAuthService';
import { decodePortablePatientToken } from './services/qrService';
import { Navbar } from './components/common/Navbar';
import { Footer } from './components/common/Footer';
import { DemoAccountSwitcher } from './components/common/DemoAccountSwitcher';
import { LandingPage } from './components/landing/LandingPage';
import { AuthModal } from './components/auth/AuthModal';
import { NewIdRevealView } from './components/auth/NewIdRevealView';
import { SearchableHospitalSelect } from './components/common/SearchableHospitalSelect';

const PatientDashboard = lazy(() =>
  import('./components/patient/PatientDashboard').then(m => ({ default: m.PatientDashboard }))
);
const DoctorDashboard = lazy(() =>
  import('./components/doctor/DoctorDashboard').then(m => ({ default: m.DoctorDashboard }))
);
const HospitalAdminDashboard = lazy(() =>
  import('./components/hospital/HospitalAdminDashboard').then(m => ({ default: m.HospitalAdminDashboard }))
);

interface OAuthRevealState {
  user: User;
  role: UserRole;
  generatedId: string;
  patient?: PatientProfile;
}

interface OAuthOnboardingState {
  role: 'patient' | 'doctor';
  email: string;
  fullName: string;
  avatarUrl?: string;
}

export function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(() => storage.getCurrentUser());
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authRole, setAuthRole] = useState<UserRole>('patient');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [oauthReveal, setOauthReveal] = useState<OAuthRevealState | null>(null);
  const [oauthOnboarding, setOauthOnboarding] = useState<OAuthOnboardingState | null>(null);
  const [oauthPatientForm, setOauthPatientForm] = useState({
    fullName: '',
    phone: '',
    dateOfBirth: '1995-05-15',
    gender: 'Male' as PatientProfile['gender'],
    bloodGroup: 'O+' as PatientProfile['bloodGroup'],
    city: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    emergencyContactRelation: 'Family',
    isOrganDonor: true
  });
  const [oauthDoctorForm, setOauthDoctorForm] = useState({
    fullName: '',
    phone: '',
    specialization: 'General Medicine',
    qualification: 'MBBS, MD',
    department: 'General Medicine',
    yearsOfExperience: 5,
    primaryHospitalId: 'hosp-1'
  });
  const [oauthError, setOauthError] = useState<string | null>(null);
  const [scannedMedicalId, setScannedMedicalId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    const pToken = params.get('p');
    if (pToken) {
      const snapshot = decodePortablePatientToken(pToken);
      if (snapshot?.medicalId) {
        storage.importOrSyncExternalPatient(snapshot);
        return snapshot.medicalId;
      }
    }
    const param = params.get('medicalId');
    return param ? param.trim().toUpperCase() : null;
  });

  useEffect(() => {
    if (scannedMedicalId && !storage.getPatientByMedicalId(scannedMedicalId)) {
      void storage.findPatientAcrossDevices(scannedMedicalId);
    }
  }, [scannedMedicalId]);

  useEffect(() => {
    const unsub = storage.subscribe(() => {
      setCurrentUser(storage.getCurrentUser());
    });
    return () => unsub();
  }, []);

  // Handle direct Google OAuth 2.0 redirect callback (#access_token=...)
  useEffect(() => {
    let active = true;
    consumeGoogleRedirectCallback()
      .then((res) => {
        if (!active || !res) return;
        const existing = storage.findUserByEmail(res.profile.email);
        if (!existing && (res.role === 'patient' || res.role === 'doctor')) {
          setOauthOnboarding({
            role: res.role,
            email: res.profile.email,
            fullName: res.profile.fullName,
            avatarUrl: res.profile.avatarUrl
          });
          setOauthPatientForm(prev => ({ ...prev, fullName: res.profile.fullName }));
          setOauthDoctorForm(prev => ({
            ...prev,
            fullName: res.profile.fullName.startsWith('Dr.') ? res.profile.fullName : `Dr. ${res.profile.fullName}`
          }));
          return;
        }

        const result = storage.loginWithGoogle(
          res.role,
          {
            email: res.profile.email,
            fullName: res.profile.fullName,
            avatarUrl: res.profile.avatarUrl
          },
          false
        );

        if (result.isNewAccount && result.generatedId) {
          setOauthReveal({
            user: result.user,
            role: res.role,
            generatedId: result.generatedId,
            patient: result.patient
          });
        } else {
          storage.setCurrentUser(result.user);
          setCurrentUser(result.user);
        }
      })
      .catch((err) => {
        if (active) {
          setOauthError(err?.message || 'Google Sign-In failed.');
        }
      });
    return () => {
      active = false;
    };
  }, []);

  // Handle real Supabase Google OAuth redirect callbacks
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    const handleSupabaseUser = (supaUser: any) => {
      if (!supaUser?.email) return;
      const pendingRole =
        (localStorage.getItem('mediconnect_pending_oauth_role') as UserRole) || 'patient';

      try {
        const result = storage.loginWithGoogle(
          pendingRole,
          {
            email: supaUser.email,
            fullName:
              supaUser.user_metadata?.full_name ||
              supaUser.user_metadata?.name ||
              supaUser.email.split('@')[0],
            avatarUrl: supaUser.user_metadata?.avatar_url || supaUser.user_metadata?.picture
          },
          false
        );
        localStorage.removeItem('mediconnect_pending_oauth_role');

        if (result.isNewAccount && result.generatedId) {
          setOauthReveal({
            user: result.user,
            role: pendingRole,
            generatedId: result.generatedId,
            patient: result.patient
          });
        } else {
          storage.setCurrentUser(result.user);
          setCurrentUser(result.user);
        }
      } catch (err) {
        console.error('Supabase OAuth user sync error:', err);
      }
    };

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session?.user && !storage.getCurrentUser()) {
        handleSupabaseUser(session.user);
      }
    });

    return () => {
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  const handleOpenAuth = (role: UserRole = 'patient', mode: 'login' | 'register' = 'login') => {
    setAuthRole(role);
    setAuthMode(mode);
    setAuthModalOpen(true);
  };

  const handleLogout = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    storage.logout();
    setCurrentUser(null);
  };

  const handleSectionScroll = (sectionId: string) => {
    if (currentUser) {
      storage.setCurrentUser(null);
      setCurrentUser(null);
    }
    setTimeout(() => {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }, 100);
  };

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col font-sans selection:bg-cyan-500/30 selection:text-cyan-200">
      {/* Universal Top Navigation Bar */}
      <Navbar
        currentUser={currentUser}
        onOpenAuth={handleOpenAuth}
        onLogout={handleLogout}
        onNavigateHome={() => {
          storage.setCurrentUser(null);
          setCurrentUser(null);
        }}
        onSectionClick={handleSectionScroll}
      />

      {/* Main View Router */}
      <div className="flex-1 flex flex-col">
        {!currentUser && (
          <LandingPage
            onOpenAuth={handleOpenAuth}
            onExploreDemo={() => {
              const res = storage.login('arjun.patel@example.com', 'patient');
              if (res.user) setCurrentUser(res.user);
            }}
          />
        )}

        <Suspense
          fallback={
            <div className="min-h-[70vh] flex items-center justify-center text-xs text-slate-400">
              Loading clinical portal...
            </div>
          }
        >
          {currentUser && currentUser.role === 'patient' && (
            <PatientDashboard
              user={currentUser}
              onLogout={handleLogout}
            />
          )}

          {currentUser && currentUser.role === 'doctor' && (
            <DoctorDashboard
              user={currentUser}
              onLogout={handleLogout}
              initialPatientMedicalId={scannedMedicalId}
            />
          )}

          {currentUser && currentUser.role === 'hospital_admin' && (
            <HospitalAdminDashboard
              user={currentUser}
              onLogout={handleLogout}
            />
          )}
        </Suspense>
      </div>

      {/* Universal Footer */}
      {!currentUser && <Footer />}

      {/* 1-Click Fast Demo Account Switcher (Bottom Right) */}
      <DemoAccountSwitcher
        currentUser={currentUser}
        onSelectUser={(u) => {
          storage.setCurrentUser(u);
          setCurrentUser(u);
        }}
        onOpenAuth={handleOpenAuth}
      />

      {/* Auth Modal with Dark Themes & Real Google OAuth */}
      <AuthModal
        isOpen={authModalOpen}
        initialRole={authRole}
        initialMode={authMode}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={(user) => {
          storage.setCurrentUser(user);
          setCurrentUser(user);
        }}
      />

      {/* Global OAuth Error Banner */}
      {oauthError && (
        <div className="fixed top-24 right-4 z-50 max-w-sm p-4 rounded-2xl bg-rose-950/95 border border-rose-500/50 text-xs text-rose-200 shadow-2xl flex items-start justify-between gap-3">
          <div>
            <div className="font-bold text-rose-300 mb-0.5">Google Sign-In Error</div>
            <div>{oauthError}</div>
          </div>
          <button
            onClick={() => setOauthError(null)}
            className="text-rose-300 hover:text-white font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* Scanned QR Medical ID Deep-Link Banner (when opened via Lookup Link QR) */}
      {scannedMedicalId && (!currentUser || currentUser.role !== 'doctor') && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md p-4 rounded-2xl bg-slate-900/95 border border-cyan-500/50 text-xs text-slate-200 shadow-2xl flex items-center justify-between gap-3">
          <div>
            <div className="font-bold text-cyan-300">
              Patient QR Scanned: <span className="font-mono">{scannedMedicalId}</span>
            </div>
            <div className="text-[11px] text-slate-400">
              Sign in as an authorized Doctor to open clinical records for this ID.
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!currentUser && (
              <button
                type="button"
                onClick={() => handleOpenAuth('doctor', 'login')}
                className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-[11px]"
              >
                Doctor Login
              </button>
            )}
            <button
              type="button"
              onClick={() => setScannedMedicalId(null)}
              className="text-slate-400 hover:text-white font-bold px-1"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* First-Time Profile Completion Overlay for Live Google OAuth */}
      {oauthOnboarding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
          <form
            onSubmit={e => {
              e.preventDefault();
              const result = storage.loginWithGoogle(
                oauthOnboarding.role,
                {
                  email: oauthOnboarding.email,
                  fullName:
                    oauthOnboarding.role === 'patient'
                      ? oauthPatientForm.fullName
                      : oauthDoctorForm.fullName,
                  avatarUrl: oauthOnboarding.avatarUrl,
                  ...(oauthOnboarding.role === 'patient'
                    ? { patientDetails: oauthPatientForm }
                    : { doctorDetails: { ...oauthDoctorForm, hospitalId: oauthDoctorForm.primaryHospitalId } })
                },
                false
              );
              setOauthOnboarding(null);
              setOauthReveal({
                user: result.user,
                role: oauthOnboarding.role,
                generatedId: result.generatedId || '',
                patient: result.patient
              });
            }}
            className="w-full max-w-lg rounded-3xl bg-[#0a0f1d] border border-cyan-500/40 p-6 sm:p-8 shadow-2xl space-y-4 text-xs"
          >
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300 mb-1">
                Complete Profile • {oauthOnboarding.email}
              </div>
              <h3 className="text-xl font-bold text-white">
                {oauthOnboarding.role === 'patient' ? 'Enter Your Patient Details First' : 'Enter Your Doctor Details & Hospital'}
              </h3>
            </div>

            {oauthOnboarding.role === 'patient' ? (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Full Name *"
                    value={oauthPatientForm.fullName}
                    onChange={e => setOauthPatientForm({ ...oauthPatientForm, fullName: e.target.value })}
                    className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                  />
                  <input
                    type="tel"
                    required
                    placeholder="Phone Number *"
                    value={oauthPatientForm.phone}
                    onChange={e => setOauthPatientForm({ ...oauthPatientForm, phone: e.target.value })}
                    className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="date"
                    required
                    value={oauthPatientForm.dateOfBirth}
                    onChange={e => setOauthPatientForm({ ...oauthPatientForm, dateOfBirth: e.target.value })}
                    className="px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                  />
                  <select
                    value={oauthPatientForm.gender}
                    onChange={e => setOauthPatientForm({ ...oauthPatientForm, gender: e.target.value as any })}
                    className="px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                  <select
                    value={oauthPatientForm.bloodGroup}
                    onChange={e => setOauthPatientForm({ ...oauthPatientForm, bloodGroup: e.target.value as any })}
                    className="px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                  >
                    <option value="A+">A+</option><option value="A-">A-</option>
                    <option value="B+">B+</option><option value="B-">B-</option>
                    <option value="AB+">AB+</option><option value="AB-">AB-</option>
                    <option value="O+">O+</option><option value="O-">O-</option>
                  </select>
                </div>
                <input
                  type="text"
                  required
                  placeholder="City *"
                  value={oauthPatientForm.city}
                  onChange={e => setOauthPatientForm({ ...oauthPatientForm, city: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Emergency Contact Name *"
                    value={oauthPatientForm.emergencyContactName}
                    onChange={e => setOauthPatientForm({ ...oauthPatientForm, emergencyContactName: e.target.value })}
                    className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                  />
                  <input
                    type="tel"
                    required
                    placeholder="Emergency Phone *"
                    value={oauthPatientForm.emergencyContactPhone}
                    onChange={e => setOauthPatientForm({ ...oauthPatientForm, emergencyContactPhone: e.target.value })}
                    className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Doctor Full Name *"
                    value={oauthDoctorForm.fullName}
                    onChange={e => setOauthDoctorForm({ ...oauthDoctorForm, fullName: e.target.value })}
                    className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                  />
                  <input
                    type="tel"
                    required
                    placeholder="Phone *"
                    value={oauthDoctorForm.phone}
                    onChange={e => setOauthDoctorForm({ ...oauthDoctorForm, phone: e.target.value })}
                    className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Specialization *"
                    value={oauthDoctorForm.specialization}
                    onChange={e => setOauthDoctorForm({ ...oauthDoctorForm, specialization: e.target.value })}
                    className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Qualification *"
                    value={oauthDoctorForm.qualification}
                    onChange={e => setOauthDoctorForm({ ...oauthDoctorForm, qualification: e.target.value })}
                    className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
                  />
                </div>
                <SearchableHospitalSelect
                  hospitals={storage.getHospitals()}
                  value={oauthDoctorForm.primaryHospitalId}
                  onChange={id => setOauthDoctorForm({ ...oauthDoctorForm, primaryHospitalId: id })}
                  placeholder="Select Hospital You Belong To *"
                />
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold"
            >
              Save Details &amp; Generate Medical ID
            </button>
          </form>
        </div>
      )}

      {/* Global OAuth Redirect New ID Reveal Overlay (Google & Supabase OAuth callbacks) */}
      {oauthReveal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <div className="w-full max-w-lg rounded-3xl bg-[#0a0f1d] border border-indigo-500/40 p-6 sm:p-8 shadow-2xl">
            <NewIdRevealView
              user={oauthReveal.user}
              role={oauthReveal.role}
              generatedId={oauthReveal.generatedId}
              patient={oauthReveal.patient}
              isGoogleAccount={true}
              subtitle="Google account verified! Your new MediConnect identity and QR card have been minted and are ready to use."
              onContinue={() => {
                storage.setCurrentUser(oauthReveal.user);
                setCurrentUser(oauthReveal.user);
                setOauthReveal(null);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
