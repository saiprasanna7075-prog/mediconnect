import React, { useState, useMemo, useRef, useEffect } from 'react';
import { HospitalProfile } from '../../types';
import { storage } from '../../services/storageService';
import { searchAllIndiaHospitalsLive, LiveIndiaHospitalResult } from '../../services/hospitalSearchService';
import { Search, Building2, ChevronDown, Check, MapPin, Globe, Plus, Loader2 } from 'lucide-react';

interface SearchableHospitalSelectProps {
  hospitals: HospitalProfile[];
  value: string;
  onChange: (hospitalId: string) => void;
  placeholder?: string;
  includeAllOption?: boolean;
  allOptionLabel?: string;
}

export const SearchableHospitalSelect: React.FC<SearchableHospitalSelectProps> = ({
  hospitals,
  value,
  onChange,
  placeholder = 'Search hospital by name, ID (MC-HOSP-...), city, or state...',
  includeAllOption = false,
  allOptionLabel = 'All Network Hospitals'
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [liveResults, setLiveResults] = useState<LiveIndiaHospitalResult[]>([]);
  const [isSearchingLive, setIsSearchingLive] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const selectedHospital = useMemo(
    () => hospitals.find(h => h.id === value),
    [hospitals, value]
  );

  const filteredHospitals = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return hospitals;
    return hospitals.filter(h =>
      h.name.toLowerCase().includes(q) ||
      (h.hospitalCode || '').toLowerCase().includes(q) ||
      h.registrationNumber.toLowerCase().includes(q) ||
      h.city.toLowerCase().includes(q) ||
      h.state.toLowerCase().includes(q) ||
      h.hospitalType.toLowerCase().includes(q)
    );
  }, [hospitals, query]);

  const handleLiveIndiaSearch = async () => {
    if (!query.trim()) return;
    setIsSearchingLive(true);
    setLiveError(null);
    try {
      const results = await searchAllIndiaHospitalsLive(query);
      setLiveResults(results);
    } catch (err: any) {
      setLiveError(err?.message || 'Unable to query live India registry.');
    } finally {
      setIsSearchingLive(false);
    }
  };

  const handleSelectLiveHospital = (live: LiveIndiaHospitalResult) => {
    const { hospital } = storage.addHospital({
      name: live.name,
      registrationNumber: live.registrationNumber,
      hospitalType: live.hospitalType,
      city: live.city,
      state: live.state,
      address: live.address
    });
    onChange(hospital.id);
    setIsOpen(false);
    setQuery('');
    setLiveResults([]);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 hover:border-cyan-500/60 text-left flex items-center justify-between gap-2 text-xs transition-colors"
      >
        <div className="flex items-center gap-2 min-w-0">
          <Building2 className="w-4 h-4 text-cyan-400 shrink-0" />
          {value === 'ALL' && includeAllOption ? (
            <span className="text-white font-medium truncate">{allOptionLabel}</span>
          ) : selectedHospital ? (
            <div className="min-w-0 flex items-center gap-2">
              <span className="text-white font-medium truncate">{selectedHospital.name}</span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 shrink-0">
                {selectedHospital.hospitalCode || selectedHospital.registrationNumber}
              </span>
            </div>
          ) : (
            <span className="text-slate-400 truncate">-- Search & Select Any Hospital in India --</span>
          )}
        </div>
        <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute z-50 mt-1.5 w-full rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden">
          {/* Search Input */}
          <div className="p-2.5 border-b border-slate-800 bg-slate-950/90 space-y-2">
            <div className="flex gap-1.5">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  autoFocus
                  value={query}
                  onChange={e => {
                    setQuery(e.target.value);
                    setLiveResults([]);
                  }}
                  placeholder={placeholder}
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 focus:border-cyan-500 text-white text-xs placeholder-slate-500"
                />
              </div>
              {query.trim().length >= 2 && (
                <button
                  type="button"
                  onClick={handleLiveIndiaSearch}
                  disabled={isSearchingLive}
                  className="px-2.5 py-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/35 text-cyan-300 border border-cyan-500/30 text-[10px] font-semibold flex items-center gap-1 shrink-0"
                  title="Search all hospitals across India online"
                >
                  {isSearchingLive ? <Loader2 className="w-3 h-3 animate-spin" /> : <Globe className="w-3 h-3" />}
                  <span>Search All India</span>
                </button>
              )}
            </div>
            <div className="flex items-center justify-between text-[10px] text-slate-500 px-1">
              <span>{filteredHospitals.length} local matches (of {hospitals.length})</span>
              <span>Can't find yours? Click "Search All India"</span>
            </div>
          </div>

          {/* Options List */}
          <div className="max-h-64 overflow-y-auto divide-y divide-slate-800/60">
            {includeAllOption && (
              <button
                type="button"
                onClick={() => {
                  onChange('ALL');
                  setIsOpen(false);
                }}
                className={`w-full px-3.5 py-2.5 text-left text-xs flex items-center justify-between hover:bg-slate-800/80 ${
                  value === 'ALL' ? 'bg-indigo-500/15 text-indigo-300 font-semibold' : 'text-slate-200'
                }`}
              >
                <span>{allOptionLabel}</span>
                {value === 'ALL' && <Check className="w-3.5 h-3.5 text-indigo-400" />}
              </button>
            )}

            {filteredHospitals.slice(0, 80).map(h => {
              const isSelected = h.id === value;
              return (
                <button
                  key={h.id}
                  type="button"
                  onMouseDown={e => e.preventDefault()}
                  onClick={() => {
                    onChange(h.id);
                    setIsOpen(false);
                    setQuery('');
                  }}
                  className={`w-full px-3.5 py-2.5 text-left hover:bg-slate-800/80 transition-colors flex items-start justify-between gap-2 ${
                    isSelected ? 'bg-cyan-500/15' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate">{h.name}</div>
                    <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                      <span className="font-mono text-cyan-300 font-semibold">
                        {h.hospitalCode || h.id}
                      </span>
                      <span>•</span>
                      <span className="font-mono text-slate-400">{h.registrationNumber}</span>
                      <span>•</span>
                      <span className="flex items-center gap-0.5">
                        <MapPin className="w-2.5 h-2.5 text-slate-500" />
                        {h.city}, {h.state}
                      </span>
                    </div>
                  </div>
                  {isSelected && <Check className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />}
                </button>
              );
            })}

            {filteredHospitals.length > 80 && (
              <div className="px-3.5 py-2 text-[10px] text-cyan-300/90 bg-slate-900/90 text-center">
                Showing top 80 of {filteredHospitals.length.toLocaleString()} matches — type name, city, or ID to narrow further.
              </div>
            )}

            {/* Live India Registry Results */}
            {liveResults.length > 0 && (
              <div className="bg-cyan-950/20">
                <div className="px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-cyan-300 bg-cyan-950/50">
                  Live India Registry Results ({liveResults.length}) — Click to Add &amp; Select
                </div>
                {liveResults.map(live => (
                  <button
                    key={live.osmId}
                    type="button"
                    onClick={() => handleSelectLiveHospital(live)}
                    className="w-full px-3.5 py-2.5 text-left hover:bg-cyan-900/30 transition-colors flex items-start justify-between gap-2 border-t border-slate-800/60"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">{live.name}</div>
                      <div className="text-[10px] text-slate-400 truncate mt-0.5">
                        <span className="font-mono text-cyan-300">{live.registrationNumber}</span> • {live.city}, {live.state}
                      </div>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-600/30 text-cyan-200 font-semibold flex items-center gap-1 shrink-0">
                      <Plus className="w-3 h-3" />
                      Add
                    </span>
                  </button>
                ))}
              </div>
            )}

            {liveError && (
              <div className="p-3 text-center text-[11px] text-rose-300">{liveError}</div>
            )}

            {filteredHospitals.length === 0 && liveResults.length === 0 && !isSearchingLive && (
              <div className="p-4 text-center space-y-2">
                <div className="text-xs text-slate-400">
                  No preloaded hospitals matched "{query}".
                </div>
                {query.trim().length >= 2 && (
                  <button
                    type="button"
                    onClick={handleLiveIndiaSearch}
                    className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>Search All Hospitals Across India for "{query}"</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
