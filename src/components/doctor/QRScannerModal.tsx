import React, { useState, useRef, useEffect } from 'react';
import jsQR from 'jsqr';
import {
  decodeQrFromImageFile,
  extractMedicalIdFromQrPayload
} from '../../services/qrService';
import {
  QrCode,
  Camera,
  Upload,
  X,
  CheckCircle2,
  AlertCircle,
  Search
} from 'lucide-react';

interface QRScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScannedMedicalId: (medicalId: string, rawPayload: string) => void;
}

export const QRScannerModal: React.FC<QRScannerModalProps> = ({
  isOpen,
  onClose,
  onScannedMedicalId
}) => {
  const [scanTab, setScanTab] = useState<'upload' | 'camera' | 'paste'>('upload');
  const [error, setError] = useState<string | null>(null);
  const [decodedPreview, setDecodedPreview] = useState<{ raw: string; medicalId: string | null } | null>(null);
  const [pasteInput, setPasteInput] = useState('');
  const [isScanningCamera, setIsScanningCamera] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const stopCamera = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    setIsScanningCamera(false);
  };

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      setError(null);
      setDecodedPreview(null);
      setPasteInput('');
    }
    return () => stopCamera();
  }, [isOpen]);

  const handleResolvedPayload = (rawText: string) => {
    const medicalId = extractMedicalIdFromQrPayload(rawText);
    setDecodedPreview({ raw: rawText, medicalId });
    if (!medicalId) {
      setError('QR code read cleanly, but no MediConnect Patient ID (MC-YYYY-XXXXX) was found inside it.');
      return;
    }
    setError(null);
    stopCamera();
    onScannedMedicalId(medicalId, rawText);
    onClose();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setDecodedPreview(null);
    try {
      const result = await decodeQrFromImageFile(file);
      handleResolvedPayload(result.rawText);
    } catch (err: any) {
      setError(err?.message || 'Unable to decode QR code from image.');
    } finally {
      e.target.value = '';
    }
  };

  const startCameraScan = async () => {
    setError(null);
    setDecodedPreview(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera access is not available in this browser. Upload a QR image or paste QR text instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });
      streamRef.current = stream;
      setIsScanningCamera(true);

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      const tick = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(imgData.data, imgData.width, imgData.height);
            if (code?.data) {
              handleResolvedPayload(code.data);
              return;
            }
          }
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch (err: any) {
      stopCamera();
      setError(err?.message || 'Unable to access camera. Please allow camera permission or upload the patient QR image.');
    }
  };

  const handlePasteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pasteInput.trim()) return;
    handleResolvedPayload(pasteInput);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-3xl bg-slate-900 border border-cyan-500/40 p-6 shadow-2xl space-y-4">
        <button
          type="button"
          onClick={() => {
            stopCamera();
            onClose();
          }}
          className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-white hover:bg-slate-800"
          aria-label="Close QR scanner"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 text-cyan-400 text-xs font-bold uppercase tracking-wider">
          <QrCode className="w-4 h-4" />
          <span>Scan Patient MediConnect QR</span>
        </div>

        <p className="text-xs text-slate-400">
          Decode a patient&apos;s QR code via uploaded PNG/JPG card, webcam camera, or raw scanned payload to look up their Medical ID immediately.
        </p>

        {/* Mode Tabs */}
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              stopCamera();
              setError(null);
              setScanTab('upload');
            }}
            className={`py-2 rounded-lg flex items-center justify-center gap-1.5 ${
              scanTab === 'upload' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>QR Image</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setScanTab('camera');
            }}
            className={`py-2 rounded-lg flex items-center justify-center gap-1.5 ${
              scanTab === 'camera' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Camera</span>
          </button>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              setError(null);
              setScanTab('paste');
            }}
            className={`py-2 rounded-lg flex items-center justify-center gap-1.5 ${
              scanTab === 'paste' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>Paste Text</span>
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {decodedPreview && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="font-bold">Decoded Payload:</div>
              <div className="font-mono text-[11px] break-all text-slate-300">{decodedPreview.raw}</div>
            </div>
          </div>
        )}

        {scanTab === 'upload' && (
          <label className="block p-6 rounded-2xl bg-slate-950 border-2 border-dashed border-slate-700 hover:border-cyan-500/60 cursor-pointer text-center transition-colors space-y-2">
            <Upload className="w-8 h-8 text-cyan-400 mx-auto" />
            <div className="text-xs font-bold text-white">
              Click to select downloaded Patient QR PNG / JPG
            </div>
            <div className="text-[11px] text-slate-400">
              Supports PNG, JPG, or screenshot of any MediConnect QR Card
            </div>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        )}

        {scanTab === 'camera' && (
          <div className="space-y-3">
            <div className="relative rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 aspect-video flex items-center justify-center">
              <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
              <canvas ref={canvasRef} className="hidden" />
              {!isScanningCamera && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
                  <Camera className="w-8 h-8 text-slate-500 mb-2" />
                  <p className="text-xs text-slate-400">Camera preview inactive</p>
                </div>
              )}
            </div>
            {!isScanningCamera ? (
              <button
                type="button"
                onClick={startCameraScan}
                className="w-full py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs flex items-center justify-center gap-2"
              >
                <Camera className="w-4 h-4" />
                <span>Start Live Camera Scanner</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopCamera}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs"
              >
                Stop Camera
              </button>
            )}
          </div>
        )}

        {scanTab === 'paste' && (
          <form onSubmit={handlePasteSubmit} className="space-y-3">
            <textarea
              rows={3}
              required
              value={pasteInput}
              onChange={e => setPasteInput(e.target.value)}
              placeholder="Paste QR payload (e.g. MEDICONNECT|ID:MC-2026-88412|... or URL ?medicalId=MC-2026-88412)"
              className="w-full p-3 rounded-xl bg-slate-950 border border-slate-700 focus:border-cyan-500 text-xs font-mono text-white placeholder-slate-500"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs"
            >
              Decode &amp; Lookup Patient
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
