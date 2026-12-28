import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Search,
  Mic,
  ShieldCheck,
  Clock,
  MapPin,
  Store,
  List,
  ArrowRight,
  Star,
  SlidersHorizontal,
} from 'lucide-react';
import { NearbyPharmacyCardData } from '../../../data/wellnessCatalog';
import {
  isSaasDbInitialSyncDone,
  partitionPharmaciesByProximity,
  useMedNivoSaasDb,
} from '../../../services/mednivoSaasDb';
import { TwinSquareLoader } from '../../../shared/components/TwinSquareLoader';
import { getBestCoordinates, resolveExactAddress } from '../components/LocationPickerModal';
import { GoogleLivePharmacyMap } from '../components/GoogleLivePharmacyMap';

interface MobileNearbyScreenProps {
  locationText: string;
  onBack?: () => void;
  onOpenVoiceSearch?: () => void;
  onSelectPharmacy: (pharmacy: NearbyPharmacyCardData) => void;
  onOpenRequest: () => void;
}

const RADIUS_PRESETS_KM = [1, 2, 3, 5, 10, 15];

// Default area coordinate lookup for Ahmedabad neighborhoods when GPS permission isn't granted yet
const AREA_DEFAULT_COORDS: Array<{ match: string; lat: number; lng: number }> = [
  { match: 'soni', lat: 23.0631435, lng: 72.5663717 },
  { match: 'vadaj', lat: 23.0631435, lng: 72.5663717 },
  { match: 'vastrapur', lat: 23.0350, lng: 72.5293 },
  { match: 'navrangpura', lat: 23.0365, lng: 72.5611 },
  { match: 'satellite', lat: 23.0260, lng: 72.5240 },
  { match: 'bodakdev', lat: 23.0405, lng: 72.5070 },
];

function getDefaultCoordsForLocation(loc: string): { lat: number; lng: number } {
  const lower = loc.toLowerCase();
  const hit = AREA_DEFAULT_COORDS.find(a => lower.includes(a.match));
  return hit ? { lat: hit.lat, lng: hit.lng } : { lat: 23.0631435, lng: 72.5663717 };
}

