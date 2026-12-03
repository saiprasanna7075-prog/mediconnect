import {
  PatientProfile,
  MedicalRecord,
  Prescription,
  LabReport,
  Allergy,
  MedicalCondition,
  AccessPermission,
  Appointment
} from '../types';
import { supabase, isSupabaseConfigured } from './supabaseClient';

export interface CloudPatientBundle {
  patient: PatientProfile;
  records?: MedicalRecord[];
  prescriptions?: Prescription[];
  labs?: LabReport[];
  allergies?: Allergy[];
  conditions?: MedicalCondition[];
  permissions?: AccessPermission[];
  appointments?: Appointment[];
  updatedAt?: string;
}

let cachedCloudStatus: { checked: boolean; cloudConfigured: boolean } = {
  checked: false,
  cloudConfigured: isSupabaseConfigured
};

export async function checkCloudSyncStatus(): Promise<boolean> {
  if (isSupabaseConfigured) {
    cachedCloudStatus = { checked: true, cloudConfigured: true };
    return true;
  }
  if (cachedCloudStatus.checked) {
    return cachedCloudStatus.cloudConfigured;
  }
  try {
    const res = await fetch('/api/sync', { method: 'GET' });
    if (res.ok) {
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const json = await res.json();
        cachedCloudStatus = {
          checked: true,
          cloudConfigured: Boolean(json?.cloudConfigured)
        };
        return cachedCloudStatus.cloudConfigured;
      }
    }
  } catch {
    // Running locally without /api/sync
  }
  cachedCloudStatus = { checked: true, cloudConfigured: false };
  return false;
}

export async function pushPatientBundleToCloud(bundle: CloudPatientBundle): Promise<boolean> {
  if (!bundle?.patient?.medicalId) return false;

  if (isSupabaseConfigured && supabase) {
    try {
      await supabase
        .from('patients')
        .upsert(
          {
            medical_id: bundle.patient.medicalId,
            date_of_birth: bundle.patient.dateOfBirth,
            gender: bundle.patient.gender,
            blood_group: bundle.patient.bloodGroup,
            emergency_contact_name: bundle.patient.emergencyContactName,
            emergency_contact_phone: bundle.patient.emergencyContactPhone,
            emergency_contact_relation: bundle.patient.emergencyContactRelation,
            address: bundle.patient.address || '',
            city: bundle.patient.city || '',
            is_organ_donor: bundle.patient.isOrganDonor
          },
          { onConflict: 'medical_id' }
        );
    } catch {
      // Fall through to Vercel /api/sync
    }
  }

  try {
    const res = await fetch('/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bundle)
    });
    if (!res.ok) return false;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return false;
    const data = await res.json();
    cachedCloudStatus = { checked: true, cloudConfigured: Boolean(data?.cloudConfigured) };
    return Boolean(data?.saved);
  } catch {
    return false;
  }
}

export async function fetchPatientBundleFromCloud(
  medicalId: string
): Promise<CloudPatientBundle | null> {
  const cleanId = (medicalId || '').trim().toUpperCase();
  if (!cleanId) return null;

  try {
    const res = await fetch(`/api/sync?medicalId=${encodeURIComponent(cleanId)}`, {
      method: 'GET'
    });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return null;
    const data = await res.json();
    cachedCloudStatus = { checked: true, cloudConfigured: Boolean(data?.cloudConfigured) };
    if (data?.bundle?.patient?.medicalId) {
      return data.bundle as CloudPatientBundle;
    }
  } catch {
    // Offline or no serverless endpoint
  }

  if (isSupabaseConfigured && supabase) {
    try {
      const { data } = await supabase
        .from('patients')
        .select('*')
        .eq('medical_id', cleanId)
        .maybeSingle();
      if (data) {
        return {
          patient: {
            id: String(data.id),
            userId: String(data.user_id || `u-cloud-${cleanId}`),
            medicalId: data.medical_id,
            fullName: data.full_name || `Patient ${cleanId}`,
            email: data.email || `${cleanId.toLowerCase()}@mediconnect.cloud`,
            phone: data.phone || '',
            dateOfBirth: data.date_of_birth || '1995-01-01',
            gender: data.gender || 'Other',
            bloodGroup: data.blood_group || 'O+',
            city: data.city || '',
            address: data.address || '',
            emergencyContactName: data.emergency_contact_name || 'Emergency Contact',
            emergencyContactPhone: data.emergency_contact_phone || '',
            emergencyContactRelation: data.emergency_contact_relation || 'Family',
            isOrganDonor: Boolean(data.is_organ_donor),
            createdAt: data.created_at || new Date().toISOString()
          }
        };
      }
    } catch {
      return null;
    }
  }

  return null;
}
