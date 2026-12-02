export interface LiveIndiaHospitalResult {
  osmId: string;
  registrationNumber: string;
  name: string;
  city: string;
  state: string;
  address: string;
  hospitalType: 'Super-Specialty' | 'Multi-Specialty' | 'General' | 'Clinic';
}

export async function searchAllIndiaHospitalsLive(query: string): Promise<LiveIndiaHospitalResult[]> {
  const cleanQuery = query.trim();
  if (!cleanQuery) return [];

  const searchTerm = cleanQuery.toLowerCase().includes('hospital') || cleanQuery.toLowerCase().includes('medical') || cleanQuery.toLowerCase().includes('clinic')
    ? cleanQuery
    : `${cleanQuery} hospital`;

  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(searchTerm)}&countrycodes=in&format=json&addressdetails=1&limit=20`;

  const response = await fetch(url, {
    headers: {
      Accept: 'application/json'
    }
  });

  if (!response.ok) {
    throw new Error('Live India hospital search temporarily unavailable.');
  }

  const data = await response.json();
  if (!Array.isArray(data)) return [];

  const seen = new Set<string>();
  const results: LiveIndiaHospitalResult[] = [];

  for (const item of data) {
    const addr = item.address || {};
    const rawName =
      item.name ||
      addr.hospital ||
      addr.clinic ||
      (typeof item.display_name === 'string' ? item.display_name.split(',')[0] : '');

    const name = (rawName || '').trim();
    if (!name) continue;

    const city = (addr.city || addr.town || addr.village || addr.state_district || addr.county || 'India').trim();
    const state = (addr.state || 'India').trim();
    const dedupKey = `${name.toLowerCase()}|${city.toLowerCase()}`;
    if (seen.has(dedupKey)) continue;
    seen.add(dedupKey);

    const osmId = String(item.osm_id || Date.now());
    const lowerName = name.toLowerCase();
    const hospitalType: LiveIndiaHospitalResult['hospitalType'] =
      lowerName.includes('aiims') || lowerName.includes('super') || lowerName.includes('heart') || lowerName.includes('cancer')
        ? 'Super-Specialty'
        : lowerName.includes('clinic')
        ? 'Clinic'
        : lowerName.includes('govt') || lowerName.includes('government') || lowerName.includes('district') || lowerName.includes('general')
        ? 'General'
        : 'Multi-Specialty';

    results.push({
      osmId,
      registrationNumber: `OSM-IN-${osmId}`,
      name,
      city,
      state,
      address: typeof item.display_name === 'string' ? item.display_name : `${city}, ${state}`,
      hospitalType
    });
  }

  return results;
}

export function formatHospitalDestination(hospital: {
  name?: string;
  address?: string;
  city?: string;
  state?: string;
}): string {
  const parts = [hospital.address, hospital.city, hospital.state]
    .map(p => (p || '').trim())
    .filter(Boolean);
  const unique: string[] = [];
  for (const part of parts) {
    if (!unique.some(u => u.toLowerCase() === part.toLowerCase())) {
      unique.push(part);
    }
  }
  return unique.join(', ') || hospital.name?.trim() || 'India';
}

export function getGoogleMapsDirectionsUrl(hospital: {
  name: string;
  address?: string;
  city?: string;
  state?: string;
}): string {
  const parts = [hospital.name, hospital.address, hospital.city, hospital.state, 'India']
    .map(p => (p || '').trim())
    .filter(Boolean);
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(parts.join(', '))}&travelmode=driving`;
}
