import React, { useState, useMemo, useEffect } from 'react';
import { HospitalProfile, DoctorProfile } from '../../types';
import { storage } from '../../services/storageService';
import { searchAllIndiaHospitalsLive, LiveIndiaHospitalResult, getGoogleMapsDirectionsUrl, formatHospitalDestination } from '../../services/hospitalSearchService';
import {
  Search,
  Building2,
  MapPin,
  Phone,
  ShieldCheck,
  Upload,
  Share2,
  Globe,
  Plus,
  Loader2,
  CheckCircle2,
  Download,
  Stethoscope,
  Navigation,
  ExternalLink,
  X
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface HospitalDirectoryViewProps {
  hospitals: HospitalProfile[];
  onGrantAccess?: (hospitalId: string) => void;
  onUploadFromHospital?: (hospitalId: string) => void;
  compact?: boolean;
}

export const HospitalDirectoryView: React.FC<HospitalDirectoryViewProps> = ({
  hospitals,
  onGrantAccess,
  onUploadFromHospital,
  compact = false
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedState, setSelectedState] = useState('ALL');
  const [selectedType, setSelectedType] = useState('ALL');
  const [visibleCount, setVisibleCount] = useState(60);
  const [doctors, setDoctors] = useState<DoctorProfile[]>(() => storage.getDoctors());

  useEffect(() => {
    const unsub = storage.subscribe(() => setDoctors(storage.getDoctors()));
    return () => unsub();
  }, []);

  useEffect(() => {
    setVisibleCount(60);
  }, [searchQuery, selectedState, selectedType]);

  const doctorsByHospitalId = useMemo(() => {
    const map = new Map<string, DoctorProfile[]>();
    for (const d of doctors) {
      const list = map.get(d.primaryHospitalId) || [];
      list.push(d);
      map.set(d.primaryHospitalId, list);
    }
    return map;
  }, [doctors]);

  // Live All-India Registry Search
  const [liveResults, setLiveResults] = useState<LiveIndiaHospitalResult[]>([]);
  const [isSearchingLive, setIsSearchingLive] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [addedHospitalBanner, setAddedHospitalBanner] = useState<string | null>(null);

  // Manual Custom Hospital Modal
  const [showAddCustomModal, setShowAddCustomModal] = useState(false);
  const [customForm, setCustomForm] = useState({
    name: '',
    registrationNumber: '',
    hospitalType: 'Multi-Specialty' as HospitalProfile['hospitalType'],
    city: '',
    state: '',
    address: '',
    phone: ''
  });

  const states = useMemo(() => {
    return Array.from(new Set(hospitals.map(h => h.state))).sort();
  }, [hospitals]);

  const filteredHospitals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return hospitals.filter(h => {
      const matchesState = selectedState === 'ALL' || h.state === selectedState;
      const matchesType = selectedType === 'ALL' || h.hospitalType === selectedType;
      if (!matchesState || !matchesType) return false;
      if (!q) return true;
      const hospDocs = doctorsByHospitalId.get(h.id) || [];
      return (
        h.name.toLowerCase().includes(q) ||
        (h.hospitalCode || '').toLowerCase().includes(q) ||
        h.registrationNumber.toLowerCase().includes(q) ||
        h.city.toLowerCase().includes(q) ||
        h.state.toLowerCase().includes(q) ||
        h.address.toLowerCase().includes(q) ||
        hospDocs.some(d => d.fullName.toLowerCase().includes(q) || d.specialization.toLowerCase().includes(q))
      );
    });
  }, [hospitals, searchQuery, selectedState, selectedType, doctorsByHospitalId]);

  const handleLiveSearch = async () => {
    if (!searchQuery.trim()) return;
    setIsSearchingLive(true);
    setLiveError(null);
    try {
      const res = await searchAllIndiaHospitalsLive(searchQuery);
      setLiveResults(res);
      if (res.length === 0) {
        setLiveError(`No live Indian hospital results found for "${searchQuery}". You can add it manually using "+ Register Custom Hospital".`);
      }
    } catch (err: any) {
      setLiveError(err?.message || 'Unable to fetch live India hospitals.');
    } finally {
      setIsSearchingLive(false);
    }
  };

  const handleConnectLiveHospital = (live: LiveIndiaHospitalResult) => {
    const { hospital, alreadyExists } = storage.addHospital({
      name: live.name,
      registrationNumber: live.registrationNumber,
      hospitalType: live.hospitalType,
      city: live.city,
      state: live.state,
      address: live.address
    });
    setAddedHospitalBanner(
      alreadyExists
        ? `"${hospital.name}" (${hospital.hospitalCode}) is already in your MediConnect directory.`
        : `Connected "${hospital.name}" (${hospital.hospitalCode} / ${hospital.registrationNumber}) to your MediConnect directory!`
    );
    confetti({ particleCount: 35, spread: 50 });
  };

  const handleDownloadCsv = () => {
    const csvEscape = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const headers = ['Hospital Code', 'Registration ID', 'Hospital Name', 'Address', 'City', 'State', 'Type', 'PPN Status'];
    const rows = filteredHospitals.map(h =>
      [
        h.hospitalCode || h.id,
        h.registrationNumber,
        h.name,
        h.address,
        h.city,
        h.state,
        h.hospitalType,
        h.ppnStatus || 'VERIFIED'
      ]
        .map(csvEscape)
        .join(',')
    );
    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pan_india_hospitals_${filteredHospitals.length}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAddCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customForm.name.trim() || !customForm.city.trim() || !customForm.state.trim()) return;

    const { hospital, alreadyExists } = storage.addHospital({
      name: customForm.name,
      registrationNumber: customForm.registrationNumber || undefined,
      hospitalType: customForm.hospitalType,
      city: customForm.city,
      state: customForm.state,
      address: customForm.address || `${customForm.city}, ${customForm.state}`,
      phone: customForm.phone || undefined
    });

    setShowAddCustomModal(false);
    setCustomForm({
      name: '',
      registrationNumber: '',
      hospitalType: 'Multi-Specialty',
      city: '',
      state: '',
      address: '',
      phone: ''
    });
    setAddedHospitalBanner(
      alreadyExists
        ? `"${hospital.name}" (${hospital.hospitalCode}) is already present.`
        : `Registered "${hospital.name}" with Hospital ID ${hospital.hospitalCode}!`
    );
    confetti({ particleCount: 40, spread: 60 });
  };

  return (
    <div className="space-y-5">
      {/* Search & Filters Bar */}
      <div className="p-4 sm:p-5 rounded-3xl bg-slate-900/90 border border-slate-800 space-y-3">
        <div className="flex flex-col gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => {
                setSearchQuery(e.target.value);
                setLiveResults([]);
                setLiveError(null);
              }}
              placeholder="Search any hospital in India (Name, City/Town, State, MC-HOSP-ID, NABH/HFR ID)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-cyan-500 text-white text-xs placeholder-slate-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedState}
              onChange={e => setSelectedState(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
            >
              <option value="ALL">All States & UTs ({states.length})</option>
              {states.map(st => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>

            <select
              value={selectedType}
              onChange={e => setSelectedType(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
            >
              <option value="ALL">All Types</option>
              <option value="Super-Specialty">Super-Specialty</option>
              <option value="Multi-Specialty">Multi-Specialty</option>
              <option value="General">General / Govt</option>
              <option value="Clinic">Clinic</option>
            </select>

            <button
              type="button"
              onClick={handleLiveSearch}
              disabled={isSearchingLive || !searchQuery.trim()}
              className="px-3.5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors"
            >
              {isSearchingLive ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Globe className="w-3.5 h-3.5" />}
              <span>Search All India Live</span>
            </button>

            <button
              type="button"
              onClick={() => setShowAddCustomModal(true)}
              className="px-3.5 py-2.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/35 text-indigo-300 border border-indigo-500/30 text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Hospital</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadCsv}
              className="px-3.5 py-2.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 border border-emerald-500/30 text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors"
              title="Download matching hospitals as CSV"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV ({filteredHospitals.length.toLocaleString()})</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <span>
            Showing <b className="text-white">{Math.min(visibleCount, filteredHospitals.length).toLocaleString()}</b> of <b className="text-white">{filteredHospitals.length.toLocaleString()}</b> matched (from <b className="text-cyan-300">{hospitals.length.toLocaleString()}</b> PAN-India verified hospitals) • Use <b>"Search All India Live"</b> for live OSM lookup.
          </span>
          {(searchQuery || selectedState !== 'ALL' || selectedType !== 'ALL' || liveResults.length > 0) && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedState('ALL');
                setSelectedType('ALL');
                setLiveResults([]);
                setLiveError(null);
              }}
              className="text-cyan-400 hover:underline font-medium"
            >
              Reset Search
            </button>
          )}
        </div>
      </div>

      {addedHospitalBanner && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{addedHospitalBanner}</span>
          </div>
          <button onClick={() => setAddedHospitalBanner(null)} className="text-emerald-300 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {liveError && (
        <div className="p-3.5 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-xs text-amber-200">
          {liveError}
        </div>
      )}

      {/* LIVE ALL-INDIA SEARCH RESULTS (OPENSTREETMAP INDIA) */}
      {liveResults.length > 0 && (
        <div className="p-5 rounded-3xl bg-cyan-950/20 border border-cyan-500/40 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-cyan-300 text-xs font-bold uppercase tracking-wider">
              <Globe className="w-4 h-4" />
              <span>Live All-India Hospital Results for "{searchQuery}" ({liveResults.length})</span>
            </div>
            <span className="text-[11px] text-slate-400">Powered by OpenStreetMap India Registry</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-96 overflow-y-auto pr-1">
            {liveResults.map(live => (
              <div
                key={live.osmId}
                className="p-4 rounded-2xl bg-slate-900/95 border border-cyan-500/30 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                      {live.registrationNumber}
                    </span>
                    <span className="text-[10px] text-slate-400">{live.hospitalType}</span>
                  </div>
                  <h4 className="text-xs font-bold text-white leading-snug">{live.name}</h4>
                  <p className="text-[11px] text-slate-400 line-clamp-2">{live.address}</p>
                  <div className="text-[11px] text-cyan-200 font-medium">
                    {live.city}, {live.state}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleConnectLiveHospital(live)}
                  className="w-full py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Connect &amp; Add to Network</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PRELOADED + CONNECTED DIRECTORY RESULTS */}
      {filteredHospitals.length === 0 && liveResults.length === 0 ? (
        <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 text-center space-y-3">
          <Building2 className="w-9 h-9 text-cyan-400 mx-auto" />
          <div className="text-sm font-bold text-white">Not in the {hospitals.length} preloaded hospitals</div>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Click <b>"Search All India Live"</b> to look up "{searchQuery}" across all cities &amp; towns in India, or add your hospital manually.
          </p>
          <div className="flex justify-center gap-2">
            {searchQuery.trim() && (
              <button
                type="button"
                onClick={handleLiveSearch}
                disabled={isSearchingLive}
                className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Search All India Live for "{searchQuery}"</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowAddCustomModal(true)}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold"
            >
              + Add Custom Hospital
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className={`grid grid-cols-1 md:grid-cols-2 ${compact ? 'lg:grid-cols-3 max-h-[560px] overflow-y-auto pr-1' : ''} gap-4`}>
            {filteredHospitals.slice(0, visibleCount).map(h => {
              const affiliatedDocs = doctorsByHospitalId.get(h.id) || [];
              return (
              <div
                key={h.id}
                className="p-4 sm:p-5 rounded-3xl bg-slate-900/90 border border-slate-800 hover:border-cyan-500/40 transition-all flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                        {h.hospitalCode || h.id}
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                        {h.registrationNumber}
                      </span>
                      {h.ppnStatus && (
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${
                          h.ppnStatus === 'PPN'
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            : 'bg-slate-800/80 text-slate-400 border-slate-700'
                        }`}>
                          {h.ppnStatus}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 font-semibold flex items-center gap-1 shrink-0">
                      <ShieldCheck className="w-3 h-3" />
                      Verified
                    </span>
                  </div>

                  <h4 className="text-sm font-bold text-white leading-snug">{h.name}</h4>

                  <a
                    href={getGoogleMapsDirectionsUrl(h)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group block p-2.5 rounded-2xl bg-slate-950/80 hover:bg-cyan-950/40 border border-slate-800 hover:border-cyan-500/40 transition-colors"
                    title="Click to open route in Google Maps"
                  >
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 group-hover:text-cyan-300 mb-0.5">
                      Hospital Destination
                    </div>
                    <div className="text-xs text-slate-300 group-hover:text-white flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                      <span>{formatHospitalDestination(h)}</span>
                    </div>
                    <div className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-300 group-hover:text-cyan-200">
                      <Navigation className="w-3 h-3" />
                      <span>Show Route on Google Maps</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </div>
                  </a>

                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                    <span className="flex items-center gap-1 font-mono">
                      <Phone className="w-3 h-3 text-slate-500" />
                      {h.phone || 'PAN-India Listed'}
                    </span>
                    <span className="text-indigo-300 font-medium">{h.hospitalType}</span>
                  </div>

                  {affiliatedDocs.length > 0 && (
                    <div className="pt-2 mt-1 border-t border-slate-800/80 space-y-1">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1">
                        <Stethoscope className="w-3 h-3" />
                        <span>Affiliated Doctors ({affiliatedDocs.length})</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {affiliatedDocs.map(doc => (
                          <span
                            key={doc.id}
                            className="text-[10px] px-2 py-0.5 rounded-lg bg-cyan-500/10 text-cyan-200 border border-cyan-500/25"
                          >
                            {doc.fullName} ({doc.specialization})
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {(onGrantAccess || onUploadFromHospital) && (
                  <div className="flex gap-2 pt-2 border-t border-slate-800/80">
                    {onGrantAccess && (
                      <button
                        type="button"
                        onClick={() => onGrantAccess(h.id)}
                        className="flex-1 py-1.5 px-2.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/35 text-indigo-300 border border-indigo-500/30 text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors"
                      >
                        <Share2 className="w-3 h-3" />
                        <span>Share Records</span>
                      </button>
                    )}
                    {onUploadFromHospital && (
                      <button
                        type="button"
                        onClick={() => onUploadFromHospital(h.id)}
                        className="flex-1 py-1.5 px-2.5 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/35 text-cyan-300 border border-cyan-500/30 text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors"
                      >
                        <Upload className="w-3 h-3" />
                        <span>Add File</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
              );
            })}
          </div>

          {filteredHospitals.length > visibleCount && (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount(prev => prev + 60)}
                className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-cyan-500/30 text-cyan-300 text-xs font-semibold transition-colors"
              >
                Load More Hospitals (+{Math.min(60, filteredHospitals.length - visibleCount)} of {(filteredHospitals.length - visibleCount).toLocaleString()} remaining)
              </button>
            </div>
          )}
        </div>
      )}

      {/* REGISTER CUSTOM HOSPITAL MODAL */}
      {showAddCustomModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-cyan-500/40 p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-bold text-white">Add Any Indian Hospital</h3>
              <button onClick={() => setShowAddCustomModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-400 mb-4">
              Register any hospital or clinic in India along with its ABDM HFR / NABH Registration ID.
            </p>

            <form onSubmit={handleAddCustomSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Hospital Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Government General Hospital (GGH)"
                  value={customForm.name}
                  onChange={e => setCustomForm({ ...customForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Hospital Reg / HFR ID</label>
                  <input
                    type="text"
                    placeholder="e.g. IN-AP-HFR-10293"
                    value={customForm.registrationNumber}
                    onChange={e => setCustomForm({ ...customForm, registrationNumber: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Hospital Type</label>
                  <select
                    value={customForm.hospitalType}
                    onChange={e => setCustomForm({ ...customForm, hospitalType: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  >
                    <option value="Multi-Specialty">Multi-Specialty</option>
                    <option value="Super-Specialty">Super-Specialty</option>
                    <option value="General">General / Govt</option>
                    <option value="Clinic">Clinic</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">City / Town *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Guntur"
                    value={customForm.city}
                    onChange={e => setCustomForm({ ...customForm, city: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">State *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Andhra Pradesh"
                    value={customForm.state}
                    onChange={e => setCustomForm({ ...customForm, state: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Address</label>
                <input
                  type="text"
                  placeholder="Street, Area, Pincode"
                  value={customForm.address}
                  onChange={e => setCustomForm({ ...customForm, address: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddCustomModal(false)}
                  className="flex-1 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold"
                >
                  Register Hospital &amp; Assign ID
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
