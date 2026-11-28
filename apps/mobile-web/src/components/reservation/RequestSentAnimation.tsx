import React from 'react';
import { colors } from '../../../../../design-system/tokens';

interface RequestSentAnimationProps {
  reservationCode: string;
  pharmacyName: string;
  onProceed: () => void;
}

export const RequestSentAnimation: React.FC<RequestSentAnimationProps> = ({
  reservationCode,
  pharmacyName,
  onProceed,
}) => {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '36px 24px',
        textAlign: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: '24px',
        border: '1.5px solid rgba(15, 76, 92, 0.15)',
        boxShadow: '0 12px 36px rgba(15, 76, 92, 0.12)',
        maxWidth: '460px',
        margin: '0 auto',
      }}
    >
      {/* Satisfying Heartbeat Radiating Rings Animation */}
      <div style={{ position: 'relative', width: '100px', height: '100px', marginBottom: '24px' }}>
        <svg width="100" height="100" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="42" fill="none" stroke={colors.brand.primarySubtle} strokeWidth="3">
            <animate attributeName="r" values="32;46" dur="2s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="1;0" dur="2s" repeatCount="indefinite" />
          </circle>
          <circle cx="50" cy="50" r="32" fill={colors.brand.primarySubtle} />
          <circle cx="50" cy="50" r="24" fill={colors.brand.primary} />
          {/* Animated Check Polyline */}
          <path
            d="M 42 50 L 48 56 L 60 44"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <animate
              attributeName="stroke-dasharray"
              values="0,50; 50,0"
              dur="0.6s"
              fill="freeze"
            />
          </path>
        </svg>
      </div>

      <span
        style={{
          display: 'inline-block',
          backgroundColor: '#ECFDF5',
          color: '#065F46',
          padding: '4px 12px',
          borderRadius: '999px',
          fontSize: '11px',
          fontWeight: 800,
          letterSpacing: '0.5px',
          marginBottom: '10px',
          border: '1px solid #A7F3D0',
        }}
      >
        DISPATCHED TO PHARMACY POS
      </span>

      <h2
        style={{
          margin: '0 0 8px 0',
          fontSize: '22px',
          fontWeight: 900,
          color: colors.light.textPrimary,
          letterSpacing: '-0.3px',
        }}
      >
        Request Sent to Counter!
      </h2>

      <p style={{ margin: '0 0 16px 0', fontSize: '13px', color: colors.light.textSecondary, lineHeight: '1.5' }}>
        Your Smart Reserve request <strong>{reservationCode}</strong> has been transmitted to{' '}
        <strong>{pharmacyName}</strong>.
      </p>

      {/* Strict Truth In Stock Notice */}
      <div
        style={{
          backgroundColor: '#FFFBEB',
          border: '1.5px solid #FDE68A',
          borderRadius: '12px',
          padding: '12px 16px',
          marginBottom: '24px',
          textAlign: 'left',
          width: '100%',
          boxSizing: 'border-box',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#B45309', fontWeight: 800, fontSize: '12px' }}>
          <span>⏳</span>
          <span>Awaiting Physical Counter Check</span>
        </div>
        <p style={{ margin: '4px 0 0 0', fontSize: '11.5px', color: '#92400E', lineHeight: '1.4' }}>
          Per MedNivo safety rules, reservations remain in <strong>"Awaiting pharmacy"</strong> until the pharmacist physically sets aside your medicine. Stock hold begins upon acceptance.
        </p>
      </div>

      <button
        type="button"
        onClick={onProceed}
        style={{
          width: '100%',
          padding: '13px',
          borderRadius: '12px',
          backgroundColor: colors.brand.primary,
          color: '#FFFFFF',
          border: 'none',
          fontSize: '14px',
          fontWeight: 800,
          cursor: 'pointer',
          boxShadow: '0 4px 12px rgba(15, 76, 92, 0.25)',
        }}
      >
        Track Reservation Live ➔
      </button>
    </div>
  );
};
