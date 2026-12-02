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

export const INITIAL_USERS: User[] = [
  // Patients
  {
    id: 'u-pat-1',
    email: 'arjun.patel@example.com',
    fullName: 'Arjun Patel',
    phone: '+91 98765 43210',
    role: 'patient',
    createdAt: '2026-01-15T10:00:00Z',
  },
  {
    id: 'u-pat-2',
    email: 'priya.sharma@example.com',
    fullName: 'Priya Sharma',
    phone: '+91 98765 43211',
    role: 'patient',
    createdAt: '2026-02-10T10:00:00Z',
  },
  {
    id: 'u-pat-3',
    email: 'vikram.malhotra@example.com',
    fullName: 'Vikram Malhotra',
    phone: '+91 98765 43212',
    role: 'patient',
    createdAt: '2026-03-01T10:00:00Z',
  },
  {
    id: 'u-pat-4',
    email: 'ananya.reddy@example.com',
    fullName: 'Ananya Reddy',
    phone: '+91 98765 43213',
    role: 'patient',
    createdAt: '2026-03-12T10:00:00Z',
  },
  {
    id: 'u-pat-5',
    email: 'rajesh.gupta@example.com',
    fullName: 'Rajesh Gupta',
    phone: '+91 98765 43214',
    role: 'patient',
    createdAt: '2026-04-05T10:00:00Z',
  },
  // Doctors
  {
    id: 'u-doc-1',
    email: 'dr.verma@metroheart.org',
    fullName: 'Dr. Rajesh Verma',
    phone: '+91 98111 22334',
    role: 'doctor',
    createdAt: '2025-05-10T10:00:00Z',
  },
  {
    id: 'u-doc-2',
    email: 'dr.rao@apexhospital.org',
    fullName: 'Dr. Sunita Rao',
    phone: '+91 98222 33445',
    role: 'doctor',
    createdAt: '2025-07-20T10:00:00Z',
  },
  {
    id: 'u-doc-3',
    email: 'dr.desai@metroheart.org',
    fullName: 'Dr. Amit Desai',
    phone: '+91 98333 44556',
    role: 'doctor',
    createdAt: '2026-01-10T10:00:00Z',
  },
  {
    id: 'u-doc-4',
    email: 'dr.nair@apollohyd.org',
    fullName: 'Dr. Kavitha Nair',
    phone: '+91 98444 55667',
    role: 'doctor',
    createdAt: '2025-09-12T10:00:00Z',
  },
  {
    id: 'u-doc-5',
    email: 'dr.sen@aiims.edu.in',
    fullName: 'Dr. Vikramaditya Sen',
    phone: '+91 98555 66778',
    role: 'doctor',
    createdAt: '2025-04-01T10:00:00Z',
  },
  {
    id: 'u-doc-6',
    email: 'dr.kapoor@fortismemorial.org',
    fullName: 'Dr. Neha Kapoor',
    phone: '+91 98666 77889',
    role: 'doctor',
    createdAt: '2025-11-05T10:00:00Z',
  },
  {
    id: 'u-doc-7',
    email: 'dr.menon@manipalblr.org',
    fullName: 'Dr. Arvind Menon',
    phone: '+91 98777 88990',
    role: 'doctor',
    createdAt: '2025-08-19T10:00:00Z',
  },
  // Hospital Admins
  {
    id: 'u-adm-1',
    email: 'admin@metroheart.org',
    fullName: 'Metro Heart Admin Office',
    phone: '+91 11 4567 8900',
    role: 'hospital_admin',
    createdAt: '2024-01-01T10:00:00Z',
  },
  {
    id: 'u-adm-2',
    email: 'admin@apexhospital.org',
    fullName: 'Apex Super-Specialty Administration',
    phone: '+91 22 7654 3210',
    role: 'hospital_admin',
    createdAt: '2024-01-01T10:00:00Z',
  }
];

export const INITIAL_HOSPITALS: HospitalProfile[] = INDIA_HOSPITALS;

