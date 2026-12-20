import { 
  User, 
  UserRole, 
  PatientProfile, 
  DoctorProfile, 
  HospitalProfile, 
  MedicalRecord, 
  Prescription, 
  LabReport, 
  Allergy, 
  MedicalCondition, 
  AccessPermission, 
  AuditLog,
  Vitals,
  Appointment,
  AppointmentStatus
} from '../types';
import {
  CloudPatientBundle,
  fetchPatientBundleFromCloud,
  pushPatientBundleToCloud
} from './cloudSyncService';
import type { PortablePatientSnapshot } from './qrService';

import { 
  INITIAL_USERS, 
  INITIAL_HOSPITALS, 
  INITIAL_PATIENTS, 
  INITIAL_DOCTORS, 
  INITIAL_ALLERGIES, 
  INITIAL_CONDITIONS, 
  INITIAL_PERMISSIONS, 
  INITIAL_RECORDS, 
  INITIAL_PRESCRIPTIONS, 
  INITIAL_LABS, 
  INITIAL_AUDIT_LOGS,
  INITIAL_APPOINTMENTS
} from './mockData';

const STORAGE_KEYS = {
  SCHEMA_VERSION: 'mediconnect_clean_v2',
  CURRENT_USER: 'mediconnect_current_user',
  USERS: 'mediconnect_users',
  HOSPITALS: 'mediconnect_hospitals',
  CUSTOM_HOSPITALS: 'mediconnect_custom_hospitals',
  PATIENTS: 'mediconnect_patients',
  DOCTORS: 'mediconnect_doctors',
  RECORDS: 'mediconnect_records',
  PRESCRIPTIONS: 'mediconnect_prescriptions',
  LABS: 'mediconnect_labs',
  ALLERGIES: 'mediconnect_allergies',
  CONDITIONS: 'mediconnect_conditions',
  PERMISSIONS: 'mediconnect_permissions',
  AUDIT_LOGS: 'mediconnect_audit_logs',
  APPOINTMENTS: 'mediconnect_appointments',
  MED_ADHERENCE: 'mediconnect_med_adherence',
  LOCAL_PASSWORDS: 'mediconnect_local_passwords',
  DEMO_MODE: 'mediconnect_demo_mode',
};

