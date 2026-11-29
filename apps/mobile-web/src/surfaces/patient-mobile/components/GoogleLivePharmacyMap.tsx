import React, { useState, useRef, useEffect } from 'react';
import { Store, Plus, Minus, Layers, LocateFixed, ExternalLink, Loader2 } from 'lucide-react';
import { NearbyPharmacyCardData } from '../../../data/wellnessCatalog';

interface GoogleLivePharmacyMapProps {
  centerLat: number;
  centerLng: number;
  locationLabel: string;
  radiusKm: number;
  pharmacies: NearbyPharmacyCardData[];
  selectedPharmacyId?: string;
  onSelectPharmacyMarker: (pharmacy: NearbyPharmacyCardData, idx: number) => void;
  onRecenterGps: () => void;
  isLocating?: boolean;
  externalMapsUrl: string;
}

const TILE_SIZE = 256;

function latLngToWorldPixel(lat: number, lng: number, zoom: number) {
  const scale = TILE_SIZE * Math.pow(2, zoom);
  const sinLat = Math.sin((lat * Math.PI) / 180);
  const clampedSin = Math.min(Math.max(sinLat, -0.9999), 0.9999);
  const x = ((lng + 180) / 360) * scale;
  const y = (0.5 - Math.log((1 + clampedSin) / (1 - clampedSin)) / (4 * Math.PI)) * scale;
  return { x, y };
}

/** Offset a coordinate by distance (meters) and bearing (degrees) so dummy MedNivo partner stores sit accurately on the map around the user */
function offsetLatLng(lat: number, lng: number, distanceMeters: number, bearingDeg: number) {
  const R = 6378137;
  const brng = (bearingDeg * Math.PI) / 180;
  const dLat = (distanceMeters * Math.cos(brng)) / R;
  const dLng = (distanceMeters * Math.sin(brng)) / (R * Math.cos((lat * Math.PI) / 180));
  return {
    lat: lat + (dLat * 180) / Math.PI,
    lng: lng + (dLng * 180) / Math.PI,
  };
}

function getZoomForRadius(km: number): number {
  if (km <= 1) return 15;
  if (km <= 2.5) return 14;
  if (km <= 5) return 13;
  if (km <= 10) return 12;
  return 11;
}

const PHARMACY_BEARINGS = [38, 125, 215, 302, 72, 168, 258, 342];