export const INITIAL_PATIENTS: PatientProfile[] = [
  {
    id: 'pat-1',
    userId: 'u-pat-1',
    medicalId: 'MC-2026-88412',
    fullName: 'Arjun Patel',
    email: 'arjun.patel@example.com',
    phone: '+91 98765 43210',
    dateOfBirth: '1985-06-14',
    gender: 'Male',
    bloodGroup: 'B+',
    address: 'Flat 402, Royal Palms, Connaught Place',
    city: 'New Delhi',
    emergencyContactName: 'Kavita Patel',
    emergencyContactPhone: '+91 98765 00001',
    emergencyContactRelation: 'Spouse',
    isOrganDonor: true,
    createdAt: '2026-01-15T10:00:00Z'
  },
  {
    id: 'pat-2',
    userId: 'u-pat-2',
    medicalId: 'MC-2026-31904',
    fullName: 'Priya Sharma',
    email: 'priya.sharma@example.com',
    phone: '+91 98765 43211',
    dateOfBirth: '1979-11-23',
    gender: 'Female',
    bloodGroup: 'O+',
    address: 'B-12, Green View Apartments, Powai',
    city: 'Mumbai',
    emergencyContactName: 'Rohan Sharma',
    emergencyContactPhone: '+91 98765 00002',
    emergencyContactRelation: 'Son',
    isOrganDonor: true,
    createdAt: '2026-02-10T10:00:00Z'
  },
  {
    id: 'pat-3',
    userId: 'u-pat-3',
    medicalId: 'MC-2026-75129',
    fullName: 'Vikram Malhotra',
    email: 'vikram.malhotra@example.com',
    phone: '+91 98765 43212',
    dateOfBirth: '1992-03-08',
    gender: 'Male',
    bloodGroup: 'A+',
    address: '154, Defence Colony',
    city: 'New Delhi',
    emergencyContactName: 'Neelam Malhotra',
    emergencyContactPhone: '+91 98765 00003',
    emergencyContactRelation: 'Mother',
    isOrganDonor: false,
    createdAt: '2026-03-01T10:00:00Z'
  },
  {
    id: 'pat-4',
    userId: 'u-pat-4',
    medicalId: 'MC-2026-44281',
    fullName: 'Ananya Reddy',
    email: 'ananya.reddy@example.com',
    phone: '+91 98765 43213',
    dateOfBirth: '1998-09-17',
    gender: 'Female',
    bloodGroup: 'AB+',
    address: 'Road No 36, Jubilee Hills',
    city: 'Hyderabad',
    emergencyContactName: 'Suresh Reddy',
    emergencyContactPhone: '+91 98765 00004',
    emergencyContactRelation: 'Father',
    isOrganDonor: true,
    createdAt: '2026-03-12T10:00:00Z'
  },
  {
    id: 'pat-5',
    userId: 'u-pat-5',
    medicalId: 'MC-2026-19385',
    fullName: 'Rajesh Gupta',
    email: 'rajesh.gupta@example.com',
    phone: '+91 98765 43214',
    dateOfBirth: '1962-01-30',
    gender: 'Male',
    bloodGroup: 'O-',
    address: 'Sector 9-C, Madhya Marg',
    city: 'Chandigarh',
    emergencyContactName: 'Sunil Gupta',
    emergencyContactPhone: '+91 98765 00005',
    emergencyContactRelation: 'Brother',
    isOrganDonor: false,
    createdAt: '2026-04-05T10:00:00Z'
  }
];

