export interface OCRScanResult {
  rawText: string;
  extractedFields: {
    testName?: string;
    category?: string;
    date?: string;
    resultValue?: string;
    referenceRange?: string;
    isAbnormal?: boolean;
    medicationsFound?: string[];
    observations?: string;
  };
}

export const scanMedicalDocument = async (
  file: File | string,
  sampleType: 'lab_report' | 'prescription' | 'discharge_summary' = 'lab_report'
): Promise<OCRScanResult> => {
  // Simulate optical character recognition processing time
  await new Promise(resolve => setTimeout(resolve, 1200));

  const fileName = typeof file === 'string' ? file : file.name;

  if (sampleType === 'prescription') {
    const rawText = `[HOSPITAL CLINICAL DISCHARGE & PRESCRIPTION]
Date: ${new Date().toLocaleDateString()}
Rx Medications:
1. Atorvastatin 20mg - 1 Tab at Bedtime (Duration: 30 days)
2. Ramipril 5mg - 1 Tab Morning after breakfast (Duration: 30 days)
3. Aspirin 75mg - 1 Tab Post lunch (Duration: 30 days)
Doctor Clinical Observation: Patient hemodynamically stable. Advised low saturated fat diet.
Signed: Chief Consultant`;

    return {
      rawText,
      extractedFields: {
        category: 'Prescription',
        date: new Date().toISOString().split('T')[0],
        medicationsFound: ['Atorvastatin 20mg', 'Ramipril 5mg', 'Aspirin 75mg'],
        observations: 'Patient hemodynamically stable. Advised low saturated fat diet.'
      }
    };
  }

  // Default: Lab report
  const rawText = `[ACCUMED DIAGNOSTICS & PATHOLOGY NETWORK]
Document Ref: ${fileName}
Scan Date: ${new Date().toLocaleDateString()}
Investigation: Complete Metabolic Panel & Renal Profile
Parameters:
• Serum Creatinine: 1.1 mg/dL (Ref: 0.7 - 1.2 mg/dL) [Normal]
• Blood Urea Nitrogen (BUN): 18 mg/dL (Ref: 7 - 20 mg/dL) [Normal]
• Serum Potassium: 4.4 mmol/L (Ref: 3.5 - 5.0 mmol/L) [Normal]
• eGFR: 88 mL/min/1.73m2 (Ref: > 60 mL/min) [Normal]
Interpretation: Renal function preserved with stable baseline biochemical profile.
Authorized Signatory: Dr. S. Nambiar (MD, Pathology)`;

  return {
    rawText,
    extractedFields: {
      testName: 'Complete Metabolic Panel & Renal Profile',
      category: 'Blood Test',
      date: new Date().toISOString().split('T')[0],
      resultValue: 'Serum Creatinine 1.1 mg/dL, BUN 18 mg/dL, Potassium 4.4 mmol/L',
      referenceRange: 'Creatinine: 0.7 - 1.2 mg/dL, BUN: 7 - 20 mg/dL',
      isAbnormal: false,
      observations: 'Renal function preserved with stable baseline biochemical profile.'
    }
  };
};