export const GoogleLivePharmacyMap: React.FC<GoogleLivePharmacyMapProps> = ({
  centerLat,
  centerLng,
  locationLabel,
  radiusKm,
  pharmacies,
  selectedPharmacyId,
  onSelectPharmacyMarker,
  onRecenterGps,
  isLocating = false,
  externalMapsUrl,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 410, height: 340 });
  const [zoom, setZoom] = useState<number>(() => getZoomForRadius(radiusKm));
  const [panOffset, setPanOffset] = useState({ dx: 0, dy: 0 });
  const [mapType, setMapType] = useState<'roadmap' | 'hybrid'>('roadmap');
  const draggingRef = useRef<{ startX: number; startY: number; origDx: number; origDy: number } | null>(null);

  useEffect(() => {
    setZoom(getZoomForRadius(radiusKm));
    setPanOffset({ dx: 0, dy: 0 });
  }, [radiusKm, centerLat, centerLng]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize({ width: rect.width, height: rect.height });
      }
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);

  const userWorld = latLngToWorldPixel(centerLat, centerLng, zoom);
  const viewCenterX = userWorld.x - panOffset.dx;
  const viewCenterY = userWorld.y - panOffset.dy;

  const topLeftX = viewCenterX - size.width / 2;
  const topLeftY = viewCenterY - size.height / 2;

  // Determine Google Map tiles covering the viewport
  const maxTileIdx = Math.pow(2, zoom) - 1;
  const startCol = Math.floor(topLeftX / TILE_SIZE);
  const endCol = Math.floor((topLeftX + size.width) / TILE_SIZE);
  const startRow = Math.max(0, Math.floor(topLeftY / TILE_SIZE));
  const endRow = Math.min(maxTileIdx, Math.floor((topLeftY + size.height) / TILE_SIZE));

  const tiles: Array<{ col: number; row: number; left: number; top: number; url: string }> = [];
  const lyrs = mapType === 'roadmap' ? 'm' : 'y';
  for (let col = startCol; col <= endCol; col++) {
    const wrappedCol = ((col % (maxTileIdx + 1)) + (maxTileIdx + 1)) % (maxTileIdx + 1);
    for (let row = startRow; row <= endRow; row++) {
      const server = Math.abs(col + row) % 4;
      tiles.push({
        col,
        row,
        left: col * TILE_SIZE - topLeftX,
        top: row * TILE_SIZE - topLeftY,
        url: `https://mt${server}.google.com/vt/lyrs=${lyrs}&hl=en&x=${wrappedCol}&y=${row}&z=${zoom}`,
      });
    }
  }

  // True Mercator meters-per-pixel for the user's latitude
  const metersPerPixel = (156543.03392 * Math.cos((centerLat * Math.PI) / 180)) / Math.pow(2, zoom);
  const radiusPx = Math.max(24, (radiusKm * 1000) / Math.max(0.01, metersPerPixel));

  const userScreenX = userWorld.x - topLeftX;
  const userScreenY = userWorld.y - topLeftY;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, a')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origDx: panOffset.dx,
      origDy: panOffset.dy,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    setPanOffset({
      dx: draggingRef.current.origDx + (e.clientX - draggingRef.current.startX),
      dy: draggingRef.current.origDy + (e.clientY - draggingRef.current.startY),
    });
  };

  const handlePointerUp = () => {
    draggingRef.current = null;
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className="relative w-full h-full overflow-hidden bg-[#ECEAF4] select-none touch-none cursor-grab active:cursor-grabbing"
    >
      {/* Real Google Maps Tile Layer */}
      <div className="absolute inset-0 pointer-events-none">
        {tiles.map(tile => (
          <img
            key={`${zoom}_${lyrs}_${tile.col}_${tile.row}`}
            src={tile.url}
            alt=""
            draggable={false}
            style={{
              position: 'absolute',
              left: `${tile.left}px`,
              top: `${tile.top}px`,
              width: `${TILE_SIZE}px`,
              height: `${TILE_SIZE}px`,
            }}
            className="max-w-none"
          />
        ))}
      </div>

      {/* Discovery Radius Halo Overlay */}
      <div
        style={{
          left: `${userScreenX}px`,
          top: `${userScreenY}px`,
          width: `${radiusPx * 2}px`,
          height: `${radiusPx * 2}px`,
        }}
        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-purple-600/65 bg-purple-500/12 shadow-inner transition-all duration-300"
      />

      {/* Highlighted User Current Location Pin */}
      <div
        style={{ left: `${userScreenX}px`, top: `${userScreenY}px` }}
        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center"
      >
        <div className="relative flex items-center justify-center">
          <span className="absolute w-11 h-11 rounded-full bg-purple-500/35 animate-ping" />
          <span className="relative w-6 h-6 rounded-full bg-purple-700 border-[3px] border-white shadow-xl flex items-center justify-center">
            <span className="w-2 h-2 rounded-full bg-emerald-300" />
          </span>
        </div>
        <span className="mt-1 px-2.5 py-0.5 rounded-full bg-purple-700 text-white border border-white text-[10px] font-black shadow-md whitespace-nowrap">
          You • {locationLabel.split(',')[0]}
        </span>
      </div>

      {/* Nearby Dummy MedNivo Partner Pharmacies (Buy Medicine Online) */}
      {pharmacies.map((ph, idx) => {
        const bearing = PHARMACY_BEARINGS[idx % PHARMACY_BEARINGS.length];
        const coords = offsetLatLng(centerLat, centerLng, ph.distanceMeters, bearing);
        const worldPt = latLngToWorldPixel(coords.lat, coords.lng, zoom);
        const sx = worldPt.x - topLeftX;
        const sy = worldPt.y - topLeftY;
        const isSelected = selectedPharmacyId === ph.id;

        return (
          <button
            key={ph.id}
            type="button"
            onClick={() => onSelectPharmacyMarker(ph, idx)}
            style={{ left: `${sx}px`, top: `${sy}px` }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer transition-transform ${
              isSelected ? 'z-30 scale-110' : 'z-20 hover:scale-105'
            }`}
          >
            <div
              className={`relative w-9 h-9 rounded-2xl border-2 shadow-lg flex items-center justify-center ${
                isSelected
                  ? 'bg-emerald-600 text-white border-white ring-4 ring-emerald-400/40'
                  : 'bg-white text-purple-700 border-emerald-500'
              }`}
            >
              <Store className="w-4 h-4" />
              {/* MedNivo Software Online Indicator */}
              <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white" />
            </div>
            <span
              className={`mt-0.5 px-2 py-0.5 rounded-full text-[9px] font-extrabold shadow-sm border whitespace-nowrap max-w-[120px] truncate ${
                isSelected
                  ? 'bg-slate-900 text-white border-white'
                  : 'bg-white/95 text-slate-900 border-purple-200'
              }`}
            >
              {ph.name.split(' ')[0]} • {ph.distanceDisplay}
            </span>
          </button>
        );
      })}

      {/* Top-Left Live Legend Badge */}
      <div className="absolute top-2.5 left-2.5 z-30 flex flex-col space-y-1 pointer-events-none">
        <div className="px-2.5 py-1 rounded-full bg-white/95 border border-purple-200 shadow-sm flex items-center space-x-1.5 text-[10px] font-extrabold text-slate-800">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>MedNivo Software Partner Stores ({pharmacies.length})</span>
        </div>
      </div>

      {/* Top-Right Interactive Map Controls */}
      <div className="absolute top-2.5 right-2.5 z-30 flex flex-col space-y-1.5">
        <button
          type="button"
          onClick={() => {
            setPanOffset({ dx: 0, dy: 0 });
            onRecenterGps();
          }}
          title="Recenter on Your Live Location"
          aria-label="Recenter on Your Live Location"
          className="w-8 h-8 rounded-full bg-white border border-purple-200 shadow-md flex items-center justify-center text-purple-700 hover:bg-purple-50 transition cursor-pointer"
        >
          {isLocating ? <Loader2 className="w-4 h-4 animate-spin" /> : <LocateFixed className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={() => setZoom(z => Math.min(18, z + 1))}
          title="Zoom In"
          aria-label="Zoom In"
          className="w-8 h-8 rounded-full bg-white border border-purple-200 shadow-md flex items-center justify-center text-slate-700 hover:bg-purple-50 transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setZoom(z => Math.max(10, z - 1))}
          title="Zoom Out"
          aria-label="Zoom Out"
          className="w-8 h-8 rounded-full bg-white border border-purple-200 shadow-md flex items-center justify-center text-slate-700 hover:bg-purple-50 transition cursor-pointer"
        >
          <Minus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setMapType(t => (t === 'roadmap' ? 'hybrid' : 'roadmap'))}
          title="Toggle Satellite / Street Map"
          aria-label="Toggle Satellite / Street Map"
          className="w-8 h-8 rounded-full bg-white border border-purple-200 shadow-md flex items-center justify-center text-purple-600 hover:bg-purple-50 transition cursor-pointer"
        >
          <Layers className="w-4 h-4" />
        </button>
        <a
          href={externalMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          title="Open in Google Maps"
          aria-label="Open in Google Maps"
          className="w-8 h-8 rounded-full bg-white border border-purple-200 shadow-md flex items-center justify-center text-purple-700 hover:bg-purple-50 transition"
        >
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      {/* Bottom-Left Google Map Attribution */}
      <div className="pointer-events-none absolute bottom-1.5 left-2 z-20 px-2 py-0.5 rounded bg-white/85 text-[9px] font-bold text-slate-600">
        Google Maps • {mapType === 'roadmap' ? 'Street' : 'Satellite'}
      </div>
    </div>
  );
};