class StorageService {
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.initializeDefaults();
  }

  private mergeMissingById<T extends { id: string }>(key: string, seedItems: T[]) {
    const existing = this.getItem<T[]>(key, []);
    const seedById = new Map(seedItems.map(item => [item.id, item]));
    let changed = false;

    const updated = existing.map(item => {
      const seed = seedById.get(item.id) as any;
      if (seed && seed.hospitalCode && !(item as any).hospitalCode) {
        changed = true;
        return { ...item, hospitalCode: seed.hospitalCode };
      }
      return item;
    });

    const existingIds = new Set(existing.map(item => item.id));
    const missing = seedItems.filter(item => !existingIds.has(item.id));
    if (missing.length > 0 || changed) {
      this.setItem(key, [...updated, ...missing]);
    }
  }

  private migrateLegacyCustomHospitals() {
    const legacyRaw = localStorage.getItem(STORAGE_KEYS.HOSPITALS);
    if (!legacyRaw) return;
    try {
      const legacy = JSON.parse(legacyRaw) as HospitalProfile[];
      const baseIds = new Set(INITIAL_HOSPITALS.map(h => h.id));
      const custom = legacy.filter(h => h && h.id && !baseIds.has(h.id));
      if (custom.length > 0) {
        const existingCustom = this.getItem<HospitalProfile[]>(STORAGE_KEYS.CUSTOM_HOSPITALS, []);
        const existingIds = new Set(existingCustom.map(c => c.id));
        const merged = [...existingCustom, ...custom.filter(c => !existingIds.has(c.id))];
        localStorage.setItem(STORAGE_KEYS.CUSTOM_HOSPITALS, JSON.stringify(merged));
      }
    } catch {
      // Ignore malformed legacy hospital blob
    }
    localStorage.removeItem(STORAGE_KEYS.HOSPITALS);
  }

  private initializeDefaults() {
    this.migrateLegacyCustomHospitals();

    // Remove legacy pre-seeded demo data on browsers from older versions
    if (localStorage.getItem(STORAGE_KEYS.SCHEMA_VERSION) !== '1') {
      const preservedCustomHospitals = localStorage.getItem(STORAGE_KEYS.CUSTOM_HOSPITALS);
      Object.values(STORAGE_KEYS).forEach(k => localStorage.removeItem(k));
      localStorage.setItem(STORAGE_KEYS.SCHEMA_VERSION, '1');
      if (preservedCustomHospitals) {
        localStorage.setItem(STORAGE_KEYS.CUSTOM_HOSPITALS, preservedCustomHospitals);
      }
    }

    if (!localStorage.getItem(STORAGE_KEYS.USERS)) {
      this.setItem(STORAGE_KEYS.USERS, INITIAL_USERS);
      if (!localStorage.getItem(STORAGE_KEYS.CUSTOM_HOSPITALS)) {
        this.setItem(STORAGE_KEYS.CUSTOM_HOSPITALS, []);
      }
      this.setItem(STORAGE_KEYS.PATIENTS, INITIAL_PATIENTS);
      this.setItem(STORAGE_KEYS.DOCTORS, INITIAL_DOCTORS);
      this.setItem(STORAGE_KEYS.RECORDS, INITIAL_RECORDS);
      this.setItem(STORAGE_KEYS.PRESCRIPTIONS, INITIAL_PRESCRIPTIONS);
      this.setItem(STORAGE_KEYS.LABS, INITIAL_LABS);
      this.setItem(STORAGE_KEYS.ALLERGIES, INITIAL_ALLERGIES);
      this.setItem(STORAGE_KEYS.CONDITIONS, INITIAL_CONDITIONS);
      this.setItem(STORAGE_KEYS.PERMISSIONS, INITIAL_PERMISSIONS);
      this.setItem(STORAGE_KEYS.AUDIT_LOGS, INITIAL_AUDIT_LOGS);
      this.setItem(STORAGE_KEYS.APPOINTMENTS, INITIAL_APPOINTMENTS);
    }
  }

  public subscribe(callback: () => void): () => void {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  private notify() {
    this.listeners.forEach(cb => cb());
  }

  private getItem<T>(key: string, defaultValue: T): T {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : defaultValue;
    } catch {
      return defaultValue;
    }
  }

  private setItem<T>(key: string, value: T): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      this.notify();
    } catch (e) {
      console.error('Storage write error:', e);
    }
  }

  // Generate Unique Patient Medical ID: MC-YYYY-XXXXX
  public generateUniqueMedicalId(): string {
    const year = new Date().getFullYear();
    const patients = this.getPatients();
    let uniqueId = '';
    let exists = true;
    while (exists) {
      const randomNum = Math.floor(10000 + Math.random() * 90000);
      uniqueId = `MC-${year}-${randomNum}`;
      exists = patients.some(p => p.medicalId.toUpperCase() === uniqueId.toUpperCase());
    }
    return uniqueId;
  }

  // --- Auth & Session ---
  public getCurrentUser(): User | null {
    return this.getItem<User | null>(STORAGE_KEYS.CURRENT_USER, null);
  }

  public setCurrentUser(user: User | null): void {
    this.setItem(STORAGE_KEYS.CURRENT_USER, user);
  }

  public getUsers(): User[] {
    return this.getItem<User[]>(STORAGE_KEYS.USERS, INITIAL_USERS);
  }

  public findUserByEmail(email: string): User | undefined {
    const clean = email.trim().toLowerCase();
    return this.getUsers().find(u => u.email.toLowerCase() === clean);
  }

  public login(emailOrId: string, role?: UserRole): { success: boolean; user?: User; message?: string } {
    const users = this.getUsers();
    const query = emailOrId.trim().toLowerCase();

    // Check direct email or username match
    let user = users.find(
      u => u.email.toLowerCase() === query || (u.username && u.username.toLowerCase() === query)
    );

    // If not found by email/username, check if it matches a Patient Medical ID or Doctor License #
    if (!user) {
      const patient = this.getPatients().find(p => p.medicalId.toLowerCase() === query);
      if (patient) {
        user = users.find(u => u.id === patient.userId);
      }
    }

    if (!user) {
      const doctor = this.getDoctors().find(d => d.medicalLicenseNumber.toLowerCase() === query);
      if (doctor) {
        user = users.find(u => u.id === doctor.userId);
      }
    }

    if (!user) {
      return { success: false, message: 'No account found with that username, email, or Medical ID.' };
    }

    if (role && user.role !== role) {
      return { 
        success: false, 
        message: `Account found, but registered as a ${user.role.replace('_', ' ')}. Please select the correct tab.` 
      };
    }

    // For doctors, check verification status
    if (user.role === 'doctor') {
      const doctor = this.getDoctors().find(d => d.userId === user?.id);
      if (doctor && !doctor.isVerified) {
        return {
          success: false,
          message: 'Your doctor account is currently pending verification by your hospital administrator.'
        };
      }
    }

    this.setCurrentUser(user);
    return { success: true, user };
  }

  private upsertAccountLocally(payload: {
    user: User;
    patient?: PatientProfile;
    doctor?: DoctorProfile;
    hospital?: HospitalProfile;
  }) {
    const users = this.getUsers().filter(
      u => u.id !== payload.user.id && u.email.toLowerCase() !== payload.user.email.toLowerCase()
    );
    this.setItem(STORAGE_KEYS.USERS, [payload.user, ...users]);

    if (payload.patient) {
      const patients = this.getPatients().filter(
        p =>
          p.id !== payload.patient!.id &&
          p.medicalId.toUpperCase() !== payload.patient!.medicalId.toUpperCase()
      );
      this.setItem(STORAGE_KEYS.PATIENTS, [payload.patient, ...patients]);
    }
    if (payload.doctor) {
      const doctors = this.getDoctors().filter(
        d => d.id !== payload.doctor!.id && d.userId !== payload.doctor!.userId
      );
      this.setItem(STORAGE_KEYS.DOCTORS, [payload.doctor, ...doctors]);
    }
    if (payload.hospital) {
      const custom = this.getItem<HospitalProfile[]>(STORAGE_KEYS.CUSTOM_HOSPITALS, []).filter(
        h => h.id !== payload.hospital!.id
      );
      this.setItem(STORAGE_KEYS.CUSTOM_HOSPITALS, [payload.hospital, ...custom]);
    }
  }

  public async registerAccountWithCloud(data: {
    role: UserRole;
    username: string;
    email: string;
    password: string;
    fullName?: string;
    phone?: string;
    dateOfBirth?: string;
    gender?: 'Male' | 'Female' | 'Other';
    bloodGroup?: PatientProfile['bloodGroup'];
    city?: string;
    address?: string;
    emergencyContactName?: string;
    emergencyContactPhone?: string;
    emergencyContactRelation?: string;
    isOrganDonor?: boolean;
    medicalLicenseNumber?: string;
    specialization?: string;
    primaryHospitalId?: string;
    primaryHospitalName?: string;
    qualification?: string;
    yearsOfExperience?: number;
    department?: string;
    hospitalName?: string;
    registrationNumber?: string;
    state?: string;
  }): Promise<{
    user: User;
    patient?: PatientProfile;
    doctor?: DoctorProfile;
    hospital?: HospitalProfile;
    generatedId?: string;
    savedToDatabase: boolean;
  }> {
    const hospital = data.primaryHospitalId
      ? this.getHospitals().find(h => h.id === data.primaryHospitalId)
      : undefined;

    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'register',
          ...data,
          primaryHospitalName: hospital?.name || data.primaryHospitalName
        })
      });
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const json = await res.json();
        if (!res.ok) {
          if (res.status !== 503) {
            throw new Error(json?.error || 'Registration failed.');
          }
        } else if (json?.ok && json?.user) {
          this.upsertAccountLocally({
            user: json.user,
            patient: json.patient,
            doctor: json.doctor,
            hospital: json.hospital
          });
          if (json.patient?.id) {
            void this.findPatientAcrossDevices(json.patient.medicalId);
          }
          return {
            user: json.user,
            patient: json.patient,
            doctor: json.doctor,
            hospital: json.hospital,
            generatedId: json.generatedId,
            savedToDatabase: true
          };
        }
      }
    } catch (err: any) {
      if (err?.message && !String(err.message).includes('Failed to fetch')) {
        throw err;
      }
    }

    // Local fallback when running standalone Vite dev without Vercel /api/auth
    const usernameClean = data.username.trim();
    const emailClean = data.email.trim().toLowerCase();
    const existing = this.getUsers().find(
      u => u.email.toLowerCase() === emailClean || u.username?.toLowerCase() === usernameClean.toLowerCase()
    );
    if (existing) {
      throw new Error('An account with this username or email already exists.');
    }

    const pwMap = this.getItem<Record<string, string>>(STORAGE_KEYS.LOCAL_PASSWORDS, {});

    if (data.role === 'patient') {
      const reg = this.registerPatient(
        {
          fullName: (data.fullName || usernameClean).trim(),
          username: usernameClean,
          email: emailClean,
          phone: data.phone || 'Not listed',
          dateOfBirth: data.dateOfBirth || '1995-01-01',
          gender: data.gender || 'Other',
          bloodGroup: data.bloodGroup || 'O+',
          city: data.city || 'India',
          emergencyContactName: data.emergencyContactName || usernameClean,
          emergencyContactPhone: data.emergencyContactPhone || data.phone || 'Not listed',
          emergencyContactRelation: data.emergencyContactRelation || 'Family',
          isOrganDonor: data.isOrganDonor
        },
        false
      );
      pwMap[emailClean] = data.password;
      this.setItem(STORAGE_KEYS.LOCAL_PASSWORDS, pwMap);
      return {
        user: reg.user,
        patient: reg.patient,
        generatedId: reg.patient.medicalId,
        savedToDatabase: false
      };
    }

    if (data.role === 'doctor') {
      const reg = this.registerDoctor({
        fullName: (data.fullName || usernameClean).trim(),
        username: usernameClean,
        email: emailClean,
        phone: data.phone || 'Not listed',
        medicalLicenseNumber:
          data.medicalLicenseNumber ||
          `MCI-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`,
        specialization: data.specialization || 'General Medicine',
        primaryHospitalId: data.primaryHospitalId || 'hosp-1',
        qualification: data.qualification || 'MBBS, MD',
        yearsOfExperience: data.yearsOfExperience ?? 5,
        department: data.department || data.specialization || 'General Medicine'
      });
      pwMap[emailClean] = data.password;
      this.setItem(STORAGE_KEYS.LOCAL_PASSWORDS, pwMap);
      return {
        user: reg.user,
        doctor: reg.doctor,
        generatedId: reg.doctor.medicalLicenseNumber,
        savedToDatabase: false
      };
    }

    const userId = `u-adm-${Date.now()}`;
    const newUser: User = {
      id: userId,
      username: usernameClean,
      email: emailClean,
      fullName: (data.fullName || usernameClean).trim(),
      phone: data.phone,
      role: 'hospital_admin',
      createdAt: new Date().toISOString()
    };
    const hospRes = this.addHospital({
      name: data.hospitalName || `${usernameClean} Medical Center`,
      registrationNumber: data.registrationNumber,
      city: data.city || 'New Delhi',
      state: data.state || 'Delhi',
      address: data.address || 'Medical Corridor',
      phone: data.phone,
      contactEmail: emailClean
    });
    const adminHosp: HospitalProfile = { ...hospRes.hospital, adminId: userId };
    this.upsertAccountLocally({ user: newUser, hospital: adminHosp });
    pwMap[emailClean] = data.password;
    this.setItem(STORAGE_KEYS.LOCAL_PASSWORDS, pwMap);
    return {
      user: newUser,
      hospital: adminHosp,
      generatedId: adminHosp.registrationNumber,
      savedToDatabase: false
    };
  }

  public async loginAccountWithCloud(
    identifier: string,
    password: string,
    role?: UserRole
  ): Promise<{ success: boolean; user?: User; message?: string }> {
    const cleanId = identifier.trim();
    if (!cleanId || !password) {
      return { success: false, message: 'Username/Email and password are required.' };
    }

    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'login',
          identifier: cleanId,
          password,
          role
        })
      });
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const json = await res.json();
        if (res.ok && json?.ok && json?.user) {
          this.upsertAccountLocally({
            user: json.user,
            patient: json.patient,
            doctor: json.doctor,
            hospital: json.hospital
          });
          if (json.patient?.medicalId) {
            await this.findPatientAcrossDevices(json.patient.medicalId);
          }
          if (json.role === 'patient' || json.user.role === 'patient') {
            void this.syncDoctorsFromCloud();
          }
          this.setCurrentUser(json.user);
          return { success: true, user: json.user };
        }
        if (res.status !== 503 && res.status !== 404) {
          return { success: false, message: json?.error || 'Invalid credentials.' };
        }
      }
    } catch {
      // Fallback to local verification when running Vite dev without /api/auth
    }

    const localRes = await this.loginAcrossDevices(cleanId, role);
    if (!localRes.success || !localRes.user) {
      return localRes;
    }
    const pwMap = this.getItem<Record<string, string>>(STORAGE_KEYS.LOCAL_PASSWORDS, {});
    const savedPw = pwMap[localRes.user.email.toLowerCase()];
    if (savedPw && savedPw !== password) {
      this.setCurrentUser(null);
      return { success: false, message: 'Incorrect password. Please try again.' };
    }
    return localRes;
  }

  public async syncDoctorsFromCloud(): Promise<void> {
    try {
      const res = await fetch('/api/auth?action=doctors');
      if (!res.ok) return;
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) return;
      const json = await res.json();
      if (Array.isArray(json?.doctors) && json.doctors.length > 0) {
        const current = this.getDoctors();
        const map = new Map<string, DoctorProfile>();
        for (const d of current) map.set(d.id, d);
        for (const d of json.doctors as DoctorProfile[]) {
          if (d?.id) map.set(d.id, d);
        }
        this.setItem(STORAGE_KEYS.DOCTORS, Array.from(map.values()));
      }
    } catch {
      // Ignore offline sync errors
    }
  }

  public async loginAcrossDevices(
    emailOrId: string,
    role?: UserRole
  ): Promise<{ success: boolean; user?: User; message?: string }> {
    const localRes = this.login(emailOrId, role);
    if (localRes.success) return localRes;

    const cleanId = emailOrId.trim().toUpperCase();
    if ((!role || role === 'patient') && cleanId.startsWith('MC-')) {
      const { patient } = await this.findPatientAcrossDevices(cleanId);
      if (patient) {
        return this.login(cleanId, role);
      }
    }

    return localRes;
  }

  public registerPatient(data: {
    fullName: string;
    username?: string;
    email: string;
    phone: string;
    dateOfBirth: string;
    gender: 'Male' | 'Female' | 'Other';
    bloodGroup: 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';
    city?: string;
    emergencyContactName: string;
    emergencyContactPhone: string;
    emergencyContactRelation: string;
    isOrganDonor?: boolean;
  }, autoLogin = true): { success: boolean; patient: PatientProfile; user: User } {
    const users = this.getUsers();
    if (users.some(u => u.email.toLowerCase() === data.email.toLowerCase())) {
      throw new Error('Email is already registered. Please sign in instead.');
    }

    const userId = `u-pat-${Date.now()}`;
    const patientId = `pat-${Date.now()}`;
    const medicalId = this.generateUniqueMedicalId();

    const newUser: User = {
      id: userId,
      username: data.username || data.fullName,
      email: data.email,
      fullName: data.fullName,
      phone: data.phone,
      role: 'patient',
      createdAt: new Date().toISOString()
    };

    const newPatient: PatientProfile = {
      id: patientId,
      userId: userId,
      medicalId: medicalId,
      fullName: data.fullName,
      email: data.email,
      phone: data.phone,
      dateOfBirth: data.dateOfBirth,
      gender: data.gender,
      bloodGroup: data.bloodGroup,
      city: data.city || 'New Delhi',
      emergencyContactName: data.emergencyContactName,
      emergencyContactPhone: data.emergencyContactPhone,
      emergencyContactRelation: data.emergencyContactRelation,
      isOrganDonor: Boolean(data.isOrganDonor),
      createdAt: new Date().toISOString()
    };

    this.setItem(STORAGE_KEYS.USERS, [newUser, ...users]);
    this.setItem(STORAGE_KEYS.PATIENTS, [newPatient, ...this.getPatients()]);
    if (autoLogin) {
      this.setCurrentUser(newUser);
    }
    this.syncPatientToCloudById(newPatient.id);

    return { success: true, patient: newPatient, user: newUser };
  }

  public registerDoctor(data: {
    fullName: string;
    username?: string;
    email: string;
    phone: string;
    medicalLicenseNumber: string;
    specialization: string;
    primaryHospitalId: string;
    qualification: string;
    yearsOfExperience: number;
    department: string;
  }): { success: boolean; doctor: DoctorProfile; user: User } {
    const users = this.getUsers();
    if (users.some(u => u.email.toLowerCase() === data.email.toLowerCase())) {
      throw new Error('Email is already registered.');
    }

    const hospitals = this.getHospitals();
    const hospital = hospitals.find(h => h.id === data.primaryHospitalId) || hospitals[0];

    const userId = `u-doc-${Date.now()}`;
    const docId = `doc-${Date.now()}`;

    const newUser: User = {
      id: userId,
      username: data.username || data.fullName,
      email: data.email,
      fullName: data.fullName,
      phone: data.phone,
      role: 'doctor',
      createdAt: new Date().toISOString()
    };

    const newDoctor: DoctorProfile = {
      id: docId,
      userId: userId,
      fullName: data.fullName.startsWith('Dr.') ? data.fullName : `Dr. ${data.fullName}`,
      email: data.email,
      phone: data.phone,
      medicalLicenseNumber: data.medicalLicenseNumber,
      specialization: data.specialization,
      primaryHospitalId: hospital.id,
      primaryHospitalName: hospital.name,
      qualification: data.qualification,
      yearsOfExperience: data.yearsOfExperience,
      isVerified: true,
      department: data.department,
      createdAt: new Date().toISOString()
    };

    this.setItem(STORAGE_KEYS.USERS, [newUser, ...users]);
    this.setItem(STORAGE_KEYS.DOCTORS, [newDoctor, ...this.getDoctors()]);

    return { success: true, doctor: newDoctor, user: newUser };
  }

  public loginWithGoogle(
    role: UserRole = 'patient',
    googleProfile: {
      email: string;
      fullName: string;
      avatarUrl?: string;
      hospitalId?: string;
      patientDetails?: {
        phone?: string;
        dateOfBirth?: string;
        gender?: PatientProfile['gender'];
        bloodGroup?: PatientProfile['bloodGroup'];
        city?: string;
        address?: string;
        emergencyContactName?: string;
        emergencyContactPhone?: string;
        emergencyContactRelation?: string;
        isOrganDonor?: boolean;
      };
      doctorDetails?: {
        phone?: string;
        medicalLicenseNumber?: string;
        specialization?: string;
        qualification?: string;
        yearsOfExperience?: number;
        department?: string;
        hospitalId?: string;
      };
    },
    autoLogin = true
  ): {
    user: User;
    patient?: PatientProfile;
    doctor?: DoctorProfile;
    hospital?: HospitalProfile;
    isNewAccount: boolean;
    generatedId?: string;
  } {
    if (!googleProfile?.email) {
      throw new Error('Verified Google email is required.');
    }

    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const googleEmail = googleProfile.email.trim().toLowerCase();
    const googleName = (googleProfile.fullName || googleEmail.split('@')[0]).trim();

    const users = this.getUsers();
    const existingUser = users.find(u => u.email.toLowerCase() === googleEmail);

    if (existingUser) {
      if (existingUser.role !== role) {
        throw new Error(
          `This Google account (${googleEmail}) is already registered as a ${existingUser.role.replace('_', ' ')}. Please select the matching tab.`
        );
      }

      const existingPatient = existingUser.role === 'patient' ? this.getPatientByUserId(existingUser.id) : undefined;
      const existingDoctor = existingUser.role === 'doctor' ? this.getDoctorByUserId(existingUser.id) : undefined;
      const existingHospital = existingUser.role === 'hospital_admin' ? this.getHospitalByAdminId(existingUser.id) : undefined;

      if (autoLogin) {
        this.setCurrentUser(existingUser);
      }

      return {
        user: existingUser,
        patient: existingPatient,
        doctor: existingDoctor,
        hospital: existingHospital,
        isNewAccount: false,
        generatedId:
          existingPatient?.medicalId ||
          existingDoctor?.medicalLicenseNumber ||
          existingHospital?.registrationNumber
      };
    }

    const userId = `u-g-${Date.now()}`;
    const newUser: User = {
      id: userId,
      email: googleEmail,
      fullName: googleName,
      role: role,
      avatarUrl: googleProfile.avatarUrl,
      createdAt: new Date().toISOString()
    };

    this.setItem(STORAGE_KEYS.USERS, [newUser, ...users]);

    let createdPatient: PatientProfile | undefined;
    let createdDoctor: DoctorProfile | undefined;
    let createdHospital: HospitalProfile | undefined;
    let generatedId: string | undefined;

    if (role === 'patient') {
      const pd = googleProfile.patientDetails;
      const medicalId = this.generateUniqueMedicalId();
      generatedId = medicalId;
      createdPatient = {
        id: `pat-g-${Date.now()}`,
        userId: userId,
        medicalId: medicalId,
        fullName: googleName,
        email: googleEmail,
        phone: pd?.phone?.trim() || '+91 98000 11222',
        dateOfBirth: pd?.dateOfBirth || '1995-05-15',
        gender: pd?.gender || 'Male',
        bloodGroup: pd?.bloodGroup || 'O+',
        city: pd?.city?.trim() || 'New Delhi',
        address: pd?.address?.trim() || '',
        emergencyContactName: pd?.emergencyContactName?.trim() || 'Emergency Contact',
        emergencyContactPhone: pd?.emergencyContactPhone?.trim() || '+91 98000 33444',
        emergencyContactRelation: pd?.emergencyContactRelation?.trim() || 'Family',
        isOrganDonor: pd?.isOrganDonor !== undefined ? pd.isOrganDonor : true,
        createdAt: new Date().toISOString()
      };
      this.setItem(STORAGE_KEYS.PATIENTS, [createdPatient, ...this.getPatients()]);
    } else if (role === 'doctor') {
      const dd = googleProfile.doctorDetails;
      const targetHospId = dd?.hospitalId || googleProfile.hospitalId;
      const hospitals = this.getHospitals();
      const hospital = (targetHospId && hospitals.find(h => h.id === targetHospId)) || hospitals[0];
      const licenseNo = dd?.medicalLicenseNumber?.trim() || `MCI-G-${new Date().getFullYear()}-${randomSuffix}`;
      generatedId = licenseNo;
      createdDoctor = {
        id: `doc-g-${Date.now()}`,
        userId: userId,
        fullName: googleName.startsWith('Dr.') ? googleName : `Dr. ${googleName}`,
        email: googleEmail,
        phone: dd?.phone?.trim() || '+91 98111 00000',
        medicalLicenseNumber: licenseNo,
        specialization: dd?.specialization?.trim() || 'General Medicine',
        primaryHospitalId: hospital.id,
        primaryHospitalName: hospital.name,
        qualification: dd?.qualification?.trim() || 'MBBS, MD',
        yearsOfExperience: dd?.yearsOfExperience ?? 5,
        isVerified: true,
        department: dd?.department?.trim() || dd?.specialization?.trim() || 'General Medicine',
        createdAt: new Date().toISOString()
      };
      this.setItem(STORAGE_KEYS.DOCTORS, [createdDoctor, ...this.getDoctors()]);
    } else if (role === 'hospital_admin') {
      const regNo = `NABH-G-${new Date().getFullYear()}-${randomSuffix}`;
      generatedId = regNo;
      createdHospital = {
        id: `hosp-g-${Date.now()}`,
        hospitalCode: `MC-HOSP-${1001 + this.getHospitals().length}`,
        adminId: userId,
        name: `${googleName} Medical Center`,
        registrationNumber: regNo,
        hospitalType: 'Multi-Specialty',
        contactEmail: googleEmail,
        phone: '+91 11 4000 8000',
        address: 'Medical Corridor, Sector 18',
        city: 'New Delhi',
        state: 'Delhi',
        isVerified: true,
        createdAt: new Date().toISOString()
      };
      const customHosp = this.getItem<HospitalProfile[]>(STORAGE_KEYS.CUSTOM_HOSPITALS, []);
      this.setItem(STORAGE_KEYS.CUSTOM_HOSPITALS, [createdHospital, ...customHosp]);
    }

    if (autoLogin) {
      this.setCurrentUser(newUser);
    }
    if (createdPatient) {
      this.syncPatientToCloudById(createdPatient.id);
    }

    return {
      user: newUser,
      patient: createdPatient,
      doctor: createdDoctor,
      hospital: createdHospital,
      isNewAccount: true,
      generatedId
    };
  }

  public logout(): void {
    if (this.isDemoMode()) {
      this.exitDemoSandbox();
      return;
    }
    this.setCurrentUser(null);
  }

  public isDemoMode(): boolean {
    return localStorage.getItem(STORAGE_KEYS.DEMO_MODE) === 'true';
  }

  public startDemoSandbox(targetRole: UserRole = 'patient'): User {
    const now = new Date().toISOString();
    const today = now.split('T')[0];
    const h1 = INITIAL_HOSPITALS[0];
    const h2 = INITIAL_HOSPITALS[1] || INITIAL_HOSPITALS[0];

    const demoUsers: User[] = [
      {
        id: 'demo-u-pat',
        username: 'demo_patient',
        email: 'demo.patient@mediconnect.local',
        fullName: 'Aarav Mehta',
        phone: '+91 98765 43210',
        role: 'patient',
        createdAt: now
      },
      {
        id: 'demo-u-doc-1',
        username: 'dr_verma_demo',
        email: 'dr.verma@demo-metroheart.org',
        fullName: 'Dr. Rajesh Verma',
        phone: '+91 98111 22334',
        role: 'doctor',
        createdAt: now
      },
      {
        id: 'demo-u-doc-2',
        username: 'dr_rao_demo',
        email: 'dr.rao@demo-apexhospital.org',
        fullName: 'Dr. Sunita Rao',
        phone: '+91 98222 33445',
        role: 'doctor',
        createdAt: now
      },
      {
        id: 'demo-u-admin',
        username: 'metro_admin_demo',
        email: 'admin@demo-metroheart.org',
        fullName: 'Metro Heart Operations',
        phone: h1?.phone || '+91 11 4000 1000',
        role: 'hospital_admin',
        createdAt: now
      }
    ];

    const demoPatient: PatientProfile = {
      id: 'demo-pat-1',
      userId: 'demo-u-pat',
      medicalId: 'MC-2026-88412',
      fullName: 'Aarav Mehta',
      email: 'demo.patient@mediconnect.local',
      phone: '+91 98765 43210',
      dateOfBirth: '1988-06-14',
      gender: 'Male',
      bloodGroup: 'B+',
      city: 'New Delhi',
      address: 'C-24, Defence Colony, New Delhi',
      emergencyContactName: 'Meera Mehta',
      emergencyContactPhone: '+91 98765 43219',
      emergencyContactRelation: 'Spouse',
      isOrganDonor: true,
      createdAt: now
    };

    const demoDoctors: DoctorProfile[] = [
      {
        id: 'demo-doc-1',
        userId: 'demo-u-doc-1',
        fullName: 'Dr. Rajesh Verma',
        email: 'dr.verma@demo-metroheart.org',
        phone: '+91 98111 22334',
        medicalLicenseNumber: 'MCI-CARDIO-49210',
        specialization: 'Interventional Cardiology',
        primaryHospitalId: h1.id,
        primaryHospitalName: h1.name,
        qualification: 'MD, DM (Cardiology)',
        yearsOfExperience: 14,
        isVerified: true,
        department: 'Cardiology',
        createdAt: now
      },
      {
        id: 'demo-doc-2',
        userId: 'demo-u-doc-2',
        fullName: 'Dr. Sunita Rao',
        email: 'dr.rao@demo-apexhospital.org',
        phone: '+91 98222 33445',
        medicalLicenseNumber: 'MCI-ENDO-38105',
        specialization: 'Endocrinology',
        primaryHospitalId: h2.id,
        primaryHospitalName: h2.name,
        qualification: 'MD, DM (Endocrinology)',
        yearsOfExperience: 11,
        isVerified: true,
        department: 'Endocrinology',
        createdAt: now
      }
    ];

    const demoRecords: MedicalRecord[] = [
      {
        id: 'demo-rec-1',
        patientId: 'demo-pat-1',
        doctorId: 'demo-doc-1',
        doctorName: 'Dr. Rajesh Verma',
        hospitalId: h1.id,
        hospitalName: h1.name,
        visitDate: '2026-10-12',
        department: 'Cardiology',
        visitType: 'OPD',
        chiefComplaint: 'Routine blood pressure & lipid follow-up',
        diagnosis: 'Essential Hypertension (Controlled)',
        symptoms: 'Mild evening fatigue',
        clinicalNotes: 'BP well controlled on Amlodipine 5mg daily. Maintain low-sodium diet and 30-min brisk walk.',
        treatmentPlan: 'Continue Amlodipine 5mg OD + Atorvastatin 10mg HS. Repeat lipid panel in 90 days.',
        vitals: { systolicBp: 124, diastolicBp: 80, heartRate: 72, temperatureC: 36.7, spo2Percent: 99 },
        createdAt: now
      },
      {
        id: 'demo-rec-2',
        patientId: 'demo-pat-1',
        doctorId: 'demo-doc-2',
        doctorName: 'Dr. Sunita Rao',
        hospitalId: h2.id,
        hospitalName: h2.name,
        visitDate: '2026-11-18',
        department: 'Endocrinology',
        visitType: 'Follow-up',
        chiefComplaint: 'Quarterly HbA1c review',
        diagnosis: 'Type 2 Diabetes Mellitus',
        clinicalNotes: 'HbA1c improved from 7.4% to 6.6%. Good fasting glycemic control.',
        treatmentPlan: 'Continue Metformin SR 500mg twice daily after meals.',
        vitals: { systolicBp: 122, diastolicBp: 78, heartRate: 70, temperatureC: 36.6, spo2Percent: 99 },
        createdAt: now
      }
    ];

    const demoPrescriptions: Prescription[] = [
      {
        id: 'demo-rx-1',
        recordId: 'demo-rec-1',
        patientId: 'demo-pat-1',
        doctorId: 'demo-doc-1',
        doctorName: 'Dr. Rajesh Verma',
        hospitalId: h1.id,
        hospitalName: h1.name,
        medicationName: 'Amlodipine',
        dosage: '5mg',
        frequency: 'Once daily (Morning)',
        durationDays: 90,
        instructions: 'Take after breakfast with water',
        isActive: true,
        prescribedDate: '2026-10-12'
      },
      {
        id: 'demo-rx-2',
        recordId: 'demo-rec-2',
        patientId: 'demo-pat-1',
        doctorId: 'demo-doc-2',
        doctorName: 'Dr. Sunita Rao',
        hospitalId: h2.id,
        hospitalName: h2.name,
        medicationName: 'Metformin SR',
        dosage: '500mg',
        frequency: 'Twice daily (Morning & Night)',
        durationDays: 90,
        instructions: 'Take immediately after meals',
        isActive: true,
        prescribedDate: '2026-11-18'
      }
    ];

    const demoLabs: LabReport[] = [
      {
        id: 'demo-lab-1',
        patientId: 'demo-pat-1',
        hospitalId: h1.id,
        hospitalName: h1.name,
        testName: 'Comprehensive Lipid Panel',
        category: 'Blood Test',
        testDate: '2026-10-10',
        resultSummary: 'Total Cholesterol: 178 mg/dL, LDL: 98 mg/dL, HDL: 49 mg/dL',
        isAbnormal: false,
        normalRange: 'LDL < 100 mg/dL',
        uploadedBy: 'demo-doc-1',
        uploadedByName: 'Dr. Rajesh Verma',
        uploadedByRole: 'doctor'
      },
      {
        id: 'demo-lab-2',
        patientId: 'demo-pat-1',
        hospitalId: h2.id,
        hospitalName: h2.name,
        testName: 'Glycated Hemoglobin (HbA1c)',
        category: 'Blood Test',
        testDate: '2026-11-16',
        resultSummary: 'HbA1c: 6.6% (improved glycemic control)',
        isAbnormal: false,
        normalRange: '< 6.5% target',
        uploadedBy: 'demo-doc-2',
        uploadedByName: 'Dr. Sunita Rao',
        uploadedByRole: 'doctor'
      }
    ];

    const demoAllergies: Allergy[] = [
      {
        id: 'demo-alg-1',
        patientId: 'demo-pat-1',
        allergen: 'Penicillin Antibiotics',
        allergyType: 'Drug',
        severity: 'High',
        reactionDescription: 'Acute urticaria & bronchospasm — strictly avoid Amoxicillin/Ampicillin',
        diagnosedDate: '2022-05-10'
      }
    ];

    const demoConditions: MedicalCondition[] = [
      {
        id: 'demo-cond-1',
        patientId: 'demo-pat-1',
        conditionName: 'Essential Hypertension',
        diagnosedDate: '2024-03-10',
        status: 'Managed',
        severity: 'Chronic',
        notes: 'Controlled on low-dose monotherapy'
      }
    ];

    const demoPermissions: AccessPermission[] = [
      {
        id: 'demo-perm-1',
        patientId: 'demo-pat-1',
        patientMedicalId: 'MC-2026-88412',
        patientName: 'Aarav Mehta',
        doctorId: 'demo-doc-1',
        doctorName: 'Dr. Rajesh Verma',
        hospitalId: h1.id,
        hospitalName: h1.name,
        permissionStatus: 'approved',
        accessType: 'permanent',
        grantedAt: now,
        requestReason: 'Primary Cardiology follow-up'
      },
      {
        id: 'demo-perm-2',
        patientId: 'demo-pat-1',
        patientMedicalId: 'MC-2026-88412',
        patientName: 'Aarav Mehta',
        doctorId: 'demo-doc-2',
        doctorName: 'Dr. Sunita Rao',
        hospitalId: h2.id,
        hospitalName: h2.name,
        permissionStatus: 'pending',
        accessType: 'standard',
        grantedAt: now,
        requestReason: 'Endocrinology cross-hospital consultation request (Demo)'
      }
    ];

    const demoAppointments: Appointment[] = [
      {
        id: 'demo-apt-1',
        patientId: 'demo-pat-1',
        patientMedicalId: 'MC-2026-88412',
        patientName: 'Aarav Mehta',
        doctorId: 'demo-doc-1',
        doctorName: 'Dr. Rajesh Verma',
        doctorSpecialization: 'Interventional Cardiology',
        hospitalId: h1.id,
        hospitalName: h1.name,
        hospitalCode: h1.hospitalCode,
        department: 'Cardiology',
        appointmentDate: today,
        timeSlot: '11:00 AM',
        visitType: 'Follow-up',
        reason: 'Quarterly BP & ECG review',
        status: 'scheduled',
        createdAt: now
      }
    ];

    const demoAudits: AuditLog[] = [
      {
        id: 'demo-aud-1',
        patientId: 'demo-pat-1',
        patientName: 'Aarav Mehta',
        patientMedicalId: 'MC-2026-88412',
        accessorUserId: 'demo-u-doc-1',
        accessorName: 'Dr. Rajesh Verma',
        accessorRole: 'doctor',
        doctorName: 'Dr. Rajesh Verma',
        hospitalName: h1.name,
        action: 'VIEW_FULL_HISTORY',
        accessType: 'AUTHORIZED_DOCTOR',
        timestamp: now,
        justification: 'Demo consultation review'
      }
    ];

    localStorage.setItem(STORAGE_KEYS.DEMO_MODE, 'true');
    this.setItem(STORAGE_KEYS.USERS, demoUsers);
    this.setItem(STORAGE_KEYS.PATIENTS, [demoPatient]);
    this.setItem(STORAGE_KEYS.DOCTORS, demoDoctors);
    this.setItem(STORAGE_KEYS.RECORDS, demoRecords);
    this.setItem(STORAGE_KEYS.PRESCRIPTIONS, demoPrescriptions);
    this.setItem(STORAGE_KEYS.LABS, demoLabs);
    this.setItem(STORAGE_KEYS.ALLERGIES, demoAllergies);
    this.setItem(STORAGE_KEYS.CONDITIONS, demoConditions);
    this.setItem(STORAGE_KEYS.PERMISSIONS, demoPermissions);
    this.setItem(STORAGE_KEYS.APPOINTMENTS, demoAppointments);
    this.setItem(STORAGE_KEYS.AUDIT_LOGS, demoAudits);

    const activeUser =
      demoUsers.find(u => u.role === targetRole) || demoUsers[0];
    this.setCurrentUser(activeUser);
    return activeUser;
  }

  public switchDemoSandboxRole(
    roleKey: 'patient' | 'doctor_1' | 'doctor_2' | 'hospital_admin'
  ): User | null {
    if (!this.isDemoMode()) return null;
    const idMap = {
      patient: 'demo-u-pat',
      doctor_1: 'demo-u-doc-1',
      doctor_2: 'demo-u-doc-2',
      hospital_admin: 'demo-u-admin'
    };
    const target = this.getUsers().find(u => u.id === idMap[roleKey]);
    if (target) {
      this.setCurrentUser(target);
      return target;
    }
    return null;
  }

  public exitDemoSandbox(): void {
    localStorage.removeItem(STORAGE_KEYS.DEMO_MODE);
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(INITIAL_USERS));
    localStorage.setItem(STORAGE_KEYS.PATIENTS, JSON.stringify(INITIAL_PATIENTS));
    localStorage.setItem(STORAGE_KEYS.DOCTORS, JSON.stringify(INITIAL_DOCTORS));
    localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(INITIAL_RECORDS));
    localStorage.setItem(STORAGE_KEYS.PRESCRIPTIONS, JSON.stringify(INITIAL_PRESCRIPTIONS));
    localStorage.setItem(STORAGE_KEYS.LABS, JSON.stringify(INITIAL_LABS));
    localStorage.setItem(STORAGE_KEYS.ALLERGIES, JSON.stringify(INITIAL_ALLERGIES));
    localStorage.setItem(STORAGE_KEYS.CONDITIONS, JSON.stringify(INITIAL_CONDITIONS));
    localStorage.setItem(STORAGE_KEYS.PERMISSIONS, JSON.stringify(INITIAL_PERMISSIONS));
    localStorage.setItem(STORAGE_KEYS.AUDIT_LOGS, JSON.stringify(INITIAL_AUDIT_LOGS));
    localStorage.setItem(STORAGE_KEYS.APPOINTMENTS, JSON.stringify(INITIAL_APPOINTMENTS));
    this.notify();
  }

  // --- Patients ---
  public getPatients(): PatientProfile[] {
    return this.getItem<PatientProfile[]>(STORAGE_KEYS.PATIENTS, INITIAL_PATIENTS);
  }

  public getPatientByUserId(userId: string): PatientProfile | undefined {
    return this.getPatients().find(p => p.userId === userId);
  }

  public getPatientByMedicalId(medicalId: string): PatientProfile | undefined {
    const cleanId = medicalId.trim().toUpperCase();
    return this.getPatients().find(p => p.medicalId.toUpperCase() === cleanId);
  }

  public updatePatientProfile(
    patientId: string,
    updates: Partial<Pick<
      PatientProfile,
      | 'fullName'
      | 'phone'
      | 'dateOfBirth'
      | 'gender'
      | 'bloodGroup'
      | 'city'
      | 'address'
      | 'emergencyContactName'
      | 'emergencyContactPhone'
      | 'emergencyContactRelation'
      | 'isOrganDonor'
    >>
  ): PatientProfile | undefined {
    let updatedPatient: PatientProfile | undefined;
    const patients = this.getPatients().map(p => {
      if (p.id === patientId) {
        updatedPatient = {
          ...p,
          ...updates,
          fullName: (updates.fullName ?? p.fullName).trim(),
          phone: (updates.phone ?? p.phone).trim(),
          city: (updates.city ?? p.city)?.trim(),
          address: (updates.address ?? p.address)?.trim(),
          emergencyContactName: (updates.emergencyContactName ?? p.emergencyContactName).trim(),
          emergencyContactPhone: (updates.emergencyContactPhone ?? p.emergencyContactPhone).trim(),
          emergencyContactRelation: (updates.emergencyContactRelation ?? p.emergencyContactRelation).trim()
        };
        return updatedPatient;
      }
      return p;
    });

    if (updatedPatient) {
      this.setItem(STORAGE_KEYS.PATIENTS, patients);

      // Keep user display name & phone synchronized across session
      const users = this.getUsers().map(u =>
        u.id === updatedPatient!.userId
          ? { ...u, fullName: updatedPatient!.fullName, phone: updatedPatient!.phone }
          : u
      );
      this.setItem(STORAGE_KEYS.USERS, users);

      const currentUser = this.getCurrentUser();
      if (currentUser && currentUser.id === updatedPatient.userId) {
        this.setItem(STORAGE_KEYS.CURRENT_USER, {
          ...currentUser,
          fullName: updatedPatient.fullName,
          phone: updatedPatient.phone
        });
      }
      this.syncPatientToCloudById(updatedPatient.id);
    }

    return updatedPatient;
  }

  public syncPatientToCloudById(patientIdOrMedicalId: string): void {
    void this.syncPatientToCloudAsync(patientIdOrMedicalId);
  }

  public async syncPatientToCloudAsync(patientIdOrMedicalId: string): Promise<boolean> {
    if (this.isDemoMode()) return false;
    const cleanTarget = (patientIdOrMedicalId || '').trim().toUpperCase();
    if (cleanTarget === 'MC-2026-88412' && this.getPatients().some(p => p.id === 'demo-pat-1')) {
      return false;
    }
    const patient = this.getPatients().find(
      p => p.id === patientIdOrMedicalId || p.medicalId.toUpperCase() === cleanTarget
    );
    if (!patient) return false;

    const bundle: CloudPatientBundle = {
      patient,
      records: this.getRecordsByPatientId(patient.id),
      prescriptions: this.getPrescriptionsByPatientId(patient.id),
      labs: this.getLabReportsByPatientId(patient.id),
      allergies: this.getAllergiesByPatientId(patient.id),
      conditions: this.getConditionsByPatientId(patient.id),
      permissions: this.getPermissionsByPatientId(patient.id),
      appointments: this.getAppointmentsByPatientId(patient.id),
      updatedAt: new Date().toISOString()
    };

    return pushPatientBundleToCloud(bundle);
  }

  /**
   * Imports or merges a Patient Profile carried via QR Code, Share Link (?medicalId=...&p=...),
   * or Cloud Sync so another device (e.g. Doctor's Laptop) immediately recognizes a Patient
   * registered on Mobile.
   */
  public importOrSyncExternalPatient(snapshot: PortablePatientSnapshot): PatientProfile {
    const cleanId = snapshot.medicalId.trim().toUpperCase();
    const existing = this.getPatientByMedicalId(cleanId);
    if (existing) {
      const updated: PatientProfile = {
        ...existing,
        fullName: snapshot.fullName || existing.fullName,
        email: snapshot.email || existing.email,
        phone: snapshot.phone || existing.phone,
        dateOfBirth: snapshot.dateOfBirth || existing.dateOfBirth,
        gender: snapshot.gender || existing.gender,
        bloodGroup: snapshot.bloodGroup || existing.bloodGroup,
        city: snapshot.city || existing.city,
        emergencyContactName: snapshot.emergencyContactName || existing.emergencyContactName,
        emergencyContactPhone: snapshot.emergencyContactPhone || existing.emergencyContactPhone,
        emergencyContactRelation: snapshot.emergencyContactRelation || existing.emergencyContactRelation,
        isOrganDonor: snapshot.isOrganDonor !== undefined ? snapshot.isOrganDonor : existing.isOrganDonor
      };
      this.setItem(
        STORAGE_KEYS.PATIENTS,
        this.getPatients().map(p => (p.id === existing.id ? updated : p))
      );
      return updated;
    }

    const suffix = Date.now();
    const fallbackUserId = `u-ext-${cleanId}-${suffix}`;
    const fullName = (snapshot.fullName || `Patient ${cleanId}`).trim();
    const email = (snapshot.email || `${cleanId.toLowerCase()}@mediconnect.sync`).trim().toLowerCase();

    const users = this.getUsers();
    const existingUserByEmail = users.find(u => u.email.toLowerCase() === email && u.role === 'patient');
    const resolvedUserId = existingUserByEmail ? existingUserByEmail.id : fallbackUserId;

    if (!existingUserByEmail) {
      const newUser: User = {
        id: resolvedUserId,
        email,
        fullName,
        phone: snapshot.phone || '',
        role: 'patient',
        createdAt: new Date().toISOString()
      };
      this.setItem(STORAGE_KEYS.USERS, [newUser, ...users]);
    }

    const newPatient: PatientProfile = {
      id: `pat-ext-${cleanId}`,
      userId: resolvedUserId,
      medicalId: cleanId,
      fullName,
      email,
      phone: snapshot.phone || 'Not listed',
      dateOfBirth: snapshot.dateOfBirth || '1995-01-01',
      gender: snapshot.gender || 'Other',
      bloodGroup: snapshot.bloodGroup || 'O+',
      city: snapshot.city || 'India',
      emergencyContactName: snapshot.emergencyContactName || 'Emergency Contact',
      emergencyContactPhone: snapshot.emergencyContactPhone || 'Not listed',
      emergencyContactRelation: snapshot.emergencyContactRelation || 'Family',
      isOrganDonor: Boolean(snapshot.isOrganDonor),
      createdAt: new Date().toISOString()
    };

    this.setItem(STORAGE_KEYS.PATIENTS, [newPatient, ...this.getPatients()]);
    return newPatient;
  }

  public hydrateCloudPatientBundle(bundle: CloudPatientBundle): PatientProfile {
    const pat = this.importOrSyncExternalPatient(bundle.patient);

    const mergeKey = <T extends { id: string }>(
      storageKey: string,
      defaultVal: T[],
      incoming?: T[],
      extraFields?: (item: T) => Partial<T>
    ) => {
      if (!incoming || incoming.length === 0) return;
      const existing = this.getItem<T[]>(storageKey, defaultVal);
      const existingMap = new Map<string, T>();
      for (const item of existing) {
        if (item?.id) existingMap.set(item.id, item);
      }

      let changed = false;
      const mergedList = [...existing];

      for (const rawItem of incoming) {
        if (!rawItem?.id) continue;
        const normalized = {
          ...rawItem,
          patientId: pat.id,
          ...(extraFields ? extraFields(rawItem) : {})
        } as T;

        const prev = existingMap.get(rawItem.id);
        if (!prev) {
          mergedList.unshift(normalized);
          existingMap.set(rawItem.id, normalized);
          changed = true;
        } else if (JSON.stringify(prev) !== JSON.stringify({ ...prev, ...normalized })) {
          const idx = mergedList.findIndex(x => x.id === rawItem.id);
          if (idx >= 0) {
            mergedList[idx] = { ...prev, ...normalized };
            changed = true;
          }
        }
      }

      if (changed) {
        this.setItem(storageKey, mergedList);
      }
    };

    mergeKey(STORAGE_KEYS.RECORDS, INITIAL_RECORDS, bundle.records);
    mergeKey(STORAGE_KEYS.PRESCRIPTIONS, INITIAL_PRESCRIPTIONS, bundle.prescriptions);
    mergeKey(STORAGE_KEYS.LABS, INITIAL_LABS, bundle.labs);
    mergeKey(STORAGE_KEYS.ALLERGIES, INITIAL_ALLERGIES, bundle.allergies);
    mergeKey(STORAGE_KEYS.CONDITIONS, INITIAL_CONDITIONS, bundle.conditions);
    mergeKey(STORAGE_KEYS.PERMISSIONS, INITIAL_PERMISSIONS, bundle.permissions, () => ({
      patientMedicalId: pat.medicalId,
      patientName: pat.fullName
    }));
    mergeKey(STORAGE_KEYS.APPOINTMENTS, INITIAL_APPOINTMENTS, bundle.appointments, () => ({
      patientMedicalId: pat.medicalId,
      patientName: pat.fullName
    }));

    return pat;
  }

  public async findPatientAcrossDevices(
    medicalId: string
  ): Promise<{ patient?: PatientProfile; source: 'local' | 'cloud' | 'not_found' }> {
    const cleanId = medicalId.trim().toUpperCase();
    const localPat = this.getPatientByMedicalId(cleanId);

    const cloudBundle = await fetchPatientBundleFromCloud(cleanId);
    if (cloudBundle?.patient?.medicalId) {
      const hydrated = this.hydrateCloudPatientBundle(cloudBundle);
      return { patient: hydrated, source: 'cloud' };
    }

    if (localPat) {
      return { patient: localPat, source: 'local' };
    }

    return { source: 'not_found' };
  }

  // --- Doctors ---
  public getDoctors(): DoctorProfile[] {
    return this.getItem<DoctorProfile[]>(STORAGE_KEYS.DOCTORS, INITIAL_DOCTORS);
  }

  public getDoctorByUserId(userId: string): DoctorProfile | undefined {
    return this.getDoctors().find(d => d.userId === userId);
  }

  public approveDoctor(doctorId: string): void {
    const doctors = this.getDoctors().map(d => {
      if (d.id === doctorId) {
        return { ...d, isVerified: true };
      }
      return d;
    });
    this.setItem(STORAGE_KEYS.DOCTORS, doctors);
  }

  public rejectDoctor(doctorId: string): void {
    const doctors = this.getDoctors().filter(d => d.id !== doctorId);
    this.setItem(STORAGE_KEYS.DOCTORS, doctors);
  }

  public updateDoctorHospitalAffiliation(
    doctorId: string,
    hospitalId: string,
    department?: string
  ): DoctorProfile | undefined {
    const hospital = this.getHospitals().find(h => h.id === hospitalId);
    if (!hospital) return undefined;

    let updatedDoc: DoctorProfile | undefined;
    const doctors = this.getDoctors().map(d => {
      if (d.id === doctorId) {
        updatedDoc = {
          ...d,
          primaryHospitalId: hospital.id,
          primaryHospitalName: hospital.name,
          ...(department?.trim() ? { department: department.trim() } : {})
        };
        return updatedDoc;
      }
      return d;
    });

    if (updatedDoc) {
      this.setItem(STORAGE_KEYS.DOCTORS, doctors);
    }
    return updatedDoc;
  }

  public updateDoctorProfile(
    doctorId: string,
    updates: Partial<Pick<
      DoctorProfile,
      | 'fullName'
      | 'phone'
      | 'medicalLicenseNumber'
      | 'specialization'
      | 'qualification'
      | 'yearsOfExperience'
      | 'department'
      | 'primaryHospitalId'
    >>
  ): DoctorProfile | undefined {
    const hospital = updates.primaryHospitalId
      ? this.getHospitals().find(h => h.id === updates.primaryHospitalId)
      : undefined;

    let updatedDoc: DoctorProfile | undefined;
    const doctors = this.getDoctors().map(d => {
      if (d.id === doctorId) {
        updatedDoc = {
          ...d,
          ...updates,
          ...(hospital
            ? { primaryHospitalId: hospital.id, primaryHospitalName: hospital.name }
            : {})
        };
        return updatedDoc;
      }
      return d;
    });

    if (updatedDoc) {
      this.setItem(STORAGE_KEYS.DOCTORS, doctors);
      const users = this.getUsers().map(u =>
        u.id === updatedDoc!.userId
          ? { ...u, fullName: updatedDoc!.fullName, phone: updatedDoc!.phone }
          : u
      );
      this.setItem(STORAGE_KEYS.USERS, users);

      const currentUser = this.getCurrentUser();
      if (currentUser && currentUser.id === updatedDoc.userId) {
        this.setItem(STORAGE_KEYS.CURRENT_USER, {
          ...currentUser,
          fullName: updatedDoc.fullName,
          phone: updatedDoc.phone
        });
      }
    }
    return updatedDoc;
  }

  // --- Hospitals ---
  public getHospitals(): HospitalProfile[] {
    const customHospitals = this.getItem<HospitalProfile[]>(STORAGE_KEYS.CUSTOM_HOSPITALS, []);
    return [...customHospitals, ...INITIAL_HOSPITALS];
  }

  public getHospitalByAdminId(adminId: string): HospitalProfile | undefined {
    return this.getHospitals().find(h => h.adminId === adminId);
  }

  public addHospital(data: {
    name: string;
    registrationNumber?: string;
    hospitalType?: HospitalProfile['hospitalType'];
    city: string;
    state: string;
    address: string;
    phone?: string;
    contactEmail?: string;
  }): { hospital: HospitalProfile; alreadyExists: boolean } {
    const existingList = this.getHospitals();
    const normName = this.normalizeText(data.name);
    const normCity = this.normalizeText(data.city);
    const normReg = this.normalizeText(data.registrationNumber);

    const match = existingList.find(h =>
      (normReg && this.normalizeText(h.registrationNumber) === normReg) ||
      (this.normalizeText(h.name) === normName && this.normalizeText(h.city) === normCity)
    );

    if (match) {
      return { hospital: match, alreadyExists: true };
    }

    const nextCodeNum = 1001 + existingList.length + Math.floor(Math.random() * 90);
    const hospitalCode = `MC-HOSP-${nextCodeNum}`;
    const newHospital: HospitalProfile = {
      id: `hosp-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      hospitalCode,
      adminId: `u-adm-${Date.now()}`,
      name: data.name.trim(),
      registrationNumber: data.registrationNumber?.trim() || `HFR-IN-${nextCodeNum}`,
      hospitalType: data.hospitalType || 'Multi-Specialty',
      contactEmail: data.contactEmail?.trim() || 'records@hospital.in',
      phone: data.phone?.trim() || '+91 1800 11 0000',
      address: data.address.trim() || `${data.city}, ${data.state}`,
      city: data.city.trim(),
      state: data.state.trim(),
      isVerified: true,
      createdAt: new Date().toISOString()
    };

    const customList = this.getItem<HospitalProfile[]>(STORAGE_KEYS.CUSTOM_HOSPITALS, []);
    this.setItem(STORAGE_KEYS.CUSTOM_HOSPITALS, [newHospital, ...customList]);
    return { hospital: newHospital, alreadyExists: false };
  }

  // --- Medical Records ---
  public getRecords(): MedicalRecord[] {
    return this.getItem<MedicalRecord[]>(STORAGE_KEYS.RECORDS, INITIAL_RECORDS);
  }

  public getRecordsByPatientId(patientId: string): MedicalRecord[] {
    return this.getRecords()
      .filter(r => r.patientId === patientId)
      .sort((a, b) => new Date(b.visitDate).getTime() - new Date(a.visitDate).getTime());
  }

  public addMedicalRecord(data: {
    patientId: string;
    doctorId: string;
    doctorName: string;
    hospitalId: string;
    hospitalName: string;
    department: string;
    visitType: 'OPD' | 'IPD' | 'Emergency' | 'Telehealth' | 'Follow-up';
    chiefComplaint: string;
    diagnosis: string;
    symptoms?: string;
    clinicalNotes: string;
    treatmentPlan: string;
    vitals: Vitals;
    prescriptions?: Array<{
      medicationName: string;
      dosage: string;
      frequency: string;
      durationDays: number;
      instructions: string;
    }>;
  }): MedicalRecord {
    const recordId = `rec-${Date.now()}`;
    const newRecord: MedicalRecord = {
      id: recordId,
      patientId: data.patientId,
      doctorId: data.doctorId,
      doctorName: data.doctorName,
      hospitalId: data.hospitalId,
      hospitalName: data.hospitalName,
      visitDate: new Date().toISOString().split('T')[0],
      department: data.department,
      visitType: data.visitType,
      chiefComplaint: data.chiefComplaint,
      diagnosis: data.diagnosis,
      symptoms: data.symptoms,
      clinicalNotes: data.clinicalNotes,
      treatmentPlan: data.treatmentPlan,
      vitals: data.vitals,
      createdAt: new Date().toISOString()
    };

    const records = [newRecord, ...this.getRecords()];
    this.setItem(STORAGE_KEYS.RECORDS, records);

    // Save attached prescriptions
    if (data.prescriptions && data.prescriptions.length > 0) {
      const currentRxs = this.getPrescriptions();
      const newRxs: Prescription[] = data.prescriptions.map((rx, idx) => ({
        id: `rx-${Date.now()}-${idx}`,
        recordId: recordId,
        patientId: data.patientId,
        doctorId: data.doctorId,
        doctorName: data.doctorName,
        hospitalId: data.hospitalId,
        hospitalName: data.hospitalName,
        medicationName: rx.medicationName,
        dosage: rx.dosage,
        frequency: rx.frequency,
        durationDays: rx.durationDays,
        instructions: rx.instructions,
        isActive: true,
        prescribedDate: new Date().toISOString().split('T')[0]
      }));
      this.setItem(STORAGE_KEYS.PRESCRIPTIONS, [...newRxs, ...currentRxs]);
    }

    // Add Audit Log
    const patient = this.getPatients().find(p => p.id === data.patientId);
    this.addAuditLog({
      patientId: data.patientId,
      patientName: patient?.fullName || 'Patient',
      patientMedicalId: patient?.medicalId || '',
      accessorUserId: data.doctorId,
      accessorName: data.doctorName,
      accessorRole: 'doctor',
      doctorName: data.doctorName,
      hospitalName: data.hospitalName,
      action: 'ADD_RECORD',
      accessType: 'AUTHORIZED_DOCTOR',
      justification: `Added new consultation record for ${data.diagnosis}`
    });

    this.syncPatientToCloudById(data.patientId);

    return newRecord;
  }

  // --- Prescriptions ---
  public getPrescriptions(): Prescription[] {
    return this.getItem<Prescription[]>(STORAGE_KEYS.PRESCRIPTIONS, INITIAL_PRESCRIPTIONS);
  }

  public getPrescriptionsByPatientId(patientId: string): Prescription[] {
    return this.getPrescriptions().filter(p => p.patientId === patientId);
  }

  public addPrescription(data: {
    patientId: string;
    doctorId: string;
    medicationName: string;
    dosage: string;
    frequency: string;
    durationDays: number;
    instructions: string;
    recordId?: string;
  }): Prescription {
    const doctor = this.getDoctors().find(d => d.id === data.doctorId);
    if (!doctor || !doctor.isVerified) {
      throw new Error('Only verified doctors can add prescriptions.');
    }

    const access = this.checkDoctorAccess(doctor.id, data.patientId);
    if (!access.hasAccess) {
      throw new Error('You must be assigned/authorized for this patient to prescribe medication.');
    }

    const newRx: Prescription = {
      id: `rx-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      recordId: data.recordId,
      patientId: data.patientId,
      doctorId: doctor.id,
      doctorName: doctor.fullName,
      hospitalId: doctor.primaryHospitalId,
      hospitalName: doctor.primaryHospitalName,
      medicationName: data.medicationName.trim(),
      dosage: data.dosage.trim(),
      frequency: data.frequency.trim(),
      durationDays: data.durationDays || 7,
      instructions: data.instructions.trim() || 'Take as directed by physician',
      isActive: true,
      prescribedDate: new Date().toISOString().split('T')[0]
    };

    this.setItem(STORAGE_KEYS.PRESCRIPTIONS, [newRx, ...this.getPrescriptions()]);

    const patient = this.getPatients().find(p => p.id === data.patientId);
    this.addAuditLog({
      patientId: data.patientId,
      patientName: patient?.fullName || 'Patient',
      patientMedicalId: patient?.medicalId || '',
      accessorUserId: doctor.userId,
      accessorName: doctor.fullName,
      accessorRole: 'doctor',
      doctorName: doctor.fullName,
      hospitalName: doctor.primaryHospitalName,
      action: 'ADD_PRESCRIPTION',
      accessType: access.isEmergencyBreakGlass ? 'EMERGENCY_BREAK_GLASS' : 'AUTHORIZED_DOCTOR',
      justification: `Prescribed ${newRx.medicationName} (${newRx.dosage}) - ${newRx.frequency}`
    });

    this.syncPatientToCloudById(data.patientId);

    return newRx;
  }

  // --- Lab Reports ---
  public getLabReports(): LabReport[] {
    return this.getItem<LabReport[]>(STORAGE_KEYS.LABS, INITIAL_LABS);
  }

  public getLabReportsByPatientId(patientId: string): LabReport[] {
    return this.getLabReports()
      .filter(l => l.patientId === patientId)
      .sort((a, b) => new Date(b.testDate).getTime() - new Date(a.testDate).getTime());
  }

  private normalizeText(val?: string): string {
    return (val || '').trim().toLowerCase().replace(/\s+/g, ' ');
  }

  private isExactDuplicateReport(existing: LabReport, incoming: Omit<LabReport, 'id'>): boolean {
    if (existing.patientId !== incoming.patientId) return false;

    const sameTitle = this.normalizeText(existing.testName) === this.normalizeText(incoming.testName);
    const sameCategory = this.normalizeText(existing.category) === this.normalizeText(incoming.category);
    const sameHospital =
      (existing.hospitalId && incoming.hospitalId
        ? existing.hospitalId === incoming.hospitalId
        : true) &&
      this.normalizeText(existing.hospitalName) === this.normalizeText(incoming.hospitalName);
    const sameDate = this.normalizeText(existing.testDate) === this.normalizeText(incoming.testDate);
    const sameSummary = this.normalizeText(existing.resultSummary) === this.normalizeText(incoming.resultSummary);
    const sameAbnormal = Boolean(existing.isAbnormal) === Boolean(incoming.isAbnormal);
    const sameRange = this.normalizeText(existing.normalRange) === this.normalizeText(incoming.normalRange);

    // Check attached binary/file equality
    const existingHasFile = Boolean(existing.fileName || existing.fileContentHash || existing.documentUrl);
    const incomingHasFile = Boolean(incoming.fileName || incoming.fileContentHash || incoming.documentUrl);

    let sameFile = false;
    if (!existingHasFile && !incomingHasFile) {
      sameFile = true;
    } else if (existingHasFile && incomingHasFile) {
      const sameFileName = this.normalizeText(existing.fileName) === this.normalizeText(incoming.fileName);
      const sameSize =
        existing.fileSize !== undefined && incoming.fileSize !== undefined
          ? existing.fileSize === incoming.fileSize
          : true;
      const sameHash =
        existing.fileContentHash && incoming.fileContentHash
          ? existing.fileContentHash === incoming.fileContentHash
          : existing.documentUrl === incoming.documentUrl;
      sameFile = sameFileName && sameSize && sameHash;
    }

    // Only treat as duplicate when EVERYTHING is identical
    return sameTitle && sameCategory && sameHospital && sameDate && sameSummary && sameAbnormal && sameRange && sameFile;
  }

  public addLabReport(report: Omit<LabReport, 'id'>): {
    success: boolean;
    isDuplicate?: boolean;
    report?: LabReport;
    message?: string;
  } {
    const existingReports = this.getLabReportsByPatientId(report.patientId);
    const duplicate = existingReports.find(existing => this.isExactDuplicateReport(existing, report));

    if (duplicate) {
      return {
        success: false,
        isDuplicate: true,
        message: 'This file is already present! An identical file with the exact same hospital, date, and details already exists.'
      };
    }

    const newReport: LabReport = {
      ...report,
      id: `lab-${Date.now()}-${Math.floor(Math.random() * 1000)}`
    };
    this.setItem(STORAGE_KEYS.LABS, [newReport, ...this.getLabReports()]);

    const patient = this.getPatients().find(p => p.id === report.patientId);
    this.addAuditLog({
      patientId: report.patientId,
      patientName: patient?.fullName || 'Patient',
      patientMedicalId: patient?.medicalId || '',
      accessorUserId: report.uploadedBy || patient?.userId || '',
      accessorName: report.uploadedByName || patient?.fullName || 'User',
      accessorRole: report.uploadedByRole === 'doctor' ? 'doctor' : 'patient',
      doctorName: report.uploadedByRole === 'doctor' ? report.uploadedByName : undefined,
      hospitalName: report.hospitalName,
      action: 'UPLOAD_DOCUMENT',
      accessType: report.uploadedByRole === 'doctor' ? 'AUTHORIZED_DOCTOR' : 'PATIENT_SELF',
      justification: `Uploaded file "${report.fileName || report.testName}" (${report.hospitalName || 'MediConnect'})`
    });

    this.syncPatientToCloudById(report.patientId);

    return { success: true, report: newReport };
  }

  public deleteLabReport(reportId: string, patientId: string): boolean {
    const labs = this.getLabReports();
    const target = labs.find(l => l.id === reportId && l.patientId === patientId);
    if (!target) return false;

    this.setItem(
      STORAGE_KEYS.LABS,
      labs.filter(l => l.id !== reportId)
    );

    const patient = this.getPatients().find(p => p.id === patientId);
    this.addAuditLog({
      patientId,
      patientName: patient?.fullName || 'Patient',
      patientMedicalId: patient?.medicalId || '',
      accessorUserId: patient?.userId || '',
      accessorName: patient?.fullName || 'Patient',
      accessorRole: 'patient',
      hospitalName: target.hospitalName,
      action: 'DELETE_DOCUMENT',
      accessType: 'PATIENT_SELF',
      justification: `Patient removed incorrect/unwanted document "${target.fileName || target.testName}"`
    });

    this.syncPatientToCloudById(patientId);

    return true;
  }

  // --- Allergies ---
  public getAllergies(): Allergy[] {
    return this.getItem<Allergy[]>(STORAGE_KEYS.ALLERGIES, INITIAL_ALLERGIES);
  }

  public getAllergiesByPatientId(patientId: string): Allergy[] {
    return this.getAllergies().filter(a => a.patientId === patientId);
  }

  public addAllergy(allergy: Omit<Allergy, 'id'>): Allergy {
    const newAllergy: Allergy = {
      ...allergy,
      id: `alg-${Date.now()}`
    };
    this.setItem(STORAGE_KEYS.ALLERGIES, [newAllergy, ...this.getAllergies()]);
    this.syncPatientToCloudById(allergy.patientId);
    return newAllergy;
  }

  // --- Medical Conditions ---
  public getConditions(): MedicalCondition[] {
    return this.getItem<MedicalCondition[]>(STORAGE_KEYS.CONDITIONS, INITIAL_CONDITIONS);
  }

  public getConditionsByPatientId(patientId: string): MedicalCondition[] {
    return this.getConditions().filter(c => c.patientId === patientId);
  }

  // --- Permissions & Sharing ---
  public getPermissions(): AccessPermission[] {
    return this.getItem<AccessPermission[]>(STORAGE_KEYS.PERMISSIONS, INITIAL_PERMISSIONS);
  }

  public getPermissionsByPatientId(patientId: string): AccessPermission[] {
    const patient = this.getPatients().find(p => p.id === patientId);
    const medicalIdUpper = patient?.medicalId?.trim().toUpperCase();

    return this.getPermissions()
      .filter(
        p =>
          p.patientId === patientId ||
          (medicalIdUpper && p.patientMedicalId?.trim().toUpperCase() === medicalIdUpper)
      )
      .sort((a, b) => new Date(b.grantedAt).getTime() - new Date(a.grantedAt).getTime());
  }

  private permissionMatchesDoctor(perm: AccessPermission, doc: DoctorProfile | undefined, doctorId: string): boolean {
    if (perm.doctorId === doctorId) return true;
    if (
      doc &&
      perm.doctorName &&
      perm.hospitalId === doc.primaryHospitalId &&
      perm.doctorName.trim().toLowerCase() === doc.fullName.trim().toLowerCase()
    ) {
      return true;
    }
    return Boolean(doc?.primaryHospitalId && perm.hospitalId === doc.primaryHospitalId && !perm.doctorId);
  }

  public checkDoctorAccess(doctorId: string, patientId: string): {
    hasAccess: boolean;
    permission?: AccessPermission;
    pendingPermission?: AccessPermission;
    isEmergencyBreakGlass?: boolean;
  } {
    const allPatientPerms = this.getPermissionsByPatientId(patientId);
    const doc = this.getDoctors().find(d => d.id === doctorId);

    const isUnexpiredApproved = (p: AccessPermission) =>
      p.permissionStatus === 'approved' && (!p.expiresAt || new Date(p.expiresAt) >= new Date());

    // Prefer direct doctor approval over hospital-wide approval, then check hospital-wide
    const directApproved = allPatientPerms.find(
      p =>
        isUnexpiredApproved(p) &&
        (p.doctorId === doctorId ||
          (doc &&
            p.doctorName &&
            p.hospitalId === doc.primaryHospitalId &&
            p.doctorName.trim().toLowerCase() === doc.fullName.trim().toLowerCase()))
    );
    if (directApproved) {
      return {
        hasAccess: true,
        permission: directApproved,
        isEmergencyBreakGlass: directApproved.accessType === 'emergency_break_glass'
      };
    }

    if (doc?.primaryHospitalId) {
      const hospApproved = allPatientPerms.find(
        p => isUnexpiredApproved(p) && p.hospitalId === doc.primaryHospitalId && !p.doctorId
      );
      if (hospApproved) {
        return { hasAccess: true, permission: hospApproved };
      }
    }

    const pendingPerm = allPatientPerms.find(
      p => p.permissionStatus === 'pending' && this.permissionMatchesDoctor(p, doc, doctorId)
    );

    return { hasAccess: false, pendingPermission: pendingPerm };
  }

  public getAssignedPatientsForDoctor(doctorId: string): Array<{
    patient: PatientProfile;
    permission: AccessPermission;
  }> {
    const patients = this.getPatients();
    const results: Array<{ patient: PatientProfile; permission: AccessPermission }> = [];

    for (const patient of patients) {
      const access = this.checkDoctorAccess(doctorId, patient.id);
      if (access.hasAccess && access.permission) {
        results.push({ patient, permission: access.permission });
      }
    }

    return results;
  }

  public approveAccessRequest(permissionId: string, durationDays?: number): void {
    const expiresAt = durationDays
      ? new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000).toISOString()
      : undefined;

    const permissions = this.getPermissions().map(p => {
      if (p.id === permissionId) {
        return {
          ...p,
          permissionStatus: 'approved' as const,
          accessType: (durationDays ? 'temporary' : 'permanent') as AccessPermission['accessType'],
          grantedAt: new Date().toISOString(),
          expiresAt
        };
      }
      return p;
    });
    this.setItem(STORAGE_KEYS.PERMISSIONS, permissions);

    const perm = permissions.find(p => p.id === permissionId);
    if (perm) {
      this.addAuditLog({
        patientId: perm.patientId,
        patientName: perm.patientName,
        patientMedicalId: perm.patientMedicalId,
        accessorUserId: perm.patientId,
        accessorName: perm.patientName,
        accessorRole: 'patient',
        doctorName: perm.doctorName,
        hospitalName: perm.hospitalName,
        action: 'GRANT_ACCESS',
        accessType: 'PATIENT_SELF',
        justification: `Patient approved access request from ${perm.doctorName || perm.hospitalName}`
      });
      this.syncPatientToCloudById(perm.patientMedicalId || perm.patientId);
    }
  }

  public rejectAccessRequest(permissionId: string): void {
    const permissions = this.getPermissions().map(p => {
      if (p.id === permissionId) {
        return {
          ...p,
          permissionStatus: 'rejected' as const
        };
      }
      return p;
    });
    this.setItem(STORAGE_KEYS.PERMISSIONS, permissions);
    const perm = permissions.find(p => p.id === permissionId);
    if (perm) {
      this.syncPatientToCloudById(perm.patientMedicalId || perm.patientId);
    }
  }

  public grantPermission(data: {
    patientId: string;
    doctorId?: string;
    hospitalId: string;
    durationDays?: number; // undefined = permanent
    requestReason?: string;
  }): AccessPermission {
    const patient = this.getPatients().find(p => p.id === data.patientId);
    const doctor = data.doctorId ? this.getDoctors().find(d => d.id === data.doctorId) : undefined;
    const hospital = this.getHospitals().find(h => h.id === data.hospitalId);

    const expiresAt = data.durationDays 
      ? new Date(Date.now() + data.durationDays * 24 * 60 * 60 * 1000).toISOString()
      : undefined;

    const newPerm: AccessPermission = {
      id: `perm-${Date.now()}`,
      patientId: data.patientId,
      patientMedicalId: patient?.medicalId || '',
      patientName: patient?.fullName || 'Patient',
      doctorId: data.doctorId,
      doctorName: doctor?.fullName,
      hospitalId: data.hospitalId,
      hospitalName: hospital?.name || 'Hospital',
      permissionStatus: 'approved',
      accessType: data.durationDays ? 'temporary' : 'permanent',
      grantedAt: new Date().toISOString(),
      expiresAt: expiresAt,
      requestReason: data.requestReason || 'Patient authorized consultation and record sharing'
    };

    this.setItem(STORAGE_KEYS.PERMISSIONS, [newPerm, ...this.getPermissions()]);

    this.addAuditLog({
      patientId: data.patientId,
      patientName: patient?.fullName || 'Patient',
      patientMedicalId: patient?.medicalId || '',
      accessorUserId: patient?.userId || '',
      accessorName: patient?.fullName || 'Patient',
      accessorRole: 'patient',
      doctorName: doctor?.fullName,
      hospitalName: hospital?.name,
      action: 'GRANT_ACCESS',
      accessType: 'PATIENT_SELF',
      justification: `Patient granted record access to ${doctor?.fullName || hospital?.name}`
    });

    this.syncPatientToCloudById(data.patientId);

    return newPerm;
  }

  public revokePermission(permissionId: string): void {
    const permissions = this.getPermissions().map(p => {
      if (p.id === permissionId) {
        return {
          ...p,
          permissionStatus: 'revoked' as const,
          revokedAt: new Date().toISOString()
        };
      }
      return p;
    });
    this.setItem(STORAGE_KEYS.PERMISSIONS, permissions);

    const perm = this.getPermissions().find(p => p.id === permissionId);
    if (perm) {
      this.addAuditLog({
        patientId: perm.patientId,
        patientName: perm.patientName,
        patientMedicalId: perm.patientMedicalId,
        accessorUserId: perm.patientId,
        accessorName: perm.patientName,
        accessorRole: 'patient',
        doctorName: perm.doctorName,
        hospitalName: perm.hospitalName,
        action: 'REVOKE_ACCESS',
        accessType: 'PATIENT_SELF',
        justification: `Access revoked by patient`
      });
      this.syncPatientToCloudById(perm.patientMedicalId || perm.patientId);
    }
  }

  public requestAccess(data: {
    doctorId: string;
    patientId: string;
    reason: string;
  }): AccessPermission {
    const doctor = this.getDoctors().find(d => d.id === data.doctorId);
    const patient = this.getPatients().find(p => p.id === data.patientId);
    const hospital = this.getHospitals().find(h => h.id === doctor?.primaryHospitalId);
    const medicalId = (patient?.medicalId || '').trim().toUpperCase();

    // Update existing pending request from this same doctor instead of duplicating
    const currentPerms = this.getPermissions();
    const existingPending = currentPerms.find(
      p =>
        p.permissionStatus === 'pending' &&
        (p.patientId === data.patientId || (medicalId && p.patientMedicalId?.toUpperCase() === medicalId)) &&
        p.doctorId === data.doctorId
    );

    if (existingPending) {
      const updatedPending: AccessPermission = {
        ...existingPending,
        patientId: patient?.id || existingPending.patientId,
        patientMedicalId: medicalId || existingPending.patientMedicalId,
        patientName: patient?.fullName || existingPending.patientName,
        doctorName: doctor?.fullName || existingPending.doctorName,
        hospitalId: hospital?.id || doctor?.primaryHospitalId || existingPending.hospitalId,
        hospitalName: hospital?.name || doctor?.primaryHospitalName || existingPending.hospitalName,
        grantedAt: new Date().toISOString(),
        requestReason: data.reason
      };
      this.setItem(
        STORAGE_KEYS.PERMISSIONS,
        currentPerms.map(p => (p.id === existingPending.id ? updatedPending : p))
      );
      this.syncPatientToCloudById(medicalId || data.patientId);
      return updatedPending;
    }

    const newPerm: AccessPermission = {
      id: `perm-req-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      patientId: data.patientId,
      patientMedicalId: medicalId,
      patientName: patient?.fullName || 'Patient',
      doctorId: data.doctorId,
      doctorName: doctor?.fullName,
      hospitalId: hospital?.id || doctor?.primaryHospitalId || '',
      hospitalName: hospital?.name || doctor?.primaryHospitalName || 'Hospital',
      permissionStatus: 'pending',
      accessType: 'standard',
      grantedAt: new Date().toISOString(),
      requestReason: data.reason
    };

    this.setItem(STORAGE_KEYS.PERMISSIONS, [newPerm, ...currentPerms]);
    this.syncPatientToCloudById(medicalId || data.patientId);
    return newPerm;
  }

  // --- Break-Glass Emergency Access ---
  public executeBreakGlassEmergencyAccess(data: {
    doctorId: string;
    patientId: string;
    justification: string;
  }): AccessPermission {
    const doctor = this.getDoctors().find(d => d.id === data.doctorId);
    const patient = this.getPatients().find(p => p.id === data.patientId);
    const hospital = this.getHospitals().find(h => h.id === doctor?.primaryHospitalId);

    if (!doctor || !patient) {
      throw new Error('Doctor or patient not found');
    }

    // Emergency permission expires strictly in 24 hours
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    const emergencyPerm: AccessPermission = {
      id: `perm-emerg-${Date.now()}`,
      patientId: patient.id,
      patientMedicalId: patient.medicalId,
      patientName: patient.fullName,
      doctorId: doctor.id,
      doctorName: doctor.fullName,
      hospitalId: hospital?.id || '',
      hospitalName: hospital?.name || 'Hospital',
      permissionStatus: 'approved',
      accessType: 'emergency_break_glass',
      grantedAt: new Date().toISOString(),
      expiresAt: expiresAt,
      emergencyJustification: data.justification,
      requestReason: `[BREAK-GLASS EMERGENCY PROTOCOL ACTIVATED]: ${data.justification}`
    };

    this.setItem(STORAGE_KEYS.PERMISSIONS, [emergencyPerm, ...this.getPermissions()]);

    // High-priority audit record
    this.addAuditLog({
      patientId: patient.id,
      patientName: patient.fullName,
      patientMedicalId: patient.medicalId,
      accessorUserId: doctor.userId,
      accessorName: doctor.fullName,
      accessorRole: 'doctor',
      doctorName: doctor.fullName,
      hospitalName: hospital?.name,
      action: 'EMERGENCY_BREAK_GLASS',
      accessType: 'EMERGENCY_BREAK_GLASS',
      justification: `[EMERGENCY OVERRIDE BY DR. ${doctor.fullName.toUpperCase()} (License: ${doctor.medicalLicenseNumber})]: ${data.justification}`
    });

    this.syncPatientToCloudById(patient.id);

    return emergencyPerm;
  }

  // --- Audit Logs ---
  public getAuditLogs(): AuditLog[] {
    return this.getItem<AuditLog[]>(STORAGE_KEYS.AUDIT_LOGS, INITIAL_AUDIT_LOGS);
  }

  public getAuditLogsByPatientId(patientId: string): AuditLog[] {
    return this.getAuditLogs()
      .filter(a => a.patientId === patientId)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  public addAuditLog(log: Omit<AuditLog, 'id' | 'timestamp'>): void {
    const newLog: AuditLog = {
      ...log,
      id: `aud-${Date.now()}`,
      timestamp: new Date().toISOString()
    };
    this.setItem(STORAGE_KEYS.AUDIT_LOGS, [newLog, ...this.getAuditLogs()]);
  }

  // --- Appointments ---
  public getAppointments(): Appointment[] {
    return this.getItem<Appointment[]>(STORAGE_KEYS.APPOINTMENTS, INITIAL_APPOINTMENTS);
  }

  public getAppointmentsByPatientId(patientId: string): Appointment[] {
    return this.getAppointments()
      .filter(a => a.patientId === patientId)
      .sort((a, b) => a.appointmentDate.localeCompare(b.appointmentDate));
  }

  public getAppointmentsByDoctorId(doctorId: string): Appointment[] {
    return this.getAppointments()
      .filter(a => a.doctorId === doctorId)
      .sort((a, b) => a.appointmentDate.localeCompare(b.appointmentDate));
  }

  public bookAppointment(data: {
    patientId: string;
    doctorId: string;
    appointmentDate: string;
    timeSlot: string;
    visitType: Appointment['visitType'];
    reason: string;
  }): Appointment {
    const patient = this.getPatients().find(p => p.id === data.patientId);
    const doctor = this.getDoctors().find(d => d.id === data.doctorId);
    if (!patient || !doctor) {
      throw new Error('Patient or Doctor not found for appointment booking.');
    }
    const hospital = this.getHospitals().find(h => h.id === doctor.primaryHospitalId);

    const newApt: Appointment = {
      id: `apt-${Date.now()}`,
      patientId: patient.id,
      patientMedicalId: patient.medicalId,
      patientName: patient.fullName,
      doctorId: doctor.id,
      doctorName: doctor.fullName,
      doctorSpecialization: doctor.specialization,
      hospitalId: doctor.primaryHospitalId,
      hospitalName: doctor.primaryHospitalName,
      hospitalCode: hospital?.hospitalCode,
      department: doctor.department,
      appointmentDate: data.appointmentDate,
      timeSlot: data.timeSlot,
      visitType: data.visitType,
      reason: data.reason.trim() || 'Clinical consultation',
      status: 'scheduled',
      createdAt: new Date().toISOString()
    };

    this.setItem(STORAGE_KEYS.APPOINTMENTS, [newApt, ...this.getAppointments()]);

    this.addAuditLog({
      patientId: patient.id,
      patientName: patient.fullName,
      patientMedicalId: patient.medicalId,
      accessorUserId: patient.userId,
      accessorName: patient.fullName,
      accessorRole: 'patient',
      doctorName: doctor.fullName,
      hospitalName: doctor.primaryHospitalName,
      action: 'BOOK_APPOINTMENT',
      accessType: 'PATIENT_SELF',
      justification: `Booked ${data.visitType} visit with ${doctor.fullName} on ${data.appointmentDate} at ${data.timeSlot}`
    });

    this.syncPatientToCloudById(patient.id);

    return newApt;
  }

  public updateAppointmentStatus(appointmentId: string, status: AppointmentStatus): void {
    const updated = this.getAppointments().map(a =>
      a.id === appointmentId ? { ...a, status } : a
    );
    this.setItem(STORAGE_KEYS.APPOINTMENTS, updated);
  }

  // --- Daily Medication Schedule Tracker ---
  public getMedicationTakenKeys(patientId: string, dateStr: string): string[] {
    const map = this.getItem<Record<string, string[]>>(STORAGE_KEYS.MED_ADHERENCE, {});
    return map[`${patientId}:${dateStr}`] || [];
  }

  public toggleMedicationDose(patientId: string, doseKey: string, dateStr: string): string[] {
    const map = this.getItem<Record<string, string[]>>(STORAGE_KEYS.MED_ADHERENCE, {});
    const bucketKey = `${patientId}:${dateStr}`;
    const current = new Set(map[bucketKey] || []);
    if (current.has(doseKey)) {
      current.delete(doseKey);
    } else {
      current.add(doseKey);
    }
    const nextList = Array.from(current);
    map[bucketKey] = nextList;
    this.setItem(STORAGE_KEYS.MED_ADHERENCE, map);
    return nextList;
  }

  // Reset demo state back to factory defaults
  public resetToFactoryDemo(): void {
    localStorage.clear();
    this.initializeDefaults();
    this.notify();
  }
}

export const storage = new StorageService();