export const INITIAL_DOCTORS: DoctorProfile[] = [
  {
    id: 'doc-1',
    userId: 'u-doc-1',
    fullName: 'Dr. Rajesh Verma',
    email: 'dr.verma@metroheart.org',
    phone: '+91 98111 22334',
    medicalLicenseNumber: 'MCI-CARDIO-49210',
    specialization: 'Interventional Cardiology',
    primaryHospitalId: 'hosp-1',
    primaryHospitalName: 'Metro Heart & Multi-Specialty Hospital',
    qualification: 'MBBS, MD (Cardiology), FACC',
    yearsOfExperience: 14,
    isVerified: true,
    department: 'Cardiology',
    createdAt: '2025-05-10T10:00:00Z'
  },
  {
    id: 'doc-2',
    userId: 'u-doc-2',
    fullName: 'Dr. Sunita Rao',
    email: 'dr.rao@apexhospital.org',
    phone: '+91 98222 33445',
    medicalLicenseNumber: 'MCI-ENDO-38192',
    specialization: 'Endocrinology & Diabetology',
    primaryHospitalId: 'hosp-2',
    primaryHospitalName: 'Apex Super-Specialty Healthcare Institute',
    qualification: 'MBBS, MD, DM (Endocrinology)',
    yearsOfExperience: 11,
    isVerified: true,
    department: 'Endocrinology',
    createdAt: '2025-07-20T10:00:00Z'
  },
  {
    id: 'doc-3',
    userId: 'u-doc-3',
    fullName: 'Dr. Amit Desai',
    email: 'dr.desai@metroheart.org',
    phone: '+91 98333 44556',
    medicalLicenseNumber: 'MCI-ORTHO-77123',
    specialization: 'Orthopedic Surgery & Arthroplasty',
    primaryHospitalId: 'hosp-1',
    primaryHospitalName: 'Metro Heart & Multi-Specialty Hospital',
    qualification: 'MBBS, MS (Orthopedics)',
    yearsOfExperience: 8,
    isVerified: false, // Pending verification by Metro Heart Admin!
    department: 'Orthopedics',
    createdAt: '2026-01-10T10:00:00Z'
  },
  {
    id: 'doc-4',
    userId: 'u-doc-4',
    fullName: 'Dr. Kavitha Nair',
    email: 'dr.nair@apollohyd.org',
    phone: '+91 98444 55667',
    medicalLicenseNumber: 'MCI-NEURO-61204',
    specialization: 'Neurology & Stroke Medicine',
    primaryHospitalId: 'hosp-3',
    primaryHospitalName: 'Apollo Hospitals – Jubilee Hills',
    qualification: 'MBBS, MD, DM (Neurology)',
    yearsOfExperience: 12,
    isVerified: true,
    department: 'Neurology',
    createdAt: '2025-09-12T10:00:00Z'
  },
  {
    id: 'doc-5',
    userId: 'u-doc-5',
    fullName: 'Dr. Vikramaditya Sen',
    email: 'dr.sen@aiims.edu.in',
    phone: '+91 98555 66778',
    medicalLicenseNumber: 'MCI-MED-50381',
    specialization: 'Internal Medicine & Critical Care',
    primaryHospitalId: 'hosp-4',
    primaryHospitalName: 'AIIMS – All India Institute of Medical Sciences',
    qualification: 'MBBS, MD (General Medicine)',
    yearsOfExperience: 16,
    isVerified: true,
    department: 'Internal Medicine',
    createdAt: '2025-04-01T10:00:00Z'
  },
  {
    id: 'doc-6',
    userId: 'u-doc-6',
    fullName: 'Dr. Neha Kapoor',
    email: 'dr.kapoor@fortismemorial.org',
    phone: '+91 98666 77889',
    medicalLicenseNumber: 'MCI-ONCO-88320',
    specialization: 'Medical Oncology & Hematology',
    primaryHospitalId: 'hosp-5',
    primaryHospitalName: 'Fortis Memorial Research Institute',
    qualification: 'MBBS, MD, DM (Oncology)',
    yearsOfExperience: 10,
    isVerified: true,
    department: 'Oncology',
    createdAt: '2025-11-05T10:00:00Z'
  },
  {
    id: 'doc-7',
    userId: 'u-doc-7',
    fullName: 'Dr. Arvind Menon',
    email: 'dr.menon@manipalblr.org',
    phone: '+91 98777 88990',
    medicalLicenseNumber: 'MCI-PULMO-44912',
    specialization: 'Pulmonology & Sleep Medicine',
    primaryHospitalId: 'hosp-8',
    primaryHospitalName: 'Manipal Hospitals – Old Airport Road',
    qualification: 'MBBS, MD (Pulmonary Medicine)',
    yearsOfExperience: 9,
    isVerified: true,
    department: 'Pulmonology',
    createdAt: '2025-08-19T10:00:00Z'
  }
];

