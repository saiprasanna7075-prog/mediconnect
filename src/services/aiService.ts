import { MedicalRecord, Prescription, LabReport, Allergy, MedicalCondition, PatientProfile } from '../types';

export interface AISummaryResult {
  patientOverview: string;
  keyDiagnoses: string[];
  activeMedications: string[];
  criticalAllergies: string[];
  abnormalLabAlerts: string[];
  clinicalTrajectory: string;
  riskFactors: string[];
  hospitalsConsulted: string[];
  generatedAt: string;
}

export const generateAIMedicalSummary = async (
  patient: PatientProfile,
  records: MedicalRecord[],
  prescriptions: Prescription[],
  labs: LabReport[],
  allergies: Allergy[],
  conditions: MedicalCondition[]
): Promise<AISummaryResult> => {
  // Simulate AI latency for realistic UX
  await new Promise(resolve => setTimeout(resolve, 800));

  const hospitalNames = Array.from(new Set(records.map(r => r.hospitalName)));
  
  // Extract critical allergy alerts
  const criticalAllergies = allergies.map(
    a => `${a.allergen} [Severity: ${a.severity}] - Reaction: ${a.reactionDescription}`
  );

  // Extract key active conditions
  const keyDiagnoses = conditions
    .filter(c => c.status === 'Active' || c.severity === 'Severe' || c.severity === 'Chronic')
    .map(c => `${c.conditionName} (${c.severity}, diagnosed: ${c.diagnosedDate})`);

  // Extract active medications
  const activeMedications = prescriptions
    .filter(p => p.isActive)
    .map(p => `${p.medicationName} (${p.dosage}) - ${p.frequency}`);

  // Flag abnormal labs
  const abnormalLabAlerts = labs
    .filter(l => l.isAbnormal)
    .map(l => `${l.testName}: ${l.resultSummary} (Ref: ${l.normalRange})`);

  // Determine chronological trajectory across hospitals
  let trajectory = '';
  if (records.length === 0) {
    trajectory = 'No previous clinical consultation records available on MediConnect network.';
  } else {
    const sorted = [...records].sort((a, b) => new Date(a.visitDate).getTime() - new Date(b.visitDate).getTime());
    const firstVisit = sorted[0];
    const lastVisit = sorted[sorted.length - 1];

    if (sorted.length === 1) {
      trajectory = `Initial encounter on ${firstVisit.visitDate} at ${firstVisit.hospitalName} under ${firstVisit.department} for "${firstVisit.chiefComplaint}". Primary diagnosis: ${firstVisit.diagnosis}.`;
    } else {
      trajectory = `Patient started care pathway on ${firstVisit.visitDate} at ${firstVisit.hospitalName} (${firstVisit.diagnosis}), with subsequent specialized cross-consultation at ${lastVisit.hospitalName} on ${lastVisit.visitDate} for ${lastVisit.diagnosis}. Overall treatment shows integrated multi-specialty care with regular monitoring.`;
    }
  }

  // Calculate clinical risk factors
  const riskFactors: string[] = [];
  if (allergies.some(a => a.severity === 'High')) {
    riskFactors.push('High-risk drug allergy on file (strictly review contraindications prior to prescribing).');
  }
  if (labs.some(l => l.isAbnormal && l.testName.toLowerCase().includes('hba1c'))) {
    riskFactors.push('Elevated Glycated Hemoglobin indicates sub-optimal glycemic control.');
  }
  if (conditions.some(c => c.conditionName.toLowerCase().includes('hypertension') || c.conditionName.toLowerCase().includes('heart'))) {
    riskFactors.push('Cardiovascular comorbidity requiring periodic hemodynamics surveillance.');
  }

  const patientOverview = `${patient.fullName} (${patient.gender}, age ${calculateAge(patient.dateOfBirth)}, Blood Group ${patient.bloodGroup}) with a medical identity recorded across ${hospitalNames.length || 1} network hospital(s). Managing ${conditions.length} documented condition(s) and currently prescribed ${activeMedications.length} active medication(s).`;

  return {
    patientOverview,
    keyDiagnoses: keyDiagnoses.length > 0 ? keyDiagnoses : ['No severe chronic conditions recorded'],
    activeMedications: activeMedications.length > 0 ? activeMedications : ['No active prescriptions recorded'],
    criticalAllergies: criticalAllergies.length > 0 ? criticalAllergies : ['No known drug or environmental allergies recorded'],
    abnormalLabAlerts: abnormalLabAlerts.length > 0 ? abnormalLabAlerts : ['All recent laboratory parameters within normal range'],
    clinicalTrajectory: trajectory,
    riskFactors: riskFactors.length > 0 ? riskFactors : ['Standard clinical vigilance'],
    hospitalsConsulted: hospitalNames,
    generatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  };
};

function calculateAge(dobString: string): number {
  const birthDate = new Date(dobString);
  const diff = Date.now() - birthDate.getTime();
  const ageDate = new Date(diff);
  return Math.abs(ageDate.getUTCFullYear() - 1970);
}
