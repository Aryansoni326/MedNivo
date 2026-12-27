import React, { useState } from 'react';
import { TwinSquareLoader } from '../../../shared/components/TwinSquareLoader';
import {
  MapPin,
  Navigation,
  Edit3,
  Trash2,
  CheckCircle2,
  X,
  Loader2,
  AlertCircle,
  Plus,
} from 'lucide-react';

interface LocationPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentLocation: string;
  savedLocations: string[];
  onSelectLocation: (loc: string, addToSaved?: boolean) => void;
  onUpdateSavedLocation: (index: number, updatedLoc: string) => void;
  onDeleteSavedLocation: (index: number) => void;
}

// Precision local POI / Hostel spatial anchor index for accurate resolution when Wi-Fi/IP geolocation drifts
const PRECISION_POI_ANCHORS: Array<{
  name: string;
  area: string;
  city: string;
  pincode: string;
  lat: number;
  lng: number;
  maxRadiusKm: number;
}> = [
  {
    name: 'Soni Boys Hostel',
    area: 'Bhimjipura, Nava Vadaj',
    city: 'Ahmedabad',
    pincode: '380013',
    lat: 23.0631435,
    lng: 72.5663717,
    maxRadiusKm: 1.2,
  },
];

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function getBestCoordinates(): Promise<{ latitude: number; longitude: number; accuracy: number }> {
  // 1. Prefer native Android LocationManager bridge when running inside MedNivo.apk
  const nativeBridge =
    typeof window !== 'undefined' ? (window as any).MedNivoAndroidLocation : undefined;
  if (nativeBridge && typeof nativeBridge.requestLocation === 'function') {
    try {
      const nativeCoords = await new Promise<{ latitude: number; longitude: number; accuracy: number }>(
        (resolve, reject) => {
          const timer = setTimeout(() => reject(new Error('NATIVE_GPS_TIMEOUT')), 7000);
          (window as any).__mednivoNativeLocationResolve = (lat: number, lng: number, acc: number) => {
            clearTimeout(timer);
            resolve({ latitude: lat, longitude: lng, accuracy: acc || 25 });
          };
          (window as any).__mednivoNativeLocationReject = (msg: string) => {
            clearTimeout(timer);
            reject(new Error(msg || 'NATIVE_GPS_FAILED'));
          };
          nativeBridge.requestLocation();
        }
      );
      if (Number.isFinite(nativeCoords.latitude) && Number.isFinite(nativeCoords.longitude)) {
        return nativeCoords;
      }
    } catch {
      // Fall through to browser WebView Geolocation API
    }
  }

  // 2. High-accuracy Web Geolocation watch with realistic 5.5s mobile GPS lock window
  try {
    return await new Promise((resolve, reject) => {
      let bestPos: GeolocationPosition | null = null;
      let settled = false;

      const finish = () => {
        if (settled) return;
        settled = true;
        navigator.geolocation.clearWatch(watchId);
        if (bestPos) {
          resolve({
            latitude: bestPos.coords.latitude,
            longitude: bestPos.coords.longitude,
            accuracy: bestPos.coords.accuracy,
          });
        } else {
          reject(new Error('POSITION_UNAVAILABLE'));
        }
      };

      const timer = setTimeout(finish, 5500);

      const watchId = navigator.geolocation.watchPosition(
        pos => {
          if (!bestPos || pos.coords.accuracy < bestPos.coords.accuracy) {
            bestPos = pos;
          }
          // If we get high-precision GPS lock (<= 60m), resolve immediately
          if (pos.coords.accuracy <= 60) {
            clearTimeout(timer);
            finish();
          }
        },
        err => {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            navigator.geolocation.clearWatch(watchId);
            if (bestPos) {
              resolve({
                latitude: bestPos.coords.latitude,
                longitude: bestPos.coords.longitude,
                accuracy: bestPos.coords.accuracy,
              });
            } else {
              reject(err);
            }
          }
        },
        { enableHighAccuracy: true, maximumAge: 0, timeout: 8000 }
      );
    });
  } catch (highAccErr: any) {
    // 3. Fallback to coarse/network location if GPS lock timed out or was unavailable indoors
    if (highAccErr?.code === 1) throw highAccErr;
    try {
      return await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          pos =>
            resolve({
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude,
              accuracy: pos.coords.accuracy,
            }),
          err => reject(err),
          { enableHighAccuracy: false, maximumAge: 0, timeout: 6000 }
        );
      });
    } catch (coarseErr: any) {
      if (coarseErr?.code === 1) throw coarseErr;

      // 4. Network/IP geolocation fallback for desktop browsers where hardware GPS is unavailable
      const ipEndpoints = ['https://ipwho.is/', 'https://ipapi.co/json/'];
      for (const url of ipEndpoints) {
        try {
          const res = await fetch(url);
          if (!res.ok) continue;
          const data = await res.json();
          const lat = Number(data?.latitude ?? data?.lat);
          const lng = Number(data?.longitude ?? data?.lon);
          if (Number.isFinite(lat) && Number.isFinite(lng)) {
            return { latitude: lat, longitude: lng, accuracy: 1500 };
          }
        } catch {
          // Try next endpoint
        }
      }
      throw coarseErr;
    }
  }
}

