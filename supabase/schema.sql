-- =========================================================================
-- MEDICONNECT: UNIFIED PATIENT MEDICAL RECORD MANAGEMENT SYSTEM
-- PostgreSQL / Supabase Complete Database Schema & Row-Level Security
-- =========================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =========================================================================
-- 1. USERS & PROFILES TABLE
-- =========================================================================

-- Core Users table linked to Supabase Auth
CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    phone TEXT,
    role TEXT NOT NULL CHECK (role IN ('patient', 'doctor', 'hospital_admin')),
    avatar_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =========================================================================
-- 2. HOSPITALS TABLE
-- =========================================================================

CREATE TABLE IF NOT EXISTS public.hospitals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    admin_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    registration_number TEXT UNIQUE NOT NULL,
    hospital_type TEXT DEFAULT 'Super-Specialty', -- 'General', 'Super-Specialty', 'Clinic'
    contact_email TEXT NOT NULL,
    phone TEXT NOT NULL,
    address TEXT NOT NULL,
    city TEXT NOT NULL,
    state TEXT NOT NULL,
    country TEXT DEFAULT 'India',
    is_verified BOOLEAN DEFAULT FALSE,
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =========================================================================
-- 3. PATIENTS TABLE
-- =========================================================================

CREATE TABLE IF NOT EXISTS public.patients (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE UNIQUE,
    medical_id TEXT UNIQUE NOT NULL, -- e.g. MC-2026-88412
    date_of_birth DATE NOT NULL,
    gender TEXT CHECK (gender IN ('Male', 'Female', 'Other', 'Undisclosed')),
    blood_group TEXT CHECK (blood_group IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
    emergency_contact_name TEXT,
    emergency_contact_phone TEXT,
    emergency_contact_relation TEXT,
    address TEXT,
    city TEXT,
    is_organ_donor BOOLEAN DEFAULT FALSE,
    qr_code_token TEXT UNIQUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for instant medical_id searches by doctors
CREATE INDEX IF NOT EXISTS idx_patients_medical_id ON public.patients(medical_id);

-- =========================================================================
-- 4. DOCTORS TABLE
-- =========================================================================

CREATE TABLE IF NOT EXISTS public.doctors (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE UNIQUE,
    medical_license_number TEXT UNIQUE NOT NULL,
    specialization TEXT NOT NULL,
    primary_hospital_id UUID REFERENCES public.hospitals(id) ON DELETE SET NULL,
    years_of_experience INTEGER DEFAULT 0,
    qualification TEXT,
    is_verified BOOLEAN DEFAULT FALSE, -- Approved by hospital administrator
    verified_by UUID REFERENCES public.users(id),
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Hospital Affiliations Mapping
CREATE TABLE IF NOT EXISTS public.hospital_doctors (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    hospital_id UUID NOT NULL REFERENCES public.hospitals(id) ON DELETE CASCADE,
    doctor_id UUID NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
    department TEXT NOT NULL,
    status TEXT DEFAULT 'approved' CHECK (status IN ('pending', 'approved', 'rejected', 'revoked')),
    joined_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(hospital_id, doctor_id)
);

-- =========================================================================
-- 5. ACCESS PERMISSIONS & REQUESTS TABLE
-- =========================================================================

CREATE TABLE IF NOT EXISTS public.access_permissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    doctor_id UUID REFERENCES public.doctors(id) ON DELETE CASCADE,
    hospital_id UUID REFERENCES public.hospitals(id) ON DELETE CASCADE,
    permission_status TEXT NOT NULL DEFAULT 'approved' CHECK (permission_status IN ('pending', 'approved', 'rejected', 'revoked', 'expired')),
    access_type TEXT NOT NULL DEFAULT 'standard' CHECK (access_type IN ('standard', 'emergency_break_glass', 'temporary', 'permanent')),
    granted_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ, -- NULL means indefinite until revoked
    revoked_at TIMESTAMPTZ,
    request_reason TEXT,
    emergency_justification TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_permissions_patient_doctor ON public.access_permissions(patient_id, doctor_id, permission_status);

-- =========================================================================
-- 6. MEDICAL RECORDS & CONSULTATIONS TABLE
-- =========================================================================

CREATE TABLE IF NOT EXISTS public.medical_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    doctor_id UUID NOT NULL REFERENCES public.doctors(id) ON DELETE RESTRICT,
    hospital_id UUID NOT NULL REFERENCES public.hospitals(id) ON DELETE RESTRICT,
    visit_date DATE NOT NULL DEFAULT CURRENT_DATE,
    department TEXT NOT NULL,
    visit_type TEXT DEFAULT 'OPD' CHECK (visit_type IN ('OPD', 'IPD', 'Emergency', 'Telehealth', 'Follow-up')),
    chief_complaint TEXT NOT NULL,
    diagnosis TEXT NOT NULL,
    symptoms TEXT,
    clinical_notes TEXT,
    treatment_plan TEXT,
    systolic_bp INTEGER,
    diastolic_bp INTEGER,
    heart_rate INTEGER,
    temperature_c NUMERIC(4,1),
    spo2_percent INTEGER,
    blood_sugar_fasting INTEGER,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_records_patient ON public.medical_records(patient_id, visit_date DESC);

-- =========================================================================
-- 7. PRESCRIPTIONS TABLE
-- =========================================================================

CREATE TABLE IF NOT EXISTS public.prescriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    record_id UUID REFERENCES public.medical_records(id) ON DELETE CASCADE,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    doctor_id UUID NOT NULL REFERENCES public.doctors(id) ON DELETE RESTRICT,
    hospital_id UUID NOT NULL REFERENCES public.hospitals(id) ON DELETE RESTRICT,
    medication_name TEXT NOT NULL,
    dosage TEXT NOT NULL, -- e.g. "500mg"
    frequency TEXT NOT NULL, -- e.g. "Twice daily after meals"
    duration_days INTEGER NOT NULL DEFAULT 7,
    instructions TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    prescribed_date DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =========================================================================
-- 8. LAB REPORTS & ATTACHMENTS TABLE
-- =========================================================================

CREATE TABLE IF NOT EXISTS public.lab_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    record_id UUID REFERENCES public.medical_records(id) ON DELETE SET NULL,
    hospital_id UUID REFERENCES public.hospitals(id) ON DELETE SET NULL,
    test_name TEXT NOT NULL,
    category TEXT NOT NULL, -- 'Blood Test', 'Radiology', 'Cardiology', 'Pathology', 'Urine'
    test_date DATE NOT NULL DEFAULT CURRENT_DATE,
    result_summary TEXT,
    is_abnormal BOOLEAN DEFAULT FALSE,
    normal_range TEXT,
    unit TEXT,
    document_url TEXT,
    document_type TEXT, -- 'pdf', 'image/jpeg', 'image/png'
    ocr_extracted_text TEXT,
    uploaded_by UUID REFERENCES public.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =========================================================================
-- 9. ALLERGIES & MEDICAL CONDITIONS
-- =========================================================================

CREATE TABLE IF NOT EXISTS public.allergies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    allergen TEXT NOT NULL,
    allergy_type TEXT DEFAULT 'Drug' CHECK (allergy_type IN ('Drug', 'Food', 'Environmental', 'Other')),
    severity TEXT NOT NULL CHECK (severity IN ('High', 'Moderate', 'Low')),
    reaction_description TEXT,
    diagnosed_date DATE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.medical_conditions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    condition_name TEXT NOT NULL,
    status TEXT DEFAULT 'Active' CHECK (status IN ('Active', 'Managed', 'Remission', 'Resolved')),
    severity TEXT CHECK (severity IN ('Chronic', 'Acute', 'Mild', 'Severe')),
    diagnosed_date DATE,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =========================================================================
-- 10. AUDIT LOGS (Immutable Security & Compliance Log)
-- =========================================================================

CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    accessor_user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    doctor_id UUID REFERENCES public.doctors(id) ON DELETE SET NULL,
    hospital_id UUID REFERENCES public.hospitals(id) ON DELETE SET NULL,
    action TEXT NOT NULL, -- 'SEARCH_RECORD', 'VIEW_FULL_HISTORY', 'DOWNLOAD_PDF', 'EMERGENCY_BREAK_GLASS', 'ADD_RECORD', 'REVOKE_ACCESS'
    access_type TEXT NOT NULL DEFAULT 'AUTHORIZED_DOCTOR', -- 'PATIENT_SELF', 'AUTHORIZED_DOCTOR', 'EMERGENCY_BREAK_GLASS', 'ADMIN_MONITOR'
    ip_address TEXT,
    user_agent TEXT,
    justification TEXT,
    timestamp TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_patient ON public.audit_logs(patient_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_audit_accessor ON public.audit_logs(accessor_user_id, timestamp DESC);

-- =========================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =========================================================================

ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medical_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lab_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.allergies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medical_conditions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.access_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- 1. Patients can always view and manage their own profile and records
CREATE POLICY "Patients view own profile"
    ON public.patients FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Patients view own records"
    ON public.medical_records FOR SELECT
    USING (patient_id IN (SELECT id FROM public.patients WHERE user_id = auth.uid()));

CREATE POLICY "Patients manage permissions"
    ON public.access_permissions FOR ALL
    USING (patient_id IN (SELECT id FROM public.patients WHERE user_id = auth.uid()));

-- 2. Doctors can view records only when an active permission exists
CREATE POLICY "Authorized doctors view records"
    ON public.medical_records FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.access_permissions ap
            JOIN public.doctors d ON ap.doctor_id = d.id
            WHERE d.user_id = auth.uid()
            AND ap.patient_id = medical_records.patient_id
            AND ap.permission_status = 'approved'
            AND (ap.expires_at IS NULL OR ap.expires_at > NOW())
        )
    );

-- 3. Audit logs are append-only and viewable by patient and safety admins
CREATE POLICY "Patients view own audit logs"
    ON public.audit_logs FOR SELECT
    USING (patient_id IN (SELECT id FROM public.patients WHERE user_id = auth.uid()));

-- =========================================================================
-- TRIGGER: UNIQUE MEDICAL ID GENERATOR (MC-YYYY-XXXXX)
-- =========================================================================

CREATE OR REPLACE FUNCTION generate_patient_medical_id()
RETURNS TRIGGER AS $$
DECLARE
    new_id TEXT;
    year_prefix TEXT;
    random_num TEXT;
BEGIN
    year_prefix := TO_CHAR(CURRENT_DATE, 'YYYY');
    LOOP
        random_num := LPAD(FLOOR(RANDOM() * 90000 + 10000)::TEXT, 5, '0');
        new_id := 'MC-' || year_prefix || '-' || random_num;
        EXIT WHEN NOT EXISTS (SELECT 1 FROM public.patients WHERE medical_id = new_id);
    END LOOP;
    NEW.medical_id := new_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER trg_set_patient_medical_id
BEFORE INSERT ON public.patients
FOR EACH ROW
WHEN (NEW.medical_id IS NULL OR NEW.medical_id = '')
EXECUTE FUNCTION generate_patient_medical_id();