export const INITIAL_ALLERGIES: Allergy[] = [
  {
    id: 'alg-1',
    patientId: 'pat-1',
    allergen: 'Penicillin & Amoxicillin',
    allergyType: 'Drug',
    severity: 'High',
    reactionDescription: 'Severe anaphylaxis with acute hives, bronchospasm, and hypotension.',
    diagnosedDate: '2018-05-12'
  },
  {
    id: 'alg-2',
    patientId: 'pat-1',
    allergen: 'Sulfa Drugs (Sulfonamides)',
    allergyType: 'Drug',
    severity: 'Moderate',
    reactionDescription: 'Generalized pruritic maculopapular rash within 6 hours.',
    diagnosedDate: '2021-09-18'
  },
  {
    id: 'alg-3',
    patientId: 'pat-2',
    allergen: 'Aspirin & NSAIDs',
    allergyType: 'Drug',
    severity: 'High',
    reactionDescription: 'Bronchospasm, wheezing, and facial angioedema.',
    diagnosedDate: '2022-04-10'
  },
  {
    id: 'alg-4',
    patientId: 'pat-3',
    allergen: 'Dust Mites & Grass Pollen',
    allergyType: 'Environmental',
    severity: 'Moderate',
    reactionDescription: 'Allergic rhinitis, persistent sneezing, and mild wheeze.',
    diagnosedDate: '2019-11-04'
  }
];

export const INITIAL_CONDITIONS: MedicalCondition[] = [
  {
    id: 'con-1',
    patientId: 'pat-1',
    conditionName: 'Type 2 Diabetes Mellitus',
    status: 'Active',
    severity: 'Chronic',
    diagnosedDate: '2019-04-12',
    notes: 'Suboptimal glycemic control. Target HbA1c < 6.8%'
  },
  {
    id: 'con-2',
    patientId: 'pat-1',
    conditionName: 'Essential Hypertension (Stage 1)',
    status: 'Managed',
    severity: 'Chronic',
    diagnosedDate: '2021-08-05',
    notes: 'Well maintained with ARB therapy.'
  },
  {
    id: 'con-3',
    patientId: 'pat-2',
    conditionName: 'Coronary Artery Disease',
    status: 'Active',
    severity: 'Severe',
    diagnosedDate: '2023-02-18',
    notes: 'Single DES deployed in Mid-LAD. Good distal flow.'
  }
];

export const INITIAL_PERMISSIONS: AccessPermission[] = [
  {
    id: 'perm-1',
    patientId: 'pat-1',
    patientMedicalId: 'MC-2026-88412',
    patientName: 'Arjun Patel',
    doctorId: 'doc-1',
    doctorName: 'Dr. Rajesh Verma',
    hospitalId: 'hosp-1',
    hospitalName: 'Metro Heart & Multi-Specialty Hospital',
    permissionStatus: 'approved',
    accessType: 'permanent',
    grantedAt: '2026-10-01T09:00:00Z',
    requestReason: 'Primary cardiology care and annual cardiac reviews'
  },
  {
    id: 'perm-2',
    patientId: 'pat-1',
    patientMedicalId: 'MC-2026-88412',
    patientName: 'Arjun Patel',
    doctorId: 'doc-2',
    doctorName: 'Dr. Sunita Rao',
    hospitalId: 'hosp-2',
    hospitalName: 'Apex Super-Specialty Healthcare Institute',
    permissionStatus: 'approved',
    accessType: 'temporary',
    grantedAt: '2026-11-18T14:30:00Z',
    expiresAt: '2026-12-18T14:30:00Z',
    requestReason: 'Cross-hospital endocrinology review for diabetes management'
  },
  {
    id: 'perm-3',
    patientId: 'pat-2',
    patientMedicalId: 'MC-2026-31904',
    patientName: 'Priya Sharma',
    doctorId: 'doc-1',
    doctorName: 'Dr. Rajesh Verma',
    hospitalId: 'hosp-1',
    hospitalName: 'Metro Heart & Multi-Specialty Hospital',
    permissionStatus: 'approved',
    accessType: 'permanent',
    grantedAt: '2026-02-15T10:00:00Z',
    requestReason: 'Post-stent coronary follow-up'
  }
];