export const MobileNearbyScreen: React.FC<MobileNearbyScreenProps> = ({
  locationText,
  onBack,
  onOpenVoiceSearch,
  onSelectPharmacy,
  onOpenRequest,
}) => {
  const [query, setQuery] = useState('');
  const [radiusKm, setRadiusKm] = useState<number>(3);
  const [filterVerified, setFilterVerified] = useState(false);
  const [filter24x7, setFilter24x7] = useState(false);
  const [filterOpenNow, setFilterOpenNow] = useState(true);
  const [showListView, setShowListView] = useState(false);
  const [selectedPharmacyIdx, setSelectedPharmacyIdx] = useState(0);
  const [liveCoords, setLiveCoords] = useState<{ lat: number; lng: number }>(() =>
    getDefaultCoordsForLocation(locationText)
  );
  const [liveMapPlace, setLiveMapPlace] = useState<string>(locationText);
  const [isLocating, setIsLocating] = useState(false);

  useEffect(() => {
    setLiveMapPlace(locationText);
    setLiveCoords(getDefaultCoordsForLocation(locationText));
  }, [locationText]);

  // Auto-lock GPS coordinates on open so user's exact location & nearby MedNivo partner pharmacies show cleanly
  useEffect(() => {
    let active = true;
    getBestCoordinates()
      .then(async coords => {
        if (!active) return;
        setLiveCoords({ lat: coords.latitude, lng: coords.longitude });
        const resolved = await resolveExactAddress(coords.latitude, coords.longitude, coords.accuracy);
        if (active && resolved) setLiveMapPlace(resolved);
      })
      .catch(() => {
        // Fallback coordinates retained cleanly
      });
    return () => {
      active = false;
    };
  }, []);

  const handleRecenterGps = async () => {
    setIsLocating(true);
    try {
      const coords = await getBestCoordinates();
      setLiveCoords({ lat: coords.latitude, lng: coords.longitude });
      const resolved = await resolveExactAddress(coords.latitude, coords.longitude, coords.accuracy);
      if (resolved) setLiveMapPlace(resolved);
    } catch {
      // Retain current coordinates if browser blocks GPS
    } finally {
      setIsLocating(false);
    }
  };

  const [saasDb] = useMedNivoSaasDb();
  // Filter nearby pharmacies live from MedNivo SaaS DB by user-defined radius (km -> meters), search text, and chips
  const { nearbyPharmacies, otherPharmacies, allPharmacies } = partitionPharmaciesByProximity(
    saasDb,
    liveMapPlace || locationText,
    radiusKm,
    liveCoords
  );

  const applyChipAndQuery = (list: NearbyPharmacyCardData[]) =>
    list.filter(ph => {
      if (filter24x7 && !ph.isOpen24x7) return false;
      if (filterVerified && !ph.rxUploadSupported) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          ph.name.toLowerCase().includes(q) ||
          ph.branchName.toLowerCase().includes(q) ||
          ph.address.toLowerCase().includes(q)
        );
      }
      return true;
    });

  const filtered = applyChipAndQuery(nearbyPharmacies);
  const exploreOtherList = applyChipAndQuery(otherPharmacies);

  const activePharmacy = filtered[selectedPharmacyIdx] || filtered[0] || null;
  const googleMapsExternalUrl = `https://www.google.com/maps/search/pharmacy/@${liveCoords.lat},${liveCoords.lng},15z`;

  return (
    <div className="flex-1 flex flex-col bg-[#FAF8FF] text-slate-900 overflow-hidden relative">
      {/* Compact Top Search + Radius Selector + Filter Chips */}
      <div className="px-3.5 pt-2.5 pb-2 space-y-2 bg-white border-b border-purple-100 shrink-0 z-20">
        {/* Search Row */}
        <div className="flex items-center gap-2">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Go back"
              className="w-8 h-8 rounded-xl bg-[#FAF8FF] border border-purple-200 flex items-center justify-center text-purple-600 hover:bg-purple-50 transition shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <div className="flex-1 flex items-center bg-[#FAF8FF] border border-purple-200 focus-within:border-purple-500 rounded-full px-3 py-1.5 shadow-2xs">
            <Search className="w-3.5 h-3.5 text-slate-400 mr-2 shrink-0" />
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search MedNivo pharmacy, area, or medicine"
              className="w-full bg-transparent text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            {onOpenVoiceSearch && (
              <button
                type="button"
                onClick={onOpenVoiceSearch}
                aria-label="Voice Search"
                className="p-1 text-purple-600 hover:bg-purple-100 rounded-full transition shrink-0 cursor-pointer"
              >
                <Mic className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowListView(v => !v)}
            title={showListView ? 'Show Google Map' : 'Show Pharmacy List'}
            className="px-2.5 py-1.5 rounded-xl bg-purple-50 border border-purple-200 text-purple-700 text-[11px] font-extrabold flex items-center space-x-1 shrink-0 hover:bg-purple-100 transition cursor-pointer"
          >
            {showListView ? <MapPin className="w-3.5 h-3.5" /> : <List className="w-3.5 h-3.5" />}
            <span>{showListView ? 'Map' : 'List'}</span>
          </button>
        </div>

        {/* User-Defined Discovery Radius Control */}
        <div className="px-2.5 py-2 rounded-2xl bg-[#FAF8FF] border border-purple-100 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold text-purple-800 flex items-center space-x-1 whitespace-nowrap shrink-0">
              <SlidersHorizontal className="w-3 h-3 text-purple-600 shrink-0" />
              <span>Radius: {radiusKm} km</span>
            </span>
            <div className="flex items-center space-x-1 overflow-x-auto no-scrollbar">
              {RADIUS_PRESETS_KM.map(km => (
                <button
                  key={km}
                  type="button"
                  onClick={() => setRadiusKm(km)}
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold whitespace-nowrap shrink-0 transition cursor-pointer ${
                    radiusKm === km
                      ? 'bg-purple-600 text-white shadow-2xs'
                      : 'bg-white border border-purple-100 text-slate-600 hover:bg-purple-50'
                  }`}
                >
                  {km}km
                </button>
              ))}
            </div>
          </div>
          <input
            type="range"
            min={0.5}
            max={15}
            step={0.5}
            value={radiusKm}
            onChange={e => setRadiusKm(Number(e.target.value))}
            aria-label="Select discovery radius in kilometers"
            className="w-full accent-purple-600 cursor-pointer h-1.5 block"
          />
        </div>

        {/* Filter Chips & Online Count Strip */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-extrabold whitespace-nowrap shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>{filtered.length} MedNivo stores</span>
            </span>

            <button
              type="button"
              onClick={() => setFilterVerified(v => !v)}
              className={`px-2.5 py-1 rounded-full border text-[10px] font-bold flex items-center space-x-1 whitespace-nowrap shrink-0 transition cursor-pointer ${
                filterVerified
                  ? 'bg-purple-600 text-white border-purple-600'
                  : 'bg-white text-slate-700 border-purple-200'
              }`}
            >
              <ShieldCheck className="w-3 h-3" />
              <span>Verified</span>
            </button>

            <button
              type="button"
              onClick={() => setFilter24x7(v => !v)}
              className={`px-2.5 py-1 rounded-full border text-[10px] font-bold flex items-center space-x-1 whitespace-nowrap shrink-0 transition cursor-pointer ${
                filter24x7
                  ? 'bg-purple-600 text-white border-purple-600'
                  : 'bg-white text-slate-700 border-purple-200'
              }`}
            >
              <Clock className="w-3 h-3" />
              <span>24/7</span>
            </button>

            <button
              type="button"
              onClick={() => setFilterOpenNow(v => !v)}
              className={`px-2.5 py-1 rounded-full border text-[10px] font-bold whitespace-nowrap shrink-0 transition cursor-pointer ${
                filterOpenNow
                  ? 'bg-purple-600 text-white border-purple-600'
                  : 'bg-white text-slate-700 border-purple-200'
              }`}
            >
              Open Now
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenRequest}
            className="text-[10px] font-extrabold text-purple-600 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Ask all →
          </button>
        </div>
      </div>

      {/* Real Google Maps Tile View with User Location + MedNivo Software Pharmacy Pins OR List View */}
      {!showListView ? (
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <div className="flex-1 relative min-h-[260px] overflow-hidden">
            <GoogleLivePharmacyMap
              centerLat={liveCoords.lat}
              centerLng={liveCoords.lng}
              locationLabel={liveMapPlace}
              radiusKm={radiusKm}
              pharmacies={filtered}
              selectedPharmacyId={activePharmacy?.id}
              onSelectPharmacyMarker={(_ph, idx) => setSelectedPharmacyIdx(idx)}
              onRecenterGps={handleRecenterGps}
              isLocating={isLocating}
              externalMapsUrl={googleMapsExternalUrl}
            />
          </div>

          {/* Docked Bottom Pharmacy Selector & Direct Order Card */}
          <div className="shrink-0 bg-white border-t border-purple-100 px-3 py-2.5 space-y-2 shadow-sm">
            {filtered.length > 0 && (
              <div className="flex items-center space-x-1.5 overflow-x-auto no-scrollbar">
                {filtered.map((ph, idx) => (
                  <button
                    key={ph.id}
                    type="button"
                    onClick={() => setSelectedPharmacyIdx(idx)}
                    className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold shrink-0 border transition cursor-pointer ${
                      (activePharmacy?.id || '') === ph.id
                        ? 'bg-purple-600 text-white border-purple-600'
                        : 'bg-[#FAF8FF] text-slate-700 border-purple-200 hover:bg-purple-50'
                    }`}
                  >
                    {ph.name.split(' ')[0]} • {ph.distanceDisplay}
                  </button>
                ))}
              </div>
            )}

            {activePharmacy ? (
              <div
                onClick={() => onSelectPharmacy(activePharmacy)}
                className="p-2.5 rounded-2xl bg-[#FAF8FF] border border-purple-200 hover:border-purple-400 flex items-center justify-between gap-2.5 cursor-pointer transition"
              >
                <div className="flex items-center space-x-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0">
                    <Store className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center space-x-1.5">
                      <span className="text-xs font-black text-slate-900 truncate">
                        {activePharmacy.name}
                      </span>
                      {activePharmacy.isAcceptingOrders === false ? (
                        <span className="px-1.5 py-0.5 rounded bg-rose-100 border border-rose-300 text-[9px] font-black text-rose-800 shrink-0">
                          Currently Not Accepting Orders
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[9px] font-extrabold text-emerald-700 shrink-0">
                          MedNivo Store
                        </span>
                      )}
                      <span className="text-[10px] font-bold text-amber-500 shrink-0">
                        ★ {activePharmacy.googleRating}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 truncate">
                      {activePharmacy.distanceDisplay} • {activePharmacy.deliveryEtaMins}m delivery • {activePharmacy.address}
                    </p>
                  </div>
                </div>
                <span className="px-3 py-1.5 rounded-xl bg-purple-600 text-white text-[11px] font-extrabold shrink-0">
                  Buy Online →
                </span>
              </div>
            ) : !isSaasDbInitialSyncDone() ? (
              <div className="p-3 rounded-2xl bg-white border border-purple-100 flex items-center justify-center">
                <TwinSquareLoader size="sm" label="Finding nearby pharmacies..." />
              </div>
            ) : allPharmacies.length === 0 ? (
              <div className="p-2.5 rounded-2xl bg-amber-50 border border-amber-200">
                <span className="text-xs font-black text-amber-900">
                  No registered pharmacy found
                </span>
              </div>
            ) : (
              <div className="p-2.5 rounded-2xl bg-amber-50 border border-amber-200 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-amber-900">
                    No nearby pharmacy found within {radiusKm} km
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowListView(true)}
                    className="px-3 py-1 rounded-xl bg-purple-600 text-white text-[11px] font-extrabold shrink-0 cursor-pointer"
                  >
                    Other Registered Pharmacies ({exploreOtherList.length})
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Scrollable List View Filtered by Selected Radius */
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              MedNivo Pharmacies within {radiusKm} km ({filtered.length})
            </h3>
            <button
              type="button"
              onClick={() => setShowListView(false)}
              className="text-xs font-extrabold text-purple-600 flex items-center space-x-1 cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Google Map</span>
            </button>
          </div>

          {filtered.length === 0 ? (
            <div className="space-y-3">
              {allPharmacies.length === 0 ? (
                <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 text-center space-y-2">
                  <p className="text-sm font-black text-amber-900">
                    No registered pharmacy found
                  </p>
                  <p className="text-xs font-semibold text-amber-800">
                    No registered pharmacy is currently available in the MedNivo database.
                  </p>
                </div>
              ) : (
                <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 text-center space-y-2">
                  <p className="text-sm font-black text-amber-900">
                    No nearby pharmacy found
                  </p>
                  <p className="text-xs font-semibold text-amber-800">
                    No nearby pharmacy is available inside {radiusKm} km radius. Other registered pharmacies with MedNivo are listed below:
                  </p>
                </div>
              )}

              {exploreOtherList.length > 0 && (
                <div className="space-y-2.5">
                  <h4 className="text-xs font-black uppercase tracking-wider text-purple-700">
                    Other Registered Pharmacies on MedNivo ({exploreOtherList.length})
                  </h4>
                  {exploreOtherList.map(ph => (
                    <div
                      key={ph.id}
                      onClick={() => onSelectPharmacy(ph)}
                      className="p-4 rounded-2xl bg-white border border-purple-100 hover:border-purple-400 shadow-xs space-y-2 cursor-pointer transition"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center space-x-1.5 flex-wrap gap-y-1">
                            <h4 className="text-sm font-black text-slate-900 truncate">{ph.name}</h4>
                            {ph.isAcceptingOrders === false ? (
                              <span className="px-2 py-0.5 rounded bg-rose-100 border border-rose-300 text-[9px] font-black text-rose-800 shrink-0">
                                Currently Not Accepting Orders
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.5 rounded bg-purple-50 border border-purple-200 text-[9px] font-extrabold text-purple-700 shrink-0">
                                Other Area
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 line-clamp-1">{ph.address}</p>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 text-[10px] font-extrabold shrink-0">
                          {ph.distanceDisplay}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-1 text-xs font-bold">
                        <span className="text-amber-500 flex items-center space-x-1">
                          <Star className="w-3.5 h-3.5 fill-amber-400" />
                          <span className="text-slate-800">{ph.googleRating}</span>
                        </span>
                        <span className="text-purple-600 flex items-center space-x-1">
                          <span>Explore Store</span>
                          <ArrowRight className="w-3 h-3" />
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            filtered.map(ph => (
              <div
                key={ph.id}
                onClick={() => onSelectPharmacy(ph)}
                className="p-4 rounded-2xl bg-white border border-purple-100 hover:border-purple-400 shadow-xs space-y-2 cursor-pointer transition"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center space-x-1.5">
                      <h4 className="text-sm font-black text-slate-900 truncate">{ph.name}</h4>
                      <span className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[9px] font-extrabold text-emerald-700 shrink-0">
                        MedNivo
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 line-clamp-1">{ph.address}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 text-[10px] font-extrabold shrink-0">
                    {ph.distanceDisplay}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-1 text-xs font-bold">
                  <span className="text-amber-500 flex items-center space-x-1">
                    <Star className="w-3.5 h-3.5 fill-amber-400" />
                    <span className="text-slate-800">{ph.googleRating}</span>
                    <span className="text-slate-400">({ph.googleReviewsCount})</span>
                  </span>
                  <span className="text-purple-600 flex items-center space-x-1">
                    <span>Buy Online</span>
                    <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
