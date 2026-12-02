-- =========================================================================
-- MEDICONNECT: REALISTIC FICTIONAL SEED DATA FOR TESTING
-- 5 Patients, 3 Doctors, 2 Accredited Hospitals, Complete Medical Records
-- =========================================================================

-- Clean existing data in public tables
TRUNCATE TABLE public.audit_logs CASCADE;
TRUNCATE TABLE public.lab_reports CASCADE;
TRUNCATE TABLE public.prescriptions CASCADE;
TRUNCATE TABLE public.medical_records CASCADE;
TRUNCATE TABLE public.allergies CASCADE;
TRUNCATE TABLE public.medical_conditions CASCADE;
TRUNCATE TABLE public.access_permissions CASCADE;
TRUNCATE TABLE public.hospital_doctors CASCADE;
TRUNCATE TABLE public.doctors CASCADE;
TRUNCATE TABLE public.patients CASCADE;
TRUNCATE TABLE public.hospitals CASCADE;
TRUNCATE TABLE public.users CASCADE;

-- Insert Mock Users
INSERT INTO public.users (id, email, full_name, phone, role) VALUES
-- Patients
('a1111111-1111-1111-1111-111111111111', 'arjun.patel@example.com', 'Arjun Patel', '+91 98765 43210', 'patient'),
('a2222222-2222-2222-2222-222222222222', 'priya.sharma@example.com', 'Priya Sharma', '+91 98765 43211', 'patient'),
('a3333333-3333-3333-3333-333333333333', 'vikram.malhotra@example.com', 'Vikram Malhotra', '+91 98765 43212', 'patient'),
('a4444444-4444-4444-4444-444444444444', 'ananya.reddy@example.com', 'Ananya Reddy', '+91 98765 43213', 'patient'),
('a5555555-5555-5555-5555-555555555555', 'rajesh.gupta@example.com', 'Rajesh Gupta', '+91 98765 43214', 'patient'),
-- Doctors
('b1111111-1111-1111-1111-111111111111', 'dr.verma@metroheart.org', 'Dr. Rajesh Verma', '+91 98111 22334', 'doctor'),
('b2222222-2222-2222-2222-222222222222', 'dr.rao@apexhospital.org', 'Dr. Sunita Rao', '+91 98222 33445', 'doctor'),
('b3333333-3333-3333-3333-333333333333', 'dr.desai@metroheart.org', 'Dr. Amit Desai', '+91 98333 44556', 'doctor'),
-- Hospital Admins
('c1111111-1111-1111-1111-111111111111', 'admin@metroheart.org', 'Metro Heart Administrator', '+91 11 4567 8900', 'hospital_admin'),
('c2222222-2222-2222-2222-222222222222', 'admin@apexhospital.org', 'Apex Super-Specialty Admin', '+91 22 7654 3210', 'hospital_admin');

-- Insert Hospitals
INSERT INTO public.hospitals (id, admin_id, name, registration_number, hospital_type, contact_email, phone, address, city, state, is_verified) VALUES
('h1111111-1111-1111-1111-111111111111', 'c1111111-1111-1111-1111-111111111111', 'Metro Heart & Multi-Specialty Hospital', 'NABH-DEL-2024-089', 'Super-Specialty', 'info@metroheart.org', '+91 11 4567 8900', 'Sector 14, Institutional Area', 'New Delhi', 'Delhi', TRUE),
('h2222222-2222-2222-2222-222222222222', 'c2222222-2222-2222-2222-222222222222', 'Apex Super-Specialty Healthcare Institute', 'JCI-MUM-2023-412', 'Super-Specialty', 'contact@apexhospital.org', '+91 22 7654 3210', 'Bandra Kurla Complex, Bandra East', 'Mumbai', 'Maharashtra', TRUE);

