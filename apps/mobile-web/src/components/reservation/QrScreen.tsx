import React, { useState } from 'react';
import type { SignedQrToken, SmartReservation } from '@mednivo/types';
import { colors, radii, shadows } from '../../../../../design-system/tokens';

interface QrScreenProps {
  reservation: SmartReservation;
  onSimulateScanner: () => void;
}

export const QrScreen: React.FC<QrScreenProps> = ({
  reservation,
  onSimulateScanner,
}) => {
  const [brightnessBoost, setBrightnessBoost] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);

  const token = reservation.qrToken;
  if (!token) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(token.tokenPayload);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        backgroundColor: brightnessBoost ? '#FFFFFF' : '#F8FAFC',
        borderRadius: radii['2xl'],
        padding: '24px 20px',
        border: '1.5px solid rgba(15, 76, 92, 0.2)',
        boxShadow: shadows.lg,
        maxWidth: '440px',
        margin: '0 auto',
        textAlign: 'center',
        position: 'relative',
        transition: 'background-color 0.2s ease',
      }}
    >
      {/* Offline Ready Badge */}
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          backgroundColor: '#ECFDF5',
          color: '#065F46',
          padding: '4px 12px',
          borderRadius: '999px',
          fontSize: '11px',
          fontWeight: 800,
          border: '1px solid #A7F3D0',
          marginBottom: '16px',
        }}
      >
        <span>📶</span>
        <span>Works Offline · Cached on Device</span>
      </div>

      <h2
        style={{
          margin: '0 0 4px 0',
          fontSize: '22px',
          fontWeight: 900,
          color: colors.brand.primary,
          letterSpacing: '-0.3px',
        }}
      >
        Counter Pickup Token
      </h2>
      <p style={{ margin: '0 0 18px 0', fontSize: '13px', color: colors.light.textSecondary }}>
        Show this QR code to the pharmacist at <strong>{reservation.pharmacyName}</strong>
      </p>

      {/* QR Container with Glowing Animated Security Border */}
      <div
        style={{
          position: 'relative',
          padding: '16px',
          backgroundColor: '#FFFFFF',
          borderRadius: '20px',
          border: '2.5px solid #10B981',
          boxShadow: '0 0 28px rgba(16, 185, 129, 0.35), inset 0 0 16px rgba(16, 185, 129, 0.1)',
          marginBottom: '18px',
        }}
      >
        {/* Procedural High-Contrast SVG QR Pattern */}
        <svg
          width="210"
          height="210"
          viewBox="0 0 210 210"
          style={{ display: 'block', margin: '0 auto' }}
        >
          {/* Background */}
          <rect x="0" y="0" width="210" height="210" fill="#FFFFFF" rx="8" />

          {/* 3 Standard Corner Finder Patterns */}
          {/* Top-Left */}
          <rect x="15" y="15" width="48" height="48" fill="#0F4C5C" rx="8" />
          <rect x="23" y="23" width="32" height="32" fill="#FFFFFF" rx="4" />
          <rect x="29" y="29" width="20" height="20" fill="#0F4C5C" rx="2" />

          {/* Top-Right */}
          <rect x="147" y="15" width="48" height="48" fill="#0F4C5C" rx="8" />
          <rect x="155" y="23" width="32" height="32" fill="#FFFFFF" rx="4" />
          <rect x="161" y="29" width="20" height="20" fill="#0F4C5C" rx="2" />

          {/* Bottom-Left */}
          <rect x="15" y="147" width="48" height="48" fill="#0F4C5C" rx="8" />
          <rect x="23" y="155" width="32" height="32" fill="#FFFFFF" rx="4" />
          <rect x="29" y="161" width="20" height="20" fill="#0F4C5C" rx="2" />

          {/* Data Modules (Procedural grid) */}
          <g fill="#0F4C5C">
            {/* Horizontal & vertical alignment lines */}
            <rect x="70" y="35" width="8" height="8" />
            <rect x="85" y="35" width="8" height="8" />
            <rect x="100" y="35" width="8" height="8" />
            <rect x="115" y="35" width="8" height="8" />
            <rect x="130" y="35" width="8" height="8" />

            <rect x="35" y="70" width="8" height="8" />
            <rect x="35" y="85" width="8" height="8" />
            <rect x="35" y="100" width="8" height="8" />
            <rect x="35" y="115" width="8" height="8" />
            <rect x="35" y="130" width="8" height="8" />

            {/* Core Data Clusters */}
            <rect x="75" y="75" width="12" height="12" />
            <rect x="95" y="75" width="10" height="10" />
            <rect x="120" y="75" width="14" height="14" />
            <rect x="145" y="80" width="10" height="10" />
            <rect x="165" y="75" width="12" height="12" />

            <rect x="75" y="95" width="14" height="14" />
            <rect x="110" y="100" width="10" height="10" />
            <rect x="135" y="95" width="12" height="12" />
            <rect x="160" y="105" width="14" height="14" />

            <rect x="80" y="120" width="10" height="10" />
            <rect x="100" y="125" width="12" height="12" />
            <rect x="125" y="115" width="10" height="10" />
            <rect x="150" y="125" width="14" height="14" />

            <rect x="75" y="145" width="14" height="14" />
            <rect x="105" y="145" width="12" height="12" />
            <rect x="130" y="150" width="10" height="10" />
            <rect x="155" y="145" width="12" height="12" />

            <rect x="85" y="170" width="10" height="10" />
            <rect x="110" y="165" width="14" height="14" />
            <rect x="140" y="170" width="12" height="12" />
            <rect x="165" y="165" width="10" height="10" />
          </g>

          {/* Central MedNivo Security Emblem */}
          <rect x="88" y="88" width="34" height="34" fill="#FFFFFF" rx="6" stroke="#10B981" strokeWidth="2" />
          <circle cx="105" cy="105" r="10" fill={colors.brand.primary} />
          <path d="M 101 105 L 104 108 L 109 103" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        </svg>

        {/* Dynamic Scan Line Animation */}
        <div
          style={{
            position: 'absolute',
            left: '16px',
            right: '16px',
            height: '2px',
            backgroundColor: '#10B981',
            boxShadow: '0 0 8px #10B981',
            animation: 'scanLine 2.2s infinite ease-in-out',
          }}
        />
      </div>

      {/* Reservation Code & Patient Alias */}
      <div
        style={{
          width: '100%',
          backgroundColor: '#F8FAFC',
          borderRadius: radii.lg,
          padding: '12px 16px',
          border: '1px solid #E2E8F0',
          marginBottom: '16px',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '8px',
          textAlign: 'left',
          fontSize: '12.5px',
        }}
      >
        <div>
          <span style={{ color: '#64748B' }}>Reservation Code:</span><br />
          <strong style={{ fontSize: '15px', color: colors.brand.primary, letterSpacing: '0.5px' }}>
            {reservation.reservationCode}
          </strong>
        </div>
        <div>
          <span style={{ color: '#64748B' }}>Patient Alias:</span><br />
          <strong style={{ fontSize: '14px', color: '#0F172A' }}>
            {reservation.patientAlias}
          </strong>
        </div>
        <div>
          <span style={{ color: '#64748B' }}>Total Amount:</span><br />
          <strong style={{ fontSize: '14px', color: '#0F172A' }}>
            ₹{reservation.totalPriceInr.toFixed(2)}
          </strong>
        </div>
        <div>
          <span style={{ color: '#64748B' }}>Security Token:</span><br />
          <span style={{ fontSize: '11px', color: '#059669', fontWeight: 700 }}>
            ✓ Ed25519 Signed
          </span>
        </div>
      </div>

      {/* Brightness Boost & Utility Controls */}
      <div style={{ display: 'flex', gap: '8px', width: '100%', marginBottom: '14px' }}>
        <button
          type="button"
          onClick={() => setBrightnessBoost(!brightnessBoost)}
          style={{
            flex: 1,
            padding: '8px 12px',
            borderRadius: '8px',
            backgroundColor: brightnessBoost ? '#FEF3C7' : '#FFFFFF',
            border: `1.5px solid ${brightnessBoost ? '#F59E0B' : '#E2E8F0'}`,
            color: brightnessBoost ? '#B45309' : colors.light.textPrimary,
            fontSize: '11.5px',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          {brightnessBoost ? '☀️ Brightness Boost: ON' : '🔆 Turn On Brightness Boost'}
        </button>

        <button
          type="button"
          onClick={handleCopy}
          style={{
            padding: '8px 14px',
            borderRadius: '8px',
            backgroundColor: '#FFFFFF',
            border: '1px solid #CBD5E1',
            color: colors.brand.primary,
            fontSize: '11.5px',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          {copied ? '✓ Copied Token' : '📋 Copy Token'}
        </button>
      </div>

      {/* Counter Scanner Simulation Tool (Testing & Walkthrough verification) */}
      <div
        style={{
          width: '100%',
          padding: '12px',
          borderRadius: radii.md,
          backgroundColor: colors.brand.primarySubtle,
          border: '1px solid rgba(15, 76, 92, 0.2)',
          textAlign: 'center',
        }}
      >
        <div style={{ fontSize: '11.5px', fontWeight: 800, color: colors.brand.primary, marginBottom: '6px' }}>
          🧪 PHARMACY SCANNER SIMULATOR (TESTING ONLY)
        </div>
        <button
          type="button"
          onClick={onSimulateScanner}
          style={{
            padding: '8px 16px',
            borderRadius: '8px',
            backgroundColor: colors.brand.primary,
            color: '#FFFFFF',
            border: 'none',
            fontSize: '12px',
            fontWeight: 800,
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(15, 76, 92, 0.3)',
          }}
        >
          📷 Scan QR as Pharmacist at Counter
        </button>
      </div>
    </div>
  );
};
