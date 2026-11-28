import React, { useState } from 'react';
import type { EvaluatedPharmacyStock, AvailabilityStatus } from '@mednivo/types';
import { colors } from '../../../../design-system/tokens';

interface CustomMapProps {
  pharmacies: EvaluatedPharmacyStock[];
  selectedPharmacyId?: string;
  onSelectPharmacy: (pharmacy: EvaluatedPharmacyStock) => void;
  userLocation?: { latitude: number; longitude: number; label: string };
  currentCity?: string;
  onCityChange?: (city: string) => void;
  onRequestConfirm?: (branchId: string, medicineId: string) => void;
  isConfirmingId?: string | null;
}

export const CustomMap: React.FC<CustomMapProps> = ({
  pharmacies,
  selectedPharmacyId,
  onSelectPharmacy,
  userLocation = { latitude: 23.0338, longitude: 72.5850, label: 'Current Location (Ahmedabad)' },
  currentCity = 'Ahmedabad',
  onCityChange,
  onRequestConfirm,
  isConfirmingId,
}) => {
  const [zoomLevel, setZoomLevel] = useState<number>(1.1);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [hoveredBranchId, setHoveredBranchId] = useState<string | null>(null);

  // Geographic bounds and centers for cities
  const cityCoordinates: Record<string, { lat: number; lon: number; label: string }> = {
    Ahmedabad: { lat: 23.0338, lon: 72.5850, label: 'Ahmedabad' },
    Surat: { lat: 21.1702, lon: 72.8311, label: 'Surat' },
    Vadodara: { lat: 22.3072, lon: 73.1812, label: 'Vadodara' },
    Rajkot: { lat: 22.3039, lon: 70.8022, label: 'Rajkot' },
  };

  const activeCenter = cityCoordinates[currentCity] || cityCoordinates.Ahmedabad;

  // Transform geo lat/lon to map canvas X/Y (viewBox 0 0 1000 800)
  // 1 degree lat ~ 111km, 1 degree lon ~ 102km
  const project = (lat: number, lon: number) => {
    const scale = 2800 * zoomLevel;
    const x = 500 + (lon - activeCenter.lon) * scale + panOffset.x;
    const y = 400 - (lat - activeCenter.lat) * scale + panOffset.y;
    return { x, y };
  };

  const userPoint = project(userLocation.latitude, userLocation.longitude);

  const getPinTheme = (status: AvailabilityStatus) => {
    switch (status) {
      case 'LIVE_SYNCED':
        return {
          fill: '#10B981',
          stroke: '#065F46',
          ring: 'rgba(16, 185, 129, 0.4)',
          textColor: '#FFFFFF',
          label: 'Live Synced',
          pulse: true,
        };
      case 'RECENTLY_CONFIRMED':
        return {
          fill: '#0F4C5C',
          stroke: '#082932',
          ring: 'rgba(15, 76, 92, 0.3)',
          textColor: '#FFFFFF',
          label: 'Confirmed',
          pulse: false,
        };
      case 'CONFIRMATION_REQUIRED':
        return {
          fill: '#FB8B24',
          stroke: '#C25E00',
          ring: 'rgba(251, 139, 36, 0.4)',
          textColor: '#FFFFFF',
          label: 'Needs Check',
          pulse: true,
        };
      case 'OUT_OF_STOCK':
        return {
          fill: '#EF4444',
          stroke: '#991B1B',
          ring: 'rgba(239, 68, 68, 0.25)',
          textColor: '#FFFFFF',
          label: 'Out of Stock',
          pulse: false,
        };
      case 'UNKNOWN':
      default:
        return {
          fill: '#9CA3AF',
          stroke: '#4B5563',
          ring: 'rgba(156, 163, 175, 0.25)',
          textColor: '#FFFFFF',
          label: 'Unverified',
          pulse: false,
        };
    }
  };

  const selectedItem = pharmacies.find(p => p.branch.id === selectedPharmacyId);

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        backgroundColor: '#EDF4F5', // Clinical brand subtle tint
        overflow: 'hidden',
        userSelect: 'none',
        borderRadius: '16px',
        boxShadow: 'inset 0 0 20px rgba(15, 76, 92, 0.08)',
      }}
    >
      {/* City Switcher Top Bar */}
      <div
        style={{
          position: 'absolute',
          top: '16px',
          left: '16px',
          zIndex: 30,
          display: 'flex',
          gap: '8px',
          backgroundColor: 'rgba(255, 255, 255, 0.95)',
          padding: '6px 10px',
          borderRadius: '12px',
          boxShadow: '0 4px 16px rgba(15, 76, 92, 0.12)',
          backdropFilter: 'blur(8px)',
          border: '1px solid rgba(15, 76, 92, 0.15)',
        }}
      >
        {Object.keys(cityCoordinates).map(city => {
          const isActive = currentCity.toLowerCase() === city.toLowerCase();
          return (
            <button
              key={city}
              type="button"
              onClick={() => {
                if (onCityChange) onCityChange(city);
                setPanOffset({ x: 0, y: 0 });
              }}
              style={{
                padding: '6px 14px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: isActive ? colors.brand.primary : 'transparent',
                color: isActive ? '#FFFFFF' : colors.light.textPrimary,
                fontWeight: isActive ? 700 : 600,
                fontSize: '13px',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
            >
              {city}
            </button>
          );
        })}
      </div>

      {/* Map Zoom Controls */}
      <div
        style={{
          position: 'absolute',
          top: '16px',
          right: '16px',
          zIndex: 30,
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
        }}
      >
        <button
          type="button"
          onClick={() => setZoomLevel(prev => Math.min(prev + 0.25, 2.5))}
          title="Zoom In"
          style={{
            width: '38px',
            height: '38px',
            borderRadius: '10px',
            backgroundColor: '#FFFFFF',
            border: '1px solid rgba(15, 76, 92, 0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '18px',
            fontWeight: 700,
            color: colors.brand.primary,
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          }}
        >
          +
        </button>
        <button
          type="button"
          onClick={() => setZoomLevel(prev => Math.max(prev - 0.25, 0.6))}
          title="Zoom Out"
          style={{
            width: '38px',
            height: '38px',
            borderRadius: '10px',
            backgroundColor: '#FFFFFF',
            border: '1px solid rgba(15, 76, 92, 0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '18px',
            fontWeight: 700,
            color: colors.brand.primary,
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          }}
        >
          −
        </button>
        <button
          type="button"
          onClick={() => {
            setZoomLevel(1.1);
            setPanOffset({ x: 0, y: 0 });
          }}
          title="Reset View"
          style={{
            width: '38px',
            height: '38px',
            borderRadius: '10px',
            backgroundColor: '#FFFFFF',
            border: '1px solid rgba(15, 76, 92, 0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '14px',
            color: colors.brand.primary,
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          }}
        >
          🎯
        </button>
      </div>

      {/* Signature Freshness Legend Pill */}
      <div
        style={{
          position: 'absolute',
          bottom: '20px',
          left: '20px',
          zIndex: 30,
          backgroundColor: 'rgba(255, 255, 255, 0.95)',
          padding: '8px 14px',
          borderRadius: '12px',
          boxShadow: '0 4px 16px rgba(15, 76, 92, 0.12)',
          backdropFilter: 'blur(8px)',
          border: '1px solid rgba(15, 76, 92, 0.15)',
          display: 'flex',
          alignItems: 'center',
          gap: '14px',
          fontSize: '12px',
          fontWeight: 600,
        }}
      >
        <span style={{ color: colors.light.textSecondary, fontWeight: 700 }}>Stock Freshness:</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: '5px', color: '#065F46' }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#10B981', boxShadow: '0 0 0 2px rgba(16, 185, 129, 0.4)' }} />
          Live Synced
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: '5px', color: '#0F4C5C' }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#0F4C5C' }} />
          Recently Confirmed
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: '5px', color: '#C25E00' }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#FB8B24' }} />
          Confirmation Required
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: '5px', color: '#991B1B' }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#EF4444' }} />
          Out of Stock
        </span>
      </div>

      {/* SVG Map Canvas */}
      <svg
        viewBox="0 0 1000 800"
        style={{
          width: '100%',
          height: '100%',
          cursor: 'grab',
        }}
      >
        <defs>
          {/* Subtle Grid Pattern */}
          <pattern id="mednivoGrid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(15, 76, 92, 0.04)" strokeWidth="1" />
          </pattern>

          {/* Waterway Gradient */}
          <linearGradient id="riverGradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#A2D6D0" stopOpacity="0.8" />
            <stop offset="50%" stopColor="#87C4BD" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#75B5AE" stopOpacity="0.8" />
          </linearGradient>

          {/* Pin Drop Shadow */}
          <filter id="pinShadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="rgba(15, 76, 92, 0.35)" />
          </filter>
        </defs>

        {/* Base Map Background with Grid */}
        <rect x="0" y="0" width="1000" height="800" fill="#F4F8F8" />
        <rect x="0" y="0" width="1000" height="800" fill="url(#mednivoGrid)" />

        {/* Dynamic Waterways & Geographic Landforms based on City */}
        {currentCity.toLowerCase() === 'ahmedabad' && (
          <g id="ahmedabadFeatures">
            {/* Sabarmati River curve flowing through Ahmedabad */}
            <path
              d="M 640 0 C 620 180, 570 320, 520 440 C 480 540, 440 680, 420 800"
              fill="none"
              stroke="url(#riverGradient)"
              strokeWidth="54"
              strokeLinecap="round"
            />
            {/* Sabarmati Riverfront promenade paths */}
            <path
              d="M 660 0 C 640 180, 590 320, 540 440 C 500 540, 460 680, 440 800"
              fill="none"
              stroke="#0F4C5C"
              strokeWidth="3"
              strokeOpacity="0.25"
              strokeDasharray="6 4"
            />
            <path
              d="M 620 0 C 600 180, 550 320, 500 440 C 460 540, 420 680, 400 800"
              fill="none"
              stroke="#0F4C5C"
              strokeWidth="3"
              strokeOpacity="0.25"
              strokeDasharray="6 4"
            />
            {/* Vastrapur Lake */}
            <circle cx="370" cy="390" r="28" fill="#87C4BD" opacity="0.6" stroke="#0F4C5C" strokeWidth="1.5" strokeOpacity="0.3" />
            <text x="370" y="394" textAnchor="middle" fontSize="10" fill="#0F4C5C" fontWeight="700" opacity="0.7">Vastrapur Lake</text>
            
            {/* Kankaria Lake (South-East) */}
            <circle cx="680" cy="580" r="38" fill="#87C4BD" opacity="0.6" stroke="#0F4C5C" strokeWidth="1.5" strokeOpacity="0.3" />
            <text x="680" y="584" textAnchor="middle" fontSize="11" fill="#0F4C5C" fontWeight="700" opacity="0.7">Kankaria Lake</text>

            {/* Major Arterial Roads: SG Highway, 132ft Ring Road, Ashram Road, CG Road */}
            {/* SG Highway (North-South Western corridor) */}
            <line x1="280" y1="0" x2="290" y2="800" stroke="#CBD5E1" strokeWidth="12" strokeLinecap="round" />
            <line x1="280" y1="0" x2="290" y2="800" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
            <text x="270" y="140" transform="rotate(89 270 140)" fontSize="10" fill="#64748B" fontWeight="700" letterSpacing="2">SARKHEJ-GANDHINAGAR (SG) HIGHWAY</text>

            {/* 132ft Ring Road */}
            <path d="M 150 220 Q 420 180 750 250" fill="none" stroke="#E2E8F0" strokeWidth="8" />
            <path d="M 120 540 Q 450 620 850 560" fill="none" stroke="#E2E8F0" strokeWidth="8" />
            
            {/* Ashram Road (Along River West) */}
            <line x1="560" y1="60" x2="480" y2="740" stroke="#CBD5E1" strokeWidth="9" />
            <line x1="560" y1="60" x2="480" y2="740" stroke="#FFFFFF" strokeWidth="5" />
            <text x="540" y="190" transform="rotate(78 540 190)" fontSize="9" fill="#64748B" fontWeight="700" letterSpacing="1">ASHRAM ROAD</text>

            {/* Locality Labels */}
            <text x="320" y="320" fontSize="14" fill="#0F4C5C" fontWeight="800" opacity="0.65">BODAKDEV</text>
            <text x="440" y="340" fontSize="14" fill="#0F4C5C" fontWeight="800" opacity="0.65">NAVRANGPURA</text>
            <text x="360" y="490" fontSize="14" fill="#0F4C5C" fontWeight="800" opacity="0.65">SATELLITE</text>
            <text x="490" y="550" fontSize="14" fill="#0F4C5C" fontWeight="800" opacity="0.65">PALDI</text>
            <text x="710" y="520" fontSize="14" fill="#0F4C5C" fontWeight="800" opacity="0.65">MANINAGAR</text>
            <text x="240" y="240" fontSize="14" fill="#0F4C5C" fontWeight="800" opacity="0.65">THALTEJ</text>
            <text x="140" y="440" fontSize="14" fill="#0F4C5C" fontWeight="800" opacity="0.65">BOPAL</text>
            <text x="380" y="120" fontSize="14" fill="#0F4C5C" fontWeight="800" opacity="0.65">GOTA</text>
          </g>
        )}

        {currentCity.toLowerCase() === 'surat' && (
          <g id="suratFeatures">
            {/* Tapi River curving gracefully */}
            <path
              d="M 1000 360 C 780 340, 560 410, 420 370 C 280 330, 160 380, 0 350"
              fill="none"
              stroke="url(#riverGradient)"
              strokeWidth="60"
              strokeLinecap="round"
            />
            {/* Ring Road */}
            <circle cx="500" cy="400" r="280" fill="none" stroke="#CBD5E1" strokeWidth="10" />
            <circle cx="500" cy="400" r="280" fill="none" stroke="#FFFFFF" strokeWidth="5" />
            <text x="500" y="410" fontSize="16" fill="#0F4C5C" fontWeight="800" opacity="0.6">ATHWALINES</text>
            <text x="380" y="260" fontSize="16" fill="#0F4C5C" fontWeight="800" opacity="0.6">ADAJAN</text>
            <text x="320" y="560" fontSize="16" fill="#0F4C5C" fontWeight="800" opacity="0.6">VESU</text>
            <text x="740" y="320" fontSize="16" fill="#0F4C5C" fontWeight="800" opacity="0.6">VARACHHA</text>
          </g>
        )}

        {currentCity.toLowerCase() === 'vadodara' && (
          <g id="vadodaraFeatures">
            <path
              d="M 520 0 C 500 200, 540 450, 480 800"
              fill="none"
              stroke="url(#riverGradient)"
              strokeWidth="38"
            />
            {/* Sayaji Baug Garden */}
            <rect x="440" y="260" width="80" height="90" rx="16" fill="#A7D7C5" opacity="0.6" />
            <text x="480" y="310" textAnchor="middle" fontSize="11" fill="#0F4C5C" fontWeight="700">Sayaji Baug</text>
            <text x="360" y="340" fontSize="16" fill="#0F4C5C" fontWeight="800" opacity="0.6">ALKAPURI</text>
            <text x="580" y="330" fontSize="16" fill="#0F4C5C" fontWeight="800" opacity="0.6">SAYAJIGUNJ</text>
            <text x="350" y="480" fontSize="16" fill="#0F4C5C" fontWeight="800" opacity="0.6">AKOTA</text>
          </g>
        )}

        {currentCity.toLowerCase() === 'rajkot' && (
          <g id="rajkotFeatures">
            {/* Racecourse Ring Road */}
            <circle cx="500" cy="380" r="100" fill="#A7D7C5" opacity="0.4" stroke="#CBD5E1" strokeWidth="8" />
            <text x="500" y="385" textAnchor="middle" fontSize="12" fill="#0F4C5C" fontWeight="700">Race Course Ring</text>
            <text x="340" y="460" fontSize="16" fill="#0F4C5C" fontWeight="800" opacity="0.6">KALAWAD ROAD</text>
            <text x="590" y="320" fontSize="16" fill="#0F4C5C" fontWeight="800" opacity="0.6">YAGNIK ROAD</text>
            <text x="280" y="320" fontSize="16" fill="#0F4C5C" fontWeight="800" opacity="0.6">UNIVERSITY ROAD</text>
          </g>
        )}

        {/* User Location Radar Marker */}
        <g id="userLocation" transform={`translate(${userPoint.x}, ${userPoint.y})`}>
          <circle r="36" fill="rgba(15, 76, 92, 0.12)">
            <animate attributeName="r" values="16;42" dur="2.4s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.8;0" dur="2.4s" repeatCount="indefinite" />
          </circle>
          <circle r="18" fill="rgba(15, 76, 92, 0.25)" />
          <circle r="9" fill={colors.brand.primary} stroke="#FFFFFF" strokeWidth="2.5" />
          <circle r="3" fill="#FFFFFF" />

          {/* User Location Pill */}
          <g transform="translate(0, 24)">
            <rect x="-65" y="-10" width="130" height="22" rx="11" fill="rgba(15, 76, 92, 0.9)" />
            <text x="0" y="4" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="700">
              📍 You Are Here
            </text>
          </g>
        </g>

        {/* Pharmacy Pins */}
        {pharmacies.map(stock => {
          const pt = project(stock.branch.latitude, stock.branch.longitude);
          const isSelected = selectedPharmacyId === stock.branch.id;
          const isHovered = hoveredBranchId === stock.branch.id;
          const theme = getPinTheme(stock.availabilityStatus);

          return (
            <g
              key={stock.branch.id}
              transform={`translate(${pt.x}, ${pt.y})`}
              onClick={(e) => {
                e.stopPropagation();
                onSelectPharmacy(stock);
              }}
              onMouseEnter={() => setHoveredBranchId(stock.branch.id)}
              onMouseLeave={() => setHoveredBranchId(null)}
              style={{ cursor: 'pointer', transition: 'transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)' }}
            >
              {/* Radiating Pulse Ring for Live Synced and Confirmation Required */}
              {theme.pulse && (
                <circle r={isSelected ? "34" : "24"} fill={theme.ring}>
                  <animate attributeName="r" values="14;34" dur="2s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.9;0" dur="2s" repeatCount="indefinite" />
                </circle>
              )}

              {/* Selected Highlight Aura */}
              {isSelected && (
                <circle r="28" fill="none" stroke={colors.brand.accent} strokeWidth="3" strokeDasharray="4 3" />
              )}

              {/* Floating Price Pill Above Pin */}
              <g transform="translate(0, -38)">
                <rect
                  x="-32"
                  y="-12"
                  width="64"
                  height="22"
                  rx="6"
                  fill="#FFFFFF"
                  stroke={isSelected ? colors.brand.accent : theme.stroke}
                  strokeWidth={isSelected ? 2 : 1.2}
                  filter="url(#pinShadow)"
                />
                <text
                  x="0"
                  y="2"
                  textAnchor="middle"
                  fill={stock.availabilityStatus === 'OUT_OF_STOCK' ? '#991B1B' : colors.brand.primary}
                  fontSize="10.5"
                  fontWeight="800"
                >
                  {stock.availabilityStatus === 'OUT_OF_STOCK' ? 'Out of Stock' : `₹${stock.sellingPrice.toFixed(0)}`}
                </text>
              </g>

              {/* Teardrop Pin Shape */}
              <path
                d="M 0 0 C -12 -12, -14 -24, 0 -34 C 14 -24, 12 -12, 0 0 Z"
                fill={theme.fill}
                stroke="#FFFFFF"
                strokeWidth="2.5"
                filter="url(#pinShadow)"
              />

              {/* Inner Glyph / Status Icon */}
              <circle cx="0" cy="-21" r="7.5" fill="#FFFFFF" />

              {stock.availabilityStatus === 'LIVE_SYNCED' && (
                <circle cx="0" cy="-21" r="3.5" fill="#10B981" />
              )}
              {stock.availabilityStatus === 'RECENTLY_CONFIRMED' && (
                <path d="M -3 -21 L -1 -19 L 3 -23" fill="none" stroke="#0F4C5C" strokeWidth="1.8" strokeLinecap="round" />
              )}
              {stock.availabilityStatus === 'CONFIRMATION_REQUIRED' && (
                <g>
                  <circle cx="0" cy="-21" r="4.5" fill="none" stroke="#FB8B24" strokeWidth="1.5" />
                  <line x1="0" y1="-21" x2="0" y2="-23.5" stroke="#FB8B24" strokeWidth="1.2" />
                  <line x1="0" y1="-21" x2="2" y2="-21" stroke="#FB8B24" strokeWidth="1.2" />
                </g>
              )}
              {stock.availabilityStatus === 'OUT_OF_STOCK' && (
                <line x1="-3" y1="-24" x2="3" y2="-18" stroke="#EF4444" strokeWidth="2" strokeLinecap="round" />
              )}
              {stock.availabilityStatus === 'UNKNOWN' && (
                <circle cx="0" cy="-21" r="2.5" fill="#9CA3AF" />
              )}

              {/* Hovered / Selected Card Mini Preview */}
              {(isHovered || isSelected) && (
                <g transform="translate(18, -45)" filter="url(#pinShadow)">
                  <rect x="0" y="0" width="160" height="48" rx="8" fill="#FFFFFF" stroke={colors.brand.primary} strokeWidth="1" />
                  <text x="10" y="16" fontSize="11" fontWeight="700" fill={colors.light.textPrimary}>
                    {stock.pharmacy.tradeName.length > 20 ? stock.pharmacy.tradeName.slice(0, 18) + '...' : stock.pharmacy.tradeName}
                  </text>
                  <text x="10" y="30" fontSize="10" fontWeight="600" fill={theme.fill}>
                    ● {theme.label} {stock.availableQuantity > 0 ? `(${stock.availableQuantity} left)` : ''}
                  </text>
                  <text x="10" y="42" fontSize="9.5" fill="#64748B">
                    📍 {stock.distanceKm} km · {stock.operatingHoursDisplay}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>

      {/* Floating Selected Pharmacy Callout Banner (Bottom Right of Map) */}
      {selectedItem && (
        <div
          style={{
            position: 'absolute',
            bottom: '20px',
            right: '20px',
            zIndex: 40,
            width: '320px',
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            padding: '16px',
            boxShadow: '0 10px 30px rgba(15, 76, 92, 0.22)',
            border: `1.5px solid ${selectedItem.availabilityStatus === 'LIVE_SYNCED' ? '#10B981' : colors.brand.primary}`,
            animation: 'fadeInUp 0.25s ease',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <h4 style={{ margin: 0, fontSize: '15px', fontWeight: 800, color: colors.light.textPrimary }}>
                  {selectedItem.pharmacy.tradeName}
                </h4>
                {selectedItem.pharmacy.isVerified && (
                  <span title="Licensed Pharmacy (Form 20/21)" style={{ color: colors.brand.primary, fontSize: '13px' }}>
                    🛡️
                  </span>
                )}
              </div>
              <p style={{ margin: '2px 0 0 0', fontSize: '11px', color: colors.light.textSecondary }}>
                {selectedItem.branch.locality}, {selectedItem.branch.city} · <strong>{selectedItem.distanceKm} km away</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectPharmacy(selectedItem)}
              style={{
                background: 'none',
                border: 'none',
                fontSize: '16px',
                cursor: 'pointer',
                color: colors.light.textMuted,
              }}
            >
              ✕
            </button>
          </div>

          {/* Availability Status & Price */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#F8FAFC',
              padding: '10px 12px',
              borderRadius: '10px',
              margin: '8px 0',
            }}
          >
            <div>
              <div style={{ fontSize: '11px', fontWeight: 700, color: getPinTheme(selectedItem.availabilityStatus).fill }}>
                ● {selectedItem.freshnessLabel}
              </div>
              <div style={{ fontSize: '10px', color: colors.light.textSecondary }}>
                {selectedItem.freshnessSubtext}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '16px', fontWeight: 900, color: colors.brand.primary }}>
                ₹{selectedItem.sellingPrice.toFixed(2)}
              </div>
              <div style={{ fontSize: '10px', color: colors.light.textMuted }}>
                MRP ₹{selectedItem.mrp.toFixed(2)}
              </div>
            </div>
          </div>

          {/* Interactive "Ask pharmacy to confirm" CTA if Confirmation Required */}
          {selectedItem.canRequestConfirmation && onRequestConfirm && (
            <button
              type="button"
              disabled={isConfirmingId === selectedItem.branch.id}
              onClick={() => onRequestConfirm(selectedItem.branch.id, selectedItem.medicineId)}
              style={{
                width: '100%',
                padding: '9px 12px',
                marginBottom: '8px',
                borderRadius: '8px',
                backgroundColor: colors.brand.gold,
                color: '#FFFFFF',
                border: 'none',
                fontSize: '12px',
                fontWeight: 700,
                cursor: isConfirmingId === selectedItem.branch.id ? 'wait' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                boxShadow: '0 2px 8px rgba(251, 139, 36, 0.3)',
              }}
            >
              {isConfirmingId === selectedItem.branch.id ? (
                <>⏳ Pinging pharmacy counter POS...</>
              ) : (
                <>⚡ Ask pharmacy to confirm availability</>
              )}
            </button>
          )}

          {/* Action Row */}
          <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
            <button
              type="button"
              style={{
                flex: 1,
                padding: '9px',
                borderRadius: '8px',
                backgroundColor: colors.brand.primary,
                color: '#FFFFFF',
                border: 'none',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Smart Reserve
            </button>
            <button
              type="button"
              style={{
                padding: '9px 14px',
                borderRadius: '8px',
                backgroundColor: '#F1F5F9',
                color: colors.brand.primary,
                border: '1px solid #E2E8F0',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Directions
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