-- Insert Patients with unique MC-2026 IDs
INSERT INTO public.patients (id, user_id, medical_id, date_of_birth, gender, blood_group, emergency_contact_name, emergency_contact_phone, emergency_contact_relation, city, is_organ_donor) VALUES
('p1111111-1111-1111-1111-111111111111', 'a1111111-1111-1111-1111-111111111111', 'MC-2026-88412', '1985-06-14', 'Male', 'B+', 'Kavita Patel', '+91 98765 00001', 'Spouse', 'New Delhi', TRUE),
('p2222222-2222-2222-2222-222222222222', 'a2222222-2222-2222-2222-222222222222', 'MC-2026-31904', '1979-11-23', 'Female', 'O+', 'Rohan Sharma', '+91 98765 00002', 'Son', 'Mumbai', TRUE),
('p3333333-3333-3333-3333-333333333333', 'a3333333-3333-3333-3333-333333333333', 'MC-2026-75129', '1992-03-08', 'Male', 'A+', 'Neelam Malhotra', '+91 98765 00003', 'Mother', 'New Delhi', FALSE),
('p4444444-4444-4444-4444-444444444444', 'a4444444-4444-4444-4444-444444444444', 'MC-2026-44281', '1998-09-17', 'Female', 'AB+', 'Suresh Reddy', '+91 98765 00004', 'Father', 'Hyderabad', TRUE),
('p5555555-5555-5555-5555-555555555555', 'a5555555-5555-5555-5555-555555555555', 'MC-2026-19385', '1962-01-30', 'Male', 'O-', 'Sunil Gupta', '+91 98765 00005', 'Brother', 'Chandigarh', FALSE);

-- Insert Doctors
INSERT INTO public.doctors (id, user_id, medical_license_number, specialization, primary_hospital_id, years_of_experience, qualification, is_verified) VALUES
('d1111111-1111-1111-1111-111111111111', 'b1111111-1111-1111-1111-111111111111', 'MCI-CARDIO-49210', 'Interventional Cardiology', 'h1111111-1111-1111-1111-111111111111', 14, 'MBBS, MD (Cardiology), FACC', TRUE),
('d2222222-2222-2222-2222-222222222222', 'b2222222-2222-2222-2222-222222222222', 'MCI-ENDO-38192', 'Endocrinology & Diabetology', 'h2222222-2222-2222-2222-222222222222', 11, 'MBBS, MD, DM (Endocrinology)', TRUE),
('d3333333-3333-3333-3333-333333333333', 'b3333333-3333-3333-3333-333333333333', 'MCI-ORTHO-77123', 'Orthopedic Surgery & Joint Replacement', 'h1111111-1111-1111-1111-111111111111', 8, 'MBBS, MS (Orthopedics)', FALSE);

-- Doctor Affiliations
INSERT INTO public.hospital_doctors (hospital_id, doctor_id, department, status) VALUES
('h1111111-1111-1111-1111-111111111111', 'd1111111-1111-1111-1111-111111111111', 'Cardiology', 'approved'),
('h2222222-2222-2222-2222-222222222222', 'd2222222-2222-2222-2222-222222222222', 'Endocrinology', 'approved'),
('h1111111-1111-1111-1111-111111111111', 'd3333333-3333-3333-3333-333333333333', 'Orthopedics', 'pending');

-- Allergies for Arjun Patel (MC-2026-88412)
INSERT INTO public.allergies (patient_id, allergen, allergy_type, severity, reaction_description) VALUES
('p1111111-1111-1111-1111-111111111111', 'Penicillin & Amoxicillin', 'Drug', 'High', 'Anaphylactic reaction with acute hives, dyspnea, and laryngeal edema.'),
('p1111111-1111-1111-1111-111111111111', 'Sulfa Antibiotics', 'Drug', 'Moderate', 'Erythematous skin rash, pruritus within 4 hours of ingestion.'),
('p2222222-2222-2222-2222-222222222222', 'Aspirin / NSAIDs', 'Drug', 'High', 'Bronchospasm and facial swelling.'),
('p3333333-3333-3333-3333-333333333333', 'Dust Mites & Pollen', 'Environmental', 'Moderate', 'Bronchospasms and allergic rhinitis.');

