import React, { useState, useEffect } from 'react';
import { HospitalProfile, LabReport } from '../../types';
import { storage } from '../../services/storageService';
import { scanMedicalDocument } from '../../services/ocrService';
import { SearchableHospitalSelect } from './SearchableHospitalSelect';
import {
  X,
  Upload,
  FileText,
  AlertTriangle,
  ScanLine,
  Building2,
  Calendar,
  CheckCircle2
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface DocumentUploadModalProps {
  isOpen: boolean;
  patientId: string;
  patientName: string;
  uploaderRole: 'patient' | 'doctor';
  uploaderUserId: string;
  uploaderName: string;
  defaultHospitalId?: string;
  doctorId?: string;
  onClose: () => void;
  onSuccess: () => void;
}

async function computeFileFingerprint(file: File, dataUrl: string): Promise<string> {
  try {
    const buffer = await file.arrayBuffer();
    if (window.crypto?.subtle) {
      const hashBuffer = await window.crypto.subtle.digest('SHA-256', buffer);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    }
  } catch {
    // Fallback below if WebCrypto unavailable
  }
  return `${file.name}_${file.size}_${dataUrl.slice(0, 64)}_${dataUrl.slice(-64)}`;
}

export const DocumentUploadModal: React.FC<DocumentUploadModalProps> = ({
  isOpen,
  patientId,
  patientName,
  uploaderRole,
  uploaderUserId,
  uploaderName,
  defaultHospitalId,
  doctorId,
  onClose,
  onSuccess
}) => {
  const [hospitals, setHospitals] = useState<HospitalProfile[]>([]);
  const [hospitalId, setHospitalId] = useState(defaultHospitalId || '');
  const [testName, setTestName] = useState('');
  const [category, setCategory] = useState<LabReport['category']>('Blood Test');
  const [testDate, setTestDate] = useState(new Date().toISOString().split('T')[0]);
  const [resultSummary, setResultSummary] = useState('');
  const [normalRange, setNormalRange] = useState('');
  const [isAbnormal, setIsAbnormal] = useState(false);
  const [ocrText, setOcrText] = useState('');
  const [isScanning, setIsScanning] = useState(false);

  // Selected physical file state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileDataUrl, setFileDataUrl] = useState<string>('');
  const [fileHash, setFileHash] = useState<string>('');

  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      const allHosp = storage.getHospitals();
      setHospitals(allHosp);
      setHospitalId(defaultHospitalId || allHosp[0]?.id || '');
      setTestName('');
      setCategory('Blood Test');
      setTestDate(new Date().toISOString().split('T')[0]);
      setResultSummary('');
      setNormalRange('');
      setIsAbnormal(false);
      setOcrText('');
      setSelectedFile(null);
      setFileDataUrl('');
      setFileHash('');
      setDuplicateWarning(null);
      setErrorMsg(null);
    }
  }, [isOpen, defaultHospitalId]);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setDuplicateWarning(null);
    setErrorMsg(null);

    if (file.size > 4 * 1024 * 1024) {
      setErrorMsg('File exceeds 4 MB limit for local storage. Please choose a smaller PDF or image.');
      return;
    }

    setSelectedFile(file);
    if (!testName) {
      setTestName(file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '));
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      setFileDataUrl(dataUrl);
      const hash = await computeFileFingerprint(file, dataUrl);
      setFileHash(hash);
    };
    reader.readAsDataURL(file);
  };

  const handleRunOcr = async () => {
    setIsScanning(true);
    try {
      const res = await scanMedicalDocument(selectedFile || testName || 'Medical_Document.pdf', 'lab_report');
      setOcrText(res.rawText);
      if (!resultSummary && res.extractedFields.resultValue) {
        setResultSummary(res.extractedFields.resultValue);
      }
      if (!normalRange && res.extractedFields.referenceRange) {
        setNormalRange(res.extractedFields.referenceRange);
      }
    } finally {
      setIsScanning(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setDuplicateWarning(null);
    setErrorMsg(null);

    if (!testName.trim()) {
      setErrorMsg('Please enter a report or document title.');
      return;
    }

    const selectedHospital = hospitals.find(h => h.id === hospitalId);

    const res = storage.addLabReport({
      patientId,
      hospitalId: selectedHospital?.id,
      hospitalName: selectedHospital?.name || 'External Healthcare Facility',
      doctorId,
      testName: testName.trim(),
      category,
      testDate,
      resultSummary: resultSummary.trim() || (selectedFile ? `Attached file: ${selectedFile.name}` : 'Uploaded medical document'),
      normalRange: normalRange.trim() || 'As per hospital reference report',
      isAbnormal,
      documentUrl: fileDataUrl || undefined,
      fileName: selectedFile?.name,
      fileSize: selectedFile?.size,
      fileMimeType: selectedFile?.type,
      fileContentHash: fileHash || undefined,
      ocrExtractedText: ocrText.trim() || undefined,
      uploadedBy: uploaderUserId,
      uploadedByRole: uploaderRole,
      uploadedByName: uploaderName
    });

    if (!res.success && res.isDuplicate) {
      setDuplicateWarning(
        res.message || 'This file is already present in the patient records.'
      );
      return;
    }

    confetti({ particleCount: 45, spread: 60 });
    onSuccess();
    onClose();
  };

  const accentBorder = uploaderRole === 'doctor' ? 'border-cyan-500/40' : 'border-indigo-500/40';
  const accentBtn = uploaderRole === 'doctor'
    ? 'bg-cyan-600 hover:bg-cyan-500 shadow-cyan-600/30'
    : 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-600/30';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div className={`relative w-full max-w-lg rounded-3xl bg-slate-900 border ${accentBorder} p-6 shadow-2xl my-8`}>
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-slate-800"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="mb-4">
          <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-400 mb-1">
            {uploaderRole === 'doctor' ? 'Doctor Direct File Upload' : 'Add Hospital-Provided Medical File'}
          </div>
          <h3 className="text-lg font-bold text-white">
            {uploaderRole === 'doctor'
              ? `Upload File for ${patientName}`
              : 'Upload Medical Report or File'}
          </h3>
          <p className="text-xs text-slate-400">
            {uploaderRole === 'doctor'
              ? 'Files uploaded here are immediately visible to the patient (who can review or remove incorrect files).'
              : 'Add reports or scans given to you by any participating hospital.'}
          </p>
        </div>

        {/* Exact Duplicate File Warning */}
        {duplicateWarning && (
          <div className="mb-4 p-3.5 rounded-2xl bg-amber-500/15 border border-amber-500/50 flex items-start gap-2.5 text-xs text-amber-200 animate-in fade-in">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-amber-300 uppercase tracking-wider text-[11px]">
                Already Present in Records
              </div>
              <p className="mt-0.5 leading-relaxed">{duplicateWarning}</p>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-300">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5 max-h-[70vh] overflow-y-auto pr-1">
          {/* File Picker Dropzone */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Attach Medical File (PDF, Image, Scan)
            </label>
            <label className="flex flex-col items-center justify-center p-4 rounded-2xl bg-slate-950/80 border-2 border-dashed border-slate-700 hover:border-cyan-500/60 cursor-pointer transition-colors text-center">
              <Upload className="w-6 h-6 text-cyan-400 mb-1.5" />
              {selectedFile ? (
                <div className="space-y-0.5">
                  <div className="text-xs font-semibold text-emerald-300 flex items-center justify-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{selectedFile.name}</span>
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {(selectedFile.size / 1024).toFixed(1)} KB • Click to replace file
                  </div>
                </div>
              ) : (
                <div className="space-y-0.5">
                  <span className="text-xs font-semibold text-white">Click to browse PDF or Image file</span>
                  <span className="text-[10px] text-slate-400 block">Supports PDF, PNG, JPG, TXT (up to 4 MB)</span>
                </div>
              )}
              <input
                type="file"
                accept=".pdf,image/*,.txt,.csv,.doc,.docx"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>

          {/* Hospital Selection (Searchable across all India hospitals) */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-slate-400" />
              <span>Hospital That Provided This File *</span>
            </label>
            <SearchableHospitalSelect
              hospitals={hospitals}
              value={hospitalId}
              onChange={id => {
                setHospitalId(id);
                setDuplicateWarning(null);
              }}
              placeholder="Search hospital name, ID (MC-HOSP-1001), city or state..."
            />
          </div>

          {/* Title & Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Document / Test Title *</label>
              <input
                type="text"
                required
                placeholder="e.g. Lipid Profile, Chest X-Ray"
                value={testName}
                onChange={e => {
                  setTestName(e.target.value);
                  setDuplicateWarning(null);
                }}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Category</label>
              <select
                value={category}
                onChange={e => {
                  setCategory(e.target.value as LabReport['category']);
                  setDuplicateWarning(null);
                }}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
              >
                <option value="Blood Test">Blood Test</option>
                <option value="Radiology">Radiology / X-Ray / MRI</option>
                <option value="Cardiology">Cardiology / ECG / Echo</option>
                <option value="Pathology">Pathology / Biopsy</option>
                <option value="Urine">Urine Analysis</option>
                <option value="Diagnostic">Diagnostic / Discharge File</option>
              </select>
            </div>
          </div>

          {/* Date & Normal Range */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>Report Date *</span>
              </label>
              <input
                type="date"
                required
                value={testDate}
                onChange={e => {
                  setTestDate(e.target.value);
                  setDuplicateWarning(null);
                }}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Reference / Normal Range</label>
              <input
                type="text"
                placeholder="e.g. 70 - 99 mg/dL"
                value={normalRange}
                onChange={e => {
                  setNormalRange(e.target.value);
                  setDuplicateWarning(null);
                }}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
              />
            </div>
          </div>

          {/* Result Summary + OCR button */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-slate-300">Result Summary / Findings *</label>
              <button
                type="button"
                onClick={handleRunOcr}
                disabled={isScanning}
                className="text-[11px] text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1"
              >
                <ScanLine className="w-3 h-3" />
                <span>{isScanning ? 'Scanning OCR...' : 'Auto-Extract via OCR'}</span>
              </button>
            </div>
            <textarea
              rows={2}
              required={!selectedFile}
              placeholder="e.g. Total Cholesterol 182 mg/dL, LDL 95 mg/dL"
              value={resultSummary}
              onChange={e => {
                setResultSummary(e.target.value);
                setDuplicateWarning(null);
              }}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
            />
          </div>

          <div className="flex items-center gap-2 pt-0.5">
            <input
              type="checkbox"
              id="uploadAbnormalFlag"
              checked={isAbnormal}
              onChange={e => {
                setIsAbnormal(e.target.checked);
                setDuplicateWarning(null);
              }}
              className="rounded border-slate-700 bg-slate-950 text-rose-500"
            />
            <label htmlFor="uploadAbnormalFlag" className="text-xs text-slate-300">
              Flag as abnormal / outside normal reference range
            </label>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`flex-1 py-2.5 rounded-xl text-white text-xs font-semibold shadow-lg transition-colors flex items-center justify-center gap-1.5 ${accentBtn}`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Save File to Record</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