export const INITIAL_RECORDS: MedicalRecord[] = [
  {
    id: 'rec-1',
    patientId: 'pat-1',
    doctorId: 'doc-1',
    doctorName: 'Dr. Rajesh Verma',
    hospitalId: 'hosp-1',
    hospitalName: 'Metro Heart & Multi-Specialty Hospital',
    visitDate: '2026-10-15',
    department: 'Cardiology',
    visitType: 'OPD',
    chiefComplaint: 'Exertional chest tightness and mild palpitations on climbing stairs',
    diagnosis: 'Angina Pectoris (CCS Class II) with Controlled Hypertension',
    symptoms: 'Substernal pressure lasting 3-5 mins, relieved by rest. No diaphoresis or syncope.',
    clinicalNotes: 'Resting ECG shows normal sinus rhythm, HR 78 bpm. T wave flattening noted in leads V4-V6. 2D Echo demonstrates EF 60%, mild LV diastolic dysfunction (Grade I). No regional wall motion abnormality detected.',
    treatmentPlan: 'Maintain current Telmisartan 40mg. Add Metoprolol Succinate ER 25mg daily. Advised lifestyle modifications, lipid optimization, and stress echocardiography in 3 months.',
    vitals: {
      systolicBp: 134,
      diastolicBp: 86,
      heartRate: 78,
      temperatureC: 36.8,
      spo2Percent: 98,
      bloodSugarFasting: 138
    },
    createdAt: '2026-10-15T11:30:00Z'
  },
  {
    id: 'rec-2',
    patientId: 'pat-1',
    doctorId: 'doc-2',
    doctorName: 'Dr. Sunita Rao',
    hospitalId: 'hosp-2',
    hospitalName: 'Apex Super-Specialty Healthcare Institute',
    visitDate: '2026-11-20',
    department: 'Endocrinology',
    visitType: 'Follow-up',
    chiefComplaint: 'Quarterly diabetic review, persistently elevated fasting blood sugars',
    diagnosis: 'Type 2 Diabetes Mellitus with Suboptimal Glycemic Control',
    symptoms: 'Mild afternoon fatigue, occasional nocturia (1-2 times/night).',
    clinicalNotes: 'Reviewed recent multi-hospital medical profile via MediConnect. Blood work reveals HbA1c 7.4%, Fasting Glucose 148 mg/dL. Renal profile within normal limits (Serum Creatinine 0.9 mg/dL, eGFR > 90). Penicillin allergy flagged - avoid beta-lactam antibiotics.',
    treatmentPlan: 'Increased Metformin ER to 1000mg twice daily with meals. Added Empagliflozin 10mg once daily in morning. Advised daily 30-minute aerobic walk and dietary carbohydrate reduction. Re-evaluate HbA1c in 12 weeks.',
    vitals: {
      systolicBp: 128,
      diastolicBp: 82,
      heartRate: 72,
      temperatureC: 36.6,
      spo2Percent: 99,
      bloodSugarFasting: 148
    },
    createdAt: '2026-11-20T15:00:00Z'
  },
  {
    id: 'rec-3',
    patientId: 'pat-2',
    doctorId: 'doc-1',
    doctorName: 'Dr. Rajesh Verma',
    hospitalId: 'hosp-1',
    hospitalName: 'Metro Heart & Multi-Specialty Hospital',
    visitDate: '2026-09-10',
    department: 'Cardiology',
    visitType: 'Follow-up',
    chiefComplaint: 'Post-angioplasty 6-month routine cardiology surveillance',
    diagnosis: 'Coronary Artery Disease Status Post LAD Stenting (Stable)',
    symptoms: 'Asymptomatic. Able to walk 4 km briskly without shortness of breath or angina.',
    clinicalNotes: 'Cardiovascular examination normal. S1, S2 present, no murmurs. ECG shows normal sinus rhythm. Patient tolerates Clopidogrel and Rosuvastatin well. Severe Aspirin allergy noted in profile.',
    treatmentPlan: 'Continue dual antiplatelet regimen with Clopidogrel 75mg. Continue Rosuvastatin 20mg at bedtime. Follow-up in 6 months.',
    vitals: {
      systolicBp: 122,
      diastolicBp: 78,
      heartRate: 68,
      temperatureC: 36.7,
      spo2Percent: 99
    },
    createdAt: '2026-09-10T10:15:00Z'
  }
];