-- Medical Conditions
INSERT INTO public.medical_conditions (patient_id, condition_name, status, severity, diagnosed_date, notes) VALUES
('p1111111-1111-1111-1111-111111111111', 'Type 2 Diabetes Mellitus', 'Active', 'Chronic', '2019-04-12', 'Managed with Metformin and dietary monitoring. Latest HbA1c 7.1%'),
('p1111111-1111-1111-1111-111111111111', 'Essential Hypertension (Stage 1)', 'Managed', 'Chronic', '2021-08-05', 'Controlled with Telmisartan 40mg once daily.'),
('p2222222-2222-2222-2222-222222222222', 'Coronary Artery Disease', 'Active', 'Severe', '2023-02-18', 'DES Stent placed in LAD at Metro Heart Hospital.');

-- Access Permissions (Arjun Patel grants access to Dr. Verma & Metro Heart)
INSERT INTO public.access_permissions (patient_id, doctor_id, hospital_id, permission_status, access_type, granted_at, expires_at) VALUES
('p1111111-1111-1111-1111-111111111111', 'd1111111-1111-1111-1111-111111111111', 'h1111111-1111-1111-1111-111111111111', 'approved', 'permanent', NOW() - INTERVAL '30 days', NULL),
('p1111111-1111-1111-1111-111111111111', 'd2222222-2222-2222-2222-222222222222', 'h2222222-2222-2222-2222-222222222222', 'approved', 'temporary', NOW() - INTERVAL '2 days', NOW() + INTERVAL '28 days');

-- Medical Records: Cross-hospital records for Arjun Patel
INSERT INTO public.medical_records (id, patient_id, doctor_id, hospital_id, visit_date, department, visit_type, chief_complaint, diagnosis, symptoms, clinical_notes, treatment_plan, systolic_bp, diastolic_bp, heart_rate, temperature_c, spo2_percent) VALUES
('m1111111-1111-1111-1111-111111111111', 'p1111111-1111-1111-1111-111111111111', 'd1111111-1111-1111-1111-111111111111', 'h1111111-1111-1111-1111-111111111111', '2026-10-15', 'Cardiology', 'OPD', 'Exertional chest discomfort and occasional palpitations', 'Mild Angina Pectoris & Controlled Hypertension', 'Shortness of breath on climbing 2 flights of stairs, mild dizziness', 'Resting ECG shows sinus rhythm with non-specific T wave flattening in V4-V6. 2D Echo shows EF 60% with mild LV diastolic dysfunction. No acute ischemic changes.', 'Continue Telmisartan. Added Metoprolol Succinate 25mg ER daily. Advised low-sodium Mediterranean diet and follow-up TMT in 3 months.', 134, 86, 78, 36.8, 98),
('m2222222-2222-2222-2222-222222222222', 'p1111111-1111-1111-1111-111111111111', 'd2222222-2222-2222-2222-222222222222', 'h2222222-2222-2222-2222-222222222222', '2026-11-20', 'Endocrinology', 'Follow-up', 'Routine diabetes quarterly review, elevated morning fasting sugars', 'Type 2 Diabetes with Suboptimal Glycemic Control', 'Mild fatigue, polyuria in evenings', 'Fasting blood sugar 148 mg/dL, HbA1c currently 7.4%. Serum creatinine 0.9 mg/dL (normal). Microalbuminuria negative.', 'Adjusted Metformin to 1000mg with breakfast and added Empagliflozin 10mg once morning. Emphasized lifestyle modification.', 128, 82, 72, 36.6, 99);

