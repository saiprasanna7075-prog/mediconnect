import jsPDF from 'jspdf';
import { PatientProfile, MedicalRecord, Prescription, Allergy, MedicalCondition } from '../types';

export const generateMedicalReportPDF = (
  patient: PatientProfile,
  records: MedicalRecord[],
  prescriptions: Prescription[],
  allergies: Allergy[],
  conditions: MedicalCondition[]
) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header Banner
  doc.setFillColor(15, 23, 42); // Deep slate
  doc.rect(0, 0, pageWidth, 40, 'F');

  // Title & Brand
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(6, 182, 212); // Cyan
  doc.text('MediConnect', 14, 20);

  doc.setFontSize(10);
  doc.setTextColor(203, 213, 225); // Light slate
  doc.text('Unified Digital Healthcare Record Summary', 14, 28);
  doc.text(`Generated: ${new Date().toLocaleDateString()} | Confidential Medical Document`, 14, 34);

  // Patient Info Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, 46, pageWidth - 28, 38, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(`Patient: ${patient.fullName}`, 20, 56);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(51, 65, 85);
  doc.text(`Medical ID: ${patient.medicalId}`, 20, 64);
  doc.text(`DOB: ${patient.dateOfBirth} (${patient.gender})`, 20, 72);
  doc.text(`Blood Group: ${patient.bloodGroup}`, 20, 80);

  doc.text(`Emergency Contact: ${patient.emergencyContactName} (${patient.emergencyContactRelation})`, 110, 56);
  doc.text(`Emergency Phone: ${patient.emergencyContactPhone}`, 110, 64);
  doc.text(`City: ${patient.city || 'N/A'}`, 110, 72);
  doc.text(`Organ Donor: ${patient.isOrganDonor ? 'Yes (Registered)' : 'No'}`, 110, 80);

  let yPos = 94;

  // Allergies Alert Box
  if (allergies.length > 0) {
    doc.setFillColor(254, 242, 242);
    doc.setDrawColor(239, 68, 68);
    doc.roundedRect(14, yPos, pageWidth - 28, 20 + allergies.length * 6, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(185, 28, 28); // Red
    doc.text('CRITICAL ALLERGIES & CONTRAINDICATIONS:', 20, yPos + 8);

    doc.setFont('helvetica', 'normal');
    allergies.forEach((alg, idx) => {
      doc.text(`- ${alg.allergen} (${alg.severity} Severity): ${alg.reactionDescription}`, 24, yPos + 16 + idx * 6);
    });

    yPos += 26 + allergies.length * 6;
  }

  // Active Conditions
  if (conditions.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('Chronic Conditions & Diagnoses', 14, yPos);
    yPos += 6;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    conditions.forEach((c) => {
      doc.text(`• ${c.conditionName} [${c.status} - ${c.severity}] (Diagnosed: ${c.diagnosedDate})`, 18, yPos);
      yPos += 5;
    });
    yPos += 6;
  }

  // Medical Consultations History
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('Cross-Hospital Clinical Consultations', 14, yPos);
  yPos += 7;

  records.forEach((rec, idx) => {
    if (yPos > 260) {
      doc.addPage();
      yPos = 20;
    }

    doc.setFillColor(241, 245, 249);
    doc.rect(14, yPos, pageWidth - 28, 8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text(`${rec.visitDate} | ${rec.hospitalName} | Dept: ${rec.department}`, 18, yPos + 5.5);

    yPos += 12;
    doc.setFont('helvetica', 'normal');
    doc.text(`Doctor: ${rec.doctorName}`, 18, yPos);
    yPos += 5;
    doc.text(`Chief Complaint: ${rec.chiefComplaint}`, 18, yPos);
    yPos += 5;
    doc.setFont('helvetica', 'bold');
    doc.text(`Diagnosis: ${rec.diagnosis}`, 18, yPos);
    doc.setFont('helvetica', 'normal');
    yPos += 5;
    doc.text(`Vitals: BP ${rec.vitals.systolicBp}/${rec.vitals.diastolicBp} mmHg | Pulse: ${rec.vitals.heartRate} bpm | SpO2: ${rec.vitals.spo2Percent}%`, 18, yPos);
    yPos += 5;
    doc.text(`Treatment Plan: ${rec.treatmentPlan}`, 18, yPos, { maxWidth: pageWidth - 36 });
    yPos += 10;
  });

  // Footer
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `MediConnect Unified Healthcare Record • Page ${i} of ${totalPages} • Powered by Patient Authorization`,
      pageWidth / 2,
      doc.internal.pageSize.getHeight() - 10,
      { align: 'center' }
    );
  }

  doc.save(`MediConnect_Record_${patient.medicalId}.pdf`);
};

export const generatePrescriptionPDF = (
  patient: PatientProfile,
  prescription: Prescription
) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 42, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(6, 182, 212);
  doc.text('OFFICIAL MEDICAL PRESCRIPTION', 14, 20);

  doc.setFontSize(10);
  doc.setTextColor(203, 213, 225);
  doc.text(prescription.hospitalName, 14, 28);
  doc.text(`Prescribed by: ${prescription.doctorName}`, 14, 35);

  // Patient bar
  doc.setFillColor(241, 245, 249);
  doc.rect(14, 48, pageWidth - 28, 20, 'F');
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.text(`Patient: ${patient.fullName}`, 20, 56);
  doc.text(`Medical ID: ${patient.medicalId}`, 20, 62);
  doc.setFont('helvetica', 'normal');
  doc.text(`Date: ${prescription.prescribedDate}`, 120, 56);
  doc.text(`Blood Group: ${patient.bloodGroup}`, 120, 62);

  // Prescription Rx Symbol
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(28);
  doc.setTextColor(6, 182, 212);
  doc.text('Rx', 20, 85);

  // Medication Info Box
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(14, 95, pageWidth - 28, 55, 3, 3);

  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text(prescription.medicationName, 20, 110);

  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(`Dosage: ${prescription.dosage}`, 20, 120);
  doc.text(`Frequency: ${prescription.frequency}`, 20, 128);
  doc.text(`Duration: ${prescription.durationDays} Days`, 20, 136);
  doc.text(`Instructions: ${prescription.instructions}`, 20, 144, { maxWidth: pageWidth - 40 });

  // Doctor Signature Line
  doc.setDrawColor(148, 163, 184);
  doc.line(pageWidth - 80, 220, pageWidth - 20, 220);
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(prescription.doctorName, pageWidth - 80, 226);
  doc.text('Authorized Medical Signatory', pageWidth - 80, 231);
  doc.text('Verified on MediConnect Network', pageWidth - 80, 236);

  doc.save(`Prescription_${patient.medicalId}_${prescription.medicationName.replace(/\s+/g, '_')}.pdf`);
};