export const INITIAL_PRESCRIPTIONS: Prescription[] = [
  {
    id: 'rx-1',
    recordId: 'rec-1',
    patientId: 'pat-1',
    doctorId: 'doc-1',
    doctorName: 'Dr. Rajesh Verma',
    hospitalId: 'hosp-1',
    hospitalName: 'Metro Heart & Multi-Specialty Hospital',
    medicationName: 'Telmisartan Tablets IP',
    dosage: '40 mg',
    frequency: 'Once daily (Morning)',
    durationDays: 90,
    instructions: 'Take 30 minutes before breakfast with water. Monitor blood pressure weekly.',
    isActive: true,
    prescribedDate: '2026-10-15'
  },
  {
    id: 'rx-2',
    recordId: 'rec-1',
    patientId: 'pat-1',
    doctorId: 'doc-1',
    doctorName: 'Dr. Rajesh Verma',
    hospitalId: 'hosp-1',
    hospitalName: 'Metro Heart & Multi-Specialty Hospital',
    medicationName: 'Metoprolol Succinate Extended-Release',
    dosage: '25 mg',
    frequency: 'Once daily (Evening)',
    durationDays: 90,
    instructions: 'Do not chew or crush. Take after evening meal.',
    isActive: true,
    prescribedDate: '2026-10-15'
  },
  {
    id: 'rx-3',
    recordId: 'rec-2',
    patientId: 'pat-1',
    doctorId: 'doc-2',
    doctorName: 'Dr. Sunita Rao',
    hospitalId: 'hosp-2',
    hospitalName: 'Apex Super-Specialty Healthcare Institute',
    medicationName: 'Metformin Hydrochloride ER',
    dosage: '1000 mg',
    frequency: 'Twice daily with meals',
    durationDays: 60,
    instructions: 'Take with breakfast and dinner to prevent gastrointestinal upset.',
    isActive: true,
    prescribedDate: '2026-11-20'
  },
  {
    id: 'rx-4',
    recordId: 'rec-2',
    patientId: 'pat-1',
    doctorId: 'doc-2',
    doctorName: 'Dr. Sunita Rao',
    hospitalId: 'hosp-2',
    hospitalName: 'Apex Super-Specialty Healthcare Institute',
    medicationName: 'Empagliflozin Tablets',
    dosage: '10 mg',
    frequency: 'Once daily (Morning)',
    durationDays: 60,
    instructions: 'Drink at least 2.5 litres of water daily to prevent dehydration.',
    isActive: true,
    prescribedDate: '2026-11-20'
  },
  {
    id: 'rx-5',
    recordId: 'rec-3',
    patientId: 'pat-2',
    doctorId: 'doc-1',
    doctorName: 'Dr. Rajesh Verma',
    hospitalId: 'hosp-1',
    hospitalName: 'Metro Heart & Multi-Specialty Hospital',
    medicationName: 'Clopidogrel',
    dosage: '75 mg',
    frequency: 'Once daily (Morning)',
    durationDays: 180,
    instructions: 'Crucial post-stent medication. Do not discontinue without consulting cardiologist.',
    isActive: true,
    prescribedDate: '2026-09-10'
  }
];