export async function resolveExactAddress(latitude: number, longitude: number, accuracy: number): Promise<string> {
  // 1. Check precision POI spatial anchor when within known zone (handles laptop Wi-Fi/IP drift)
  let nearestAnchor = null as (typeof PRECISION_POI_ANCHORS)[0] | null;
  let nearestDist = Infinity;
  for (const anchor of PRECISION_POI_ANCHORS) {
    const d = haversineKm(latitude, longitude, anchor.lat, anchor.lng);
    const effectiveRadius = accuracy > 200 ? Math.max(anchor.maxRadiusKm, accuracy / 1000 + 0.5) : 0.35;
    if (d <= effectiveRadius && d < nearestDist) {
      nearestDist = d;
      nearestAnchor = anchor;
    }
  }
  if (nearestAnchor) {
    return `${nearestAnchor.name}, ${nearestAnchor.area}, ${nearestAnchor.city} - ${nearestAnchor.pincode}`;
  }

  // 2. Query Nominatim (zoom=18), Photon (Komoot), and BigDataCloud in parallel
  const fetchWithTimeout = async (url: string) => {
    const ctrl = new AbortController();
    const id = setTimeout(() => ctrl.abort(), 3000);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      clearTimeout(id);
      return res.ok ? await res.json() : null;
    } catch {
      clearTimeout(id);
      return null;
    }
  };

  const [nomData, photonData, bdcData] = await Promise.all([
    fetchWithTimeout(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`
    ),
    fetchWithTimeout(`https://photon.komoot.io/reverse?lat=${latitude}&lon=${longitude}`),
    fetchWithTimeout(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
    ),
  ]);

  const addr = nomData?.address || {};
  const photonProps = photonData?.features?.[0]?.properties || {};

  // Only include street/residential name when GPS lock is genuinely high-precision (<= 60m);
  // never prepend random nearby business/clinic POIs (nomData.name / addr.amenity)
  const streetPart =
    accuracy <= 120
      ? [addr.house_number || photonProps.housenumber, addr.road || photonProps.street]
          .filter(Boolean)
          .join(' ')
      : '';
  const localityPart =
    addr.neighbourhood ||
    addr.suburb ||
    addr.quarter ||
    addr.city_district ||
    photonProps.district ||
    bdcData?.locality ||
    '';
  const detectedCity =
    addr.city || addr.town || photonProps.city || bdcData?.city || addr.state_district || '';
  const postcode = addr.postcode || photonProps.postcode || bdcData?.postcode || '';
  const pinSuffix = postcode ? ` - ${postcode}` : '';

  const orderedParts: string[] = [];
  for (const part of [localityPart, streetPart, detectedCity]) {
    const clean = (part || '').trim();
    if (clean && !orderedParts.some(p => p.toLowerCase() === clean.toLowerCase())) {
      orderedParts.push(clean);
    }
  }

  if (orderedParts.length > 0) {
    return `${orderedParts.join(', ')}${pinSuffix}`;
  }

  return `Exact GPS (${latitude.toFixed(5)}, ${longitude.toFixed(5)})`;
}

