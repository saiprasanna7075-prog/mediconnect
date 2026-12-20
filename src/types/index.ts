export type UserRole = 'patient' | 'doctor' | 'hospital_admin';

export interface User {
  id: string;
  username?: string;
  email: string;
  fullName: string;
  phone?: string;
  role: UserRole;
  avatarUrl?: string;
  createdAt: string;
}

export interface PatientProfile {
  id: string;
  userId: string;
  medicalId: string; // e.g. MC-2026-88412
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender: 'Male' | 'Female' | 'Other';
  bloodGroup: 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';
  address?: string;
  city?: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  emergencyContactRelation: string;
  isOrganDonor: boolean;
  createdAt: string;
}

export interface DoctorProfile {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  medicalLicenseNumber: string;
  specialization: string;
  primaryHospitalId: string;
  primaryHospitalName: string;
  qualification: string;
  yearsOfExperience: number;
  isVerified: boolean; // Approved by hospital admin
  department: string;
  createdAt: string;
}

export interface HospitalProfile {
  id: string;
  hospitalCode?: string; // e.g. MC-HOSP-1001
  adminId: string;
  name: string;
  registrationNumber: string;
  hospitalType: 'Super-Specialty' | 'General' | 'Multi-Specialty' | 'Clinic';
  contactEmail: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  ppnStatus?: 'PPN' | 'NON PPN' | string;
  isVerified: boolean;
  createdAt: string;
}

export interface Vitals {
  systolicBp: number;
  diastolicBp: number;
  heartRate: number;
  temperatureC: number;
  spo2Percent: number;
  bloodSugarFasting?: number;
}

export interface MedicalRecord {
  id: string;
  patientId: string;
  doctorId: string;
  doctorName: string;
  hospitalId: string;
  hospitalName: string;
  visitDate: string;
  department: string;
  visitType: 'OPD' | 'IPD' | 'Emergency' | 'Telehealth' | 'Follow-up';
  chiefComplaint: string;
  diagnosis: string;
  symptoms?: string;
  clinicalNotes: string;
  treatmentPlan: string;
  vitals: Vitals;
  createdAt: string;
}

export interface Prescription {
  id: string;
  recordId?: string;
  patientId: string;
  doctorId: string;
  doctorName: string;
  hospitalId: string;
  hospitalName: string;
  medicationName: string;
  dosage: string;
  frequency: string;
  durationDays: number;
  instructions: string;
  isActive: boolean;
  prescribedDate: string;
}

export interface LabReport {
  id: string;
  recordId?: string;
  patientId: string;
  hospitalId?: string;
  hospitalName?: string;
  doctorId?: string;
  testName: string;
  category: 'Blood Test' | 'Radiology' | 'Cardiology' | 'Pathology' | 'Urine' | 'Diagnostic';
  testDate: string;
  resultSummary: string;
  isAbnormal: boolean;
  normalRange: string;
  unit?: string;
  documentUrl?: string;
  fileName?: string;
  fileSize?: number;
  fileMimeType?: string;
  fileContentHash?: string;
  ocrExtractedText?: string;
  uploadedBy?: string;
  uploadedByRole?: 'patient' | 'doctor';
  uploadedByName?: string;
}

export interface Allergy {
  id: string;
  patientId: string;
  allergen: string;
  allergyType: 'Drug' | 'Food' | 'Environmental' | 'Other';
  severity: 'High' | 'Moderate' | 'Low';
  reactionDescription: string;
  diagnosedDate?: string;
}

export interface MedicalCondition {
  id: string;
  patientId: string;
  conditionName: string;
  status: 'Active' | 'Managed' | 'Remission' | 'Resolved';
  severity: 'Chronic' | 'Acute' | 'Mild' | 'Severe';
  diagnosedDate: string;
  notes?: string;
}

export type PermissionStatus = 'pending' | 'approved' | 'rejected' | 'revoked' | 'expired';
export type AccessType = 'standard' | 'emergency_break_glass' | 'temporary' | 'permanent';

export interface AccessPermission {
  id: string;
  patientId: string;
  patientMedicalId: string;
  patientName: string;
  doctorId?: string;
  doctorName?: string;
  hospitalId: string;
  hospitalName: string;
  permissionStatus: PermissionStatus;
  accessType: AccessType;
  grantedAt: string;
  expiresAt?: string;
  revokedAt?: string;
  requestReason?: string;
  emergencyJustification?: string;
}

export interface AuditLog {
  id: string;
  patientId: string;
  patientName: string;
  patientMedicalId: string;
  accessorUserId: string;
  accessorName: string;
  accessorRole: UserRole;
  doctorName?: string;
  hospitalName?: string;
  action:
    | 'SEARCH_RECORD'
    | 'VIEW_FULL_HISTORY'
    | 'DOWNLOAD_PDF'
    | 'EMERGENCY_BREAK_GLASS'
    | 'ADD_RECORD'
    | 'ADD_PRESCRIPTION'
    | 'GRANT_ACCESS'
    | 'REVOKE_ACCESS'
    | 'UPLOAD_DOCUMENT'
    | 'DELETE_DOCUMENT'
    | 'BOOK_APPOINTMENT';
  accessType: 'PATIENT_SELF' | 'AUTHORIZED_DOCTOR' | 'EMERGENCY_BREAK_GLASS' | 'ADMIN_MONITOR';
  justification?: string;
  timestamp: string;
}

export type AppointmentStatus = 'scheduled' | 'confirmed' | 'completed' | 'cancelled';

export interface Appointment {
  id: string;
  patientId: string;
  patientMedicalId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  doctorSpecialization: string;
  hospitalId: string;
  hospitalName: string;
  hospitalCode?: string;
  department: string;
  appointmentDate: string;
  timeSlot: string;
  visitType: 'OPD' | 'Follow-up' | 'Tele-Consult' | 'Emergency';
  reason: string;
  status: AppointmentStatus;
  createdAt: string;
}