export const INITIAL_LABS: LabReport[] = [
  {
    id: 'lab-1',
    recordId: 'rec-2',
    patientId: 'pat-1',
    hospitalId: 'hosp-2',
    hospitalName: 'Apex Super-Specialty Healthcare Institute',
    testName: 'Glycated Hemoglobin (HbA1c)',
    category: 'Blood Test',
    testDate: '2026-11-19',
    resultSummary: '7.4% - Indicates moderate diabetic control requiring treatment intensification',
    isAbnormal: true,
    normalRange: '< 5.7% Normal, 5.7-6.4% Prediabetes, ≥ 6.5% Diabetes',
    unit: '%',
    ocrExtractedText: `[APEX PATHOLOGY LABORATORY]
Patient: Arjun Patel | ID: MC-2026-88412
Date: 19-Nov-2026
Test: HbA1c (HPLC Method)
Result: 7.4 % (High)
Biological Reference Interval:
Normal: < 5.7 %
Good Control: 6.0 - 7.0 %
Suboptimal: 7.0 - 8.0 %
High: > 8.0 %
Signed by: Dr. K. Mehta (Pathologist)`
  },
  {
    id: 'lab-2',
    recordId: 'rec-2',
    patientId: 'pat-1',
    hospitalId: 'hosp-2',
    hospitalName: 'Apex Super-Specialty Healthcare Institute',
    testName: 'Fasting Plasma Glucose',
    category: 'Blood Test',
    testDate: '2026-11-19',
    resultSummary: '148 mg/dL - Elevated fasting level',
    isAbnormal: true,
    normalRange: '70 - 99 mg/dL',
    unit: 'mg/dL',
    ocrExtractedText: `Fasting Blood Sugar: 148 mg/dL (Reference: 70 - 99 mg/dL)
Status: Impaired fasting glucose / Diabetic range`
  },
  {
    id: 'lab-3',
    recordId: 'rec-1',
    patientId: 'pat-1',
    hospitalId: 'hosp-1',
    hospitalName: 'Metro Heart & Multi-Specialty Hospital',
    testName: '12-Lead Electrocardiogram (ECG)',
    category: 'Cardiology',
    testDate: '2026-10-14',
    resultSummary: 'Normal sinus rhythm, HR 78 bpm. Mild non-specific T wave flattening in V4-V6.',
    isAbnormal: false,
    normalRange: 'Normal Sinus Rhythm',
    unit: 'Lead trace',
    ocrExtractedText: `METRO CARDIOLOGY DIAGNOSTICS
Resting ECG 12-Lead
Rate: 78 bpm | PR Interval: 148 ms | QRS: 84 ms | QTc: 412 ms
Diagnosis: Normal Sinus Rhythm, non-specific anterior ST-T alterations.`
  },
  {
    id: 'lab-4',
    recordId: 'rec-1',
    patientId: 'pat-1',
    hospitalId: 'hosp-1',
    hospitalName: 'Metro Heart & Multi-Specialty Hospital',
    testName: 'Comprehensive Lipid Profile',
    category: 'Cardiology',
    testDate: '2026-10-14',
    resultSummary: 'Total Cholesterol: 184 mg/dL | LDL: 98 mg/dL | HDL: 46 mg/dL | Triglycerides: 172 mg/dL',
    isAbnormal: false,
    normalRange: 'Total < 200, LDL < 100, HDL > 40',
    unit: 'mg/dL',
    ocrExtractedText: `LIPID PROFILE REPORT
Total Cholesterol: 184 mg/dL (Desirable: < 200)
HDL Cholesterol: 46 mg/dL (Normal: > 40)
LDL Cholesterol: 98 mg/dL (Target for CAD: < 100)
Triglycerides: 172 mg/dL (Borderline High: 150-199)`
  }
];