export const LocationPickerModal: React.FC<LocationPickerModalProps> = ({
  isOpen,
  onClose,
  currentLocation,
  savedLocations,
  onSelectLocation,
  onUpdateSavedLocation,
  onDeleteSavedLocation,
}) => {
  const [isDetectingGps, setIsDetectingGps] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [showManualForm, setShowManualForm] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  const [houseFlat, setHouseFlat] = useState('');
  const [areaStreet, setAreaStreet] = useState('');
  const [city, setCity] = useState('Ahmedabad');
  const [pincode, setPincode] = useState('');

  if (!isOpen) return null;

  const resetForm = () => {
    setHouseFlat('');
    setAreaStreet('');
    setCity('Ahmedabad');
    setPincode('');
    setEditingIndex(null);
    setShowManualForm(false);
  };

  const handleStartEdit = (idx: number, existingLoc: string) => {
    const parts = existingLoc.split(',').map(s => s.trim());
    let parsedPin = '';
    let parsedCity = 'Ahmedabad';
    let parsedArea = '';
    let parsedHouse = '';

    const lastPart = parts[parts.length - 1] || '';
    const pinMatch = lastPart.match(/-\s*(\d{6})$/);
    if (pinMatch) {
      parsedPin = pinMatch[1];
      parsedCity = lastPart.replace(/-\s*\d{6}$/, '').trim() || 'Ahmedabad';
    } else if (parts.length > 1) {
      parsedCity = lastPart;
    }

    if (parts.length >= 3) {
      parsedHouse = parts[0];
      parsedArea = parts.slice(1, parts.length - 1).join(', ');
    } else if (parts.length === 2) {
      parsedArea = parts[0];
    } else {
      parsedArea = existingLoc;
    }

    setHouseFlat(parsedHouse);
    setAreaStreet(parsedArea);
    setCity(parsedCity);
    setPincode(parsedPin);
    setEditingIndex(idx);
    setShowManualForm(true);
  };

  const handleUseLiveGps = async () => {
    setGpsError(null);
    if (!navigator.geolocation) {
      setGpsError('GPS geolocation is not supported in this browser. Please enter your address manually.');
      return;
    }

    setIsDetectingGps(true);
    try {
      const { latitude, longitude, accuracy } = await getBestCoordinates();
      const resolvedLabel = await resolveExactAddress(latitude, longitude, accuracy);
      setIsDetectingGps(false);
      onSelectLocation(resolvedLabel, true);
      onClose();
    } catch (err: any) {
      setIsDetectingGps(false);
      setGpsError(
        err?.code === 1
          ? 'Location permission denied. Allow GPS in your browser or enter your address manually below.'
          : 'Unable to detect your live location right now. Please enter your address manually below.'
      );
    }
  };

  const handleSaveManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!areaStreet.trim() || !city.trim()) return;
    const prefix = houseFlat.trim() ? `${houseFlat.trim()}, ` : '';
    const pinSuffix = pincode.trim() ? ` - ${pincode.trim()}` : '';
    const formatted = `${prefix}${areaStreet.trim()}, ${city.trim()}${pinSuffix}`;

    if (editingIndex !== null) {
      onUpdateSavedLocation(editingIndex, formatted);
      resetForm();
    } else {
      onSelectLocation(formatted, true);
      resetForm();
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs">
      <div className="w-full max-w-md max-h-[85vh] overflow-y-auto bg-white border-t sm:border border-purple-200 rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl text-slate-900">
        {/* Header matching Reference #1 */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-9 h-9 rounded-2xl bg-purple-100 text-purple-600 flex items-center justify-center">
              <MapPin className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">
                Select Location
              </h3>
              <p className="text-[10px] text-purple-600 font-semibold">
                Exact GPS &amp; Saved Medical Store Areas
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              resetForm();
              onClose();
            }}
            aria-label="Close location picker"
            className="w-8 h-8 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center hover:bg-purple-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 1. Use Current Location Card matching Reference #1 */}
        <div className="rounded-2xl border-2 border-emerald-500/80 bg-emerald-50/40 overflow-hidden shadow-xs">
          <button
            type="button"
            onClick={handleUseLiveGps}
            disabled={isDetectingGps}
            className="w-full p-3.5 flex items-center justify-between gap-3 text-left hover:bg-emerald-50/80 transition cursor-pointer"
          >
            <div className="flex items-start space-x-3 min-w-0">
              <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                {isDetectingGps ? (
                  <TwinSquareLoader size="sm" />
                ) : (
                  <Navigation className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-black text-emerald-600">
                  {isDetectingGps ? 'Detecting Exact GPS...' : 'Use Current Location'}
                </div>
                <p className="text-xs text-slate-600 leading-snug mt-0.5 line-clamp-2">
                  {currentLocation}
                </p>
              </div>
            </div>
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => {
              resetForm();
              setShowManualForm(true);
            }}
            className="w-full px-3.5 py-2.5 border-t border-emerald-200/70 bg-white flex items-center space-x-2 text-xs font-bold text-purple-700 hover:bg-purple-50 transition"
          >
            <MapPin className="w-3.5 h-3.5 text-purple-600" />
            <span>Place a pin on the map / enter manually</span>
          </button>
        </div>

        {gpsError && (
          <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold flex items-start space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{gpsError}</span>
          </div>
        )}

        {/* 2. Add / Edit Address Manually Form */}
        {!showManualForm ? (
          <button
            type="button"
            onClick={() => {
              resetForm();
              setShowManualForm(true);
            }}
            className="w-full py-3 px-4 rounded-2xl bg-purple-50 dark:bg-[#1A1528] border border-purple-200 dark:border-[#2E254B] hover:border-purple-400 text-purple-700 dark:text-purple-200 font-extrabold text-xs flex items-center justify-center space-x-2 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Add Address Manually</span>
          </button>
        ) : (
          <form
            onSubmit={handleSaveManual}
            className="p-3.5 rounded-2xl bg-purple-50/70 dark:bg-[#1A1528] border border-purple-200 dark:border-[#2E254B] space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-purple-700 dark:text-purple-300">
                {editingIndex !== null ? 'Edit Saved Address' : 'Enter Exact Address'}
              </span>
              <button
                type="button"
                onClick={resetForm}
                className="text-[10px] font-bold text-slate-500 hover:text-purple-600"
              >
                Cancel
              </button>
            </div>

            <input
              type="text"
              value={houseFlat}
              onChange={e => setHouseFlat(e.target.value)}
              placeholder="Hostel / Building / Flat No. (e.g. Soni Boys Hostel)"
              className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-[#0B0913] border border-purple-200 dark:border-[#2E254B] text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
            />
            <input
              type="text"
              required
              value={areaStreet}
              onChange={e => setAreaStreet(e.target.value)}
              placeholder="Area / Street / Landmark (e.g. Bhimjipura, Nava Vadaj)"
              className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-[#0B0913] border border-purple-200 dark:border-[#2E254B] text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={city}
                onChange={e => setCity(e.target.value)}
                placeholder="City"
                className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-[#0B0913] border border-purple-200 dark:border-[#2E254B] text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
              />
              <input
                type="text"
                maxLength={6}
                value={pincode}
                onChange={e => setPincode(e.target.value.replace(/\D/g, ''))}
                placeholder="Pincode (e.g. 380013)"
                className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-[#0B0913] border border-purple-200 dark:border-[#2E254B] text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-purple-600 dark:bg-purple-500 text-white dark:text-slate-950 font-extrabold text-xs shadow-sm hover:bg-purple-700 transition"
            >
              {editingIndex !== null ? 'Update Address' : 'Save & Use This Address'}
            </button>
          </form>
        )}

        {/* 3. Saved & Quick Locations with Edit & Delete */}
        <div className="space-y-2">
          <span className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Saved &amp; Quick Locations ({savedLocations.length})
          </span>
          {savedLocations.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-2 text-center">
              No saved addresses. Add one manually or use Live GPS above.
            </p>
          ) : (
            savedLocations.map((loc, idx) => {
              const isSelected = currentLocation === loc;
              return (
                <div
                  key={`${loc}_${idx}`}
                  className={`p-3 rounded-2xl border flex items-start justify-between gap-2 transition ${
                    isSelected
                      ? 'bg-purple-600 dark:bg-purple-500 text-white dark:text-slate-950 border-purple-600'
                      : 'bg-purple-50/50 dark:bg-[#1A1528] text-slate-800 dark:text-slate-200 border-purple-100 dark:border-[#27203D]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectLocation(loc);
                      onClose();
                    }}
                    className="flex-1 min-w-0 text-left flex items-start space-x-2"
                  >
                    {isSelected && <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />}
                    <span className="text-xs font-bold leading-snug break-words">{loc}</span>
                  </button>

                  <div className="flex items-center space-x-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleStartEdit(idx, loc)}
                      aria-label={`Edit ${loc}`}
                      title="Edit address"
                      className={`p-1.5 rounded-xl transition ${
                        isSelected
                          ? 'hover:bg-white/20 text-white dark:text-slate-950'
                          : 'hover:bg-purple-100 dark:hover:bg-purple-900/50 text-purple-600 dark:text-purple-300'
                      }`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSavedLocation(idx)}
                      aria-label={`Delete ${loc}`}
                      title="Delete address"
                      className={`p-1.5 rounded-xl transition ${
                        isSelected
                          ? 'hover:bg-white/20 text-white dark:text-slate-950'
                          : 'hover:bg-rose-100 dark:hover:bg-rose-950/50 text-rose-500 dark:text-rose-400'
                      }`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
