import React from 'react';
import { LabReport } from '../../types';
import { X, Download, FileText, Building2, Calendar } from 'lucide-react';

interface DocumentPreviewModalProps {
  report: LabReport | null;
  onClose: () => void;
}

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({ report, onClose }) => {
  if (!report) return null;

  const isImage = report.fileMimeType?.startsWith('image/') || report.documentUrl?.startsWith('data:image/');
  const isPdf = report.fileMimeType === 'application/pdf' || report.documentUrl?.startsWith('data:application/pdf');

  const handleDownload = () => {
    if (!report.documentUrl) return;
    const link = document.createElement('a');
    link.href = report.documentUrl;
    link.download = report.fileName || `${report.testName.replace(/\s+/g, '_')}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
      <div className="relative w-full max-w-3xl rounded-3xl bg-slate-900 border border-slate-700 p-6 shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4 mb-4">
          <div>
            <h3 className="text-lg font-bold text-white">{report.testName}</h3>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 mt-1">
              <span className="flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5 text-cyan-400" />
                {report.hospitalName || 'Network Facility'}
              </span>
              <span className="flex items-center gap-1 font-mono">
                <Calendar className="w-3.5 h-3.5 text-slate-500" />
                {report.testDate}
              </span>
              {report.fileName && (
                <span className="text-cyan-300 font-mono text-[11px]">{report.fileName}</span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {report.documentUrl && (
              <button
                type="button"
                onClick={handleDownload}
                className="px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto space-y-4">
          {report.documentUrl ? (
            isImage ? (
              <div className="rounded-2xl bg-slate-950 p-3 border border-slate-800 flex justify-center">
                <img
                  src={report.documentUrl}
                  alt={report.testName}
                  className="max-h-[55vh] rounded-xl object-contain"
                />
              </div>
            ) : isPdf ? (
              <iframe
                src={report.documentUrl}
                title={report.testName}
                className="w-full h-[55vh] rounded-2xl border border-slate-800 bg-white"
              />
            ) : (
              <div className="p-6 rounded-2xl bg-slate-950 border border-slate-800 text-center space-y-3">
                <FileText className="w-10 h-10 text-cyan-400 mx-auto" />
                <div className="text-xs text-slate-300">
                  Attached File: <b>{report.fileName || report.testName}</b>
                </div>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold"
                >
                  Download Attached File
                </button>
              </div>
            )
          ) : null}

          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-xs space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Clinical Result Summary
            </div>
            <p className="text-white font-medium">{report.resultSummary}</p>
            <p className="text-slate-400 text-[11px]">Reference Range: {report.normalRange}</p>
          </div>

          {report.ocrExtractedText && (
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-xs space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">
                Extracted Document Text (OCR)
              </div>
              <pre className="font-mono text-[11px] whitespace-pre-wrap text-slate-300">
                {report.ocrExtractedText}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