export const INITIAL_AUDIT_LOGS: AuditLog[] = [
  {
    id: 'aud-1',
    patientId: 'pat-1',
    patientName: 'Arjun Patel',
    patientMedicalId: 'MC-2026-88412',
    accessorUserId: 'u-doc-1',
    accessorName: 'Dr. Rajesh Verma',
    accessorRole: 'doctor',
    doctorName: 'Dr. Rajesh Verma',
    hospitalName: 'Metro Heart & Multi-Specialty Hospital',
    action: 'SEARCH_RECORD',
    accessType: 'AUTHORIZED_DOCTOR',
    justification: 'Outpatient cardiology consultation & ECG review',
    timestamp: '2026-10-15T11:20:00Z'
  },
  {
    id: 'aud-2',
    patientId: 'pat-1',
    patientName: 'Arjun Patel',
    patientMedicalId: 'MC-2026-88412',
    accessorUserId: 'u-doc-2',
    accessorName: 'Dr. Sunita Rao',
    accessorRole: 'doctor',
    doctorName: 'Dr. Sunita Rao',
    hospitalName: 'Apex Super-Specialty Healthcare Institute',
    action: 'VIEW_FULL_HISTORY',
    accessType: 'AUTHORIZED_DOCTOR',
    justification: 'Diabetic metabolic review and cross-hospital cardiology check',
    timestamp: '2026-11-20T14:45:00Z'
  },
  {
    id: 'aud-3',
    patientId: 'pat-1',
    patientName: 'Arjun Patel',
    patientMedicalId: 'MC-2026-88412',
    accessorUserId: 'u-pat-1',
    accessorName: 'Arjun Patel',
    accessorRole: 'patient',
    action: 'GRANT_ACCESS',
    accessType: 'PATIENT_SELF',
    justification: 'Patient approved 30-day cross-hospital access to Dr. Sunita Rao at Apex Institute',
    timestamp: '2026-11-18T14:30:00Z'
  }
];

export const INITIAL_APPOINTMENTS: Appointment[] = [
  {
    id: 'apt-1',
    patientId: 'pat-1',
    patientMedicalId: 'MC-2026-88412',
    patientName: 'Arjun Patel',
    doctorId: 'doc-1',
    doctorName: 'Dr. Rajesh Verma',
    doctorSpecialization: 'Interventional Cardiology',
    hospitalId: 'hosp-1',
    hospitalName: 'Metro Heart & Multi-Specialty Hospital',
    hospitalCode: 'MC-HOSP-1001',
    department: 'Cardiology',
    appointmentDate: '2026-12-08',
    timeSlot: '10:30 AM',
    visitType: 'Follow-up',
    reason: 'Routine post-stent ECG & lipid panel review',
    status: 'confirmed',
    createdAt: '2026-12-01T10:00:00Z'
  },
  {
    id: 'apt-2',
    patientId: 'pat-1',
    patientMedicalId: 'MC-2026-88412',
    patientName: 'Arjun Patel',
    doctorId: 'doc-2',
    doctorName: 'Dr. Sunita Rao',
    doctorSpecialization: 'Endocrinology & Diabetes',
    hospitalId: 'hosp-2',
    hospitalName: 'Apex Super-Specialty Healthcare Institute',
    hospitalCode: 'MC-HOSP-1002',
    department: 'Endocrinology',
    appointmentDate: '2026-12-12',
    timeSlot: '04:00 PM',
    visitType: 'OPD',
    reason: 'HbA1c quarterly diabetes dosage evaluation',
    status: 'scheduled',
    createdAt: '2026-12-01T11:30:00Z'
  }
];
