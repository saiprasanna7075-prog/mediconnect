import {
  User,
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
  Appointment
} from '../types';
import { INDIA_HOSPITALS } from './indiaHospitalsData';

// Fresh production database start: no pre-seeded demo users or clinical records.
export const INITIAL_USERS: User[] = [];

export const INITIAL_HOSPITALS: HospitalProfile[] = INDIA_HOSPITALS;

export const INITIAL_PATIENTS: PatientProfile[] = [];

export const INITIAL_DOCTORS: DoctorProfile[] = [];

export const INITIAL_ALLERGIES: Allergy[] = [];

export const INITIAL_CONDITIONS: MedicalCondition[] = [];

export const INITIAL_PERMISSIONS: AccessPermission[] = [];

export const INITIAL_RECORDS: MedicalRecord[] = [];

export const INITIAL_PRESCRIPTIONS: Prescription[] = [];

export const INITIAL_LABS: LabReport[] = [];

export const INITIAL_AUDIT_LOGS: AuditLog[] = [];

export const INITIAL_APPOINTMENTS: Appointment[] = [];