-- Prescriptions
INSERT INTO public.prescriptions (record_id, patient_id, doctor_id, hospital_id, medication_name, dosage, frequency, duration_days, instructions, is_active) VALUES
('m1111111-1111-1111-1111-111111111111', 'p1111111-1111-1111-1111-111111111111', 'd1111111-1111-1111-1111-111111111111', 'h1111111-1111-1111-1111-111111111111', 'Telmisartan', '40 mg', 'Once daily morning', 90, 'Take with water before breakfast', TRUE),
('m1111111-1111-1111-1111-111111111111', 'p1111111-1111-1111-1111-111111111111', 'd1111111-1111-1111-1111-111111111111', 'h1111111-1111-1111-1111-111111111111', 'Metoprolol Succinate ER', '25 mg', 'Once daily evening', 90, 'Do not crush or chew tablet', TRUE),
('m2222222-2222-2222-2222-222222222222', 'p1111111-1111-1111-1111-111111111111', 'd2222222-2222-2222-2222-222222222222', 'h2222222-2222-2222-2222-222222222222', 'Metformin HCl ER', '1000 mg', 'Twice daily with meals', 60, 'Take after meals to minimize GI distress', TRUE),
('m2222222-2222-2222-2222-222222222222', 'p1111111-1111-1111-1111-111111111111', 'd2222222-2222-2222-2222-222222222222', 'h2222222-2222-2222-2222-222222222222', 'Empagliflozin', '10 mg', 'Once daily morning', 60, 'Maintain adequate hydration throughout day', TRUE);

-- Lab Reports
INSERT INTO public.lab_reports (patient_id, record_id, hospital_id, test_name, category, test_date, result_summary, is_abnormal, normal_range, unit) VALUES
('p1111111-1111-1111-1111-111111111111', 'm2222222-2222-2222-2222-222222222222', 'h2222222-2222-2222-2222-222222222222', 'Glycated Hemoglobin (HbA1c)', 'Blood Test', '2026-11-19', '7.4%', TRUE, '< 5.7% Normal, 5.7-6.4% Prediabetes', '%'),
('p1111111-1111-1111-1111-111111111111', 'm2222222-2222-2222-2222-222222222222', 'h2222222-2222-2222-2222-222222222222', 'Fasting Blood Glucose', 'Blood Test', '2026-11-19', '148 mg/dL', TRUE, '70 - 99', 'mg/dL'),
('p1111111-1111-1111-1111-111111111111', 'm1111111-1111-1111-1111-111111111111', 'h1111111-1111-1111-1111-111111111111', 'Lipid Profile - Total Cholesterol', 'Cardiology', '2026-10-14', '186 mg/dL', FALSE, '< 200', 'mg/dL'),
('p1111111-1111-1111-1111-111111111111', 'm1111111-1111-1111-1111-111111111111', 'h1111111-1111-1111-1111-111111111111', '12-Lead Electrocardiogram (ECG)', 'Cardiology', '2026-10-14', 'Normal sinus rhythm, HR 76 bpm. No acute ST-T elevation.', FALSE, 'Normal Rhythm', 'N/A');

-- Audit Logs
INSERT INTO public.audit_logs (patient_id, accessor_user_id, doctor_id, hospital_id, action, access_type, justification, timestamp) VALUES
('p1111111-1111-1111-1111-111111111111', 'b1111111-1111-1111-1111-111111111111', 'd1111111-1111-1111-1111-111111111111', 'h1111111-1111-1111-1111-111111111111', 'SEARCH_RECORD', 'AUTHORIZED_DOCTOR', 'Cardiology follow-up evaluation and medication review', NOW() - INTERVAL '15 days'),
('p1111111-1111-1111-1111-111111111111', 'b2222222-2222-2222-2222-222222222222', 'd2222222-2222-2222-2222-222222222222', 'h2222222-2222-2222-2222-222222222222', 'VIEW_FULL_HISTORY', 'AUTHORIZED_DOCTOR', 'Endocrinology consultation for diabetes regimen review', NOW() - INTERVAL '3 days');
