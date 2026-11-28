import React, { useState, useEffect } from 'react';
import { colors } from '../../../../../design-system/tokens';

interface CountdownRingProps {
  expiresAtIso: string;
  onExpire?: () => void;
  onExtend?: () => void;
  canExtend?: boolean;
}

export const CountdownRing: React.FC<CountdownRingProps> = ({
  expiresAtIso,
  onExpire,
  onExtend,
  canExtend = true,
}) => {
  const [secondsRemaining, setSecondsRemaining] = useState<number>(0);

  useEffect(() => {
    const calculate = () => {
      const now = Date.now();
      const target = new Date(expiresAtIso).getTime();
      const diff = Math.max(0, Math.floor((target - now) / 1000));
      setSecondsRemaining(diff);
      if (diff === 0 && onExpire) {
        onExpire();
      }
    };

    calculate();
    const interval = setInterval(calculate, 1000);
    return () => clearInterval(interval);
  }, [expiresAtIso, onExpire]);

  const totalWindowSeconds = 60 * 60; // 60 minutes
  const progressRatio = Math.min(1, Math.max(0, secondsRemaining / totalWindowSeconds));

  const minutes = Math.floor(secondsRemaining / 60);
  const seconds = secondsRemaining % 60;
  const isUrgent = minutes < 15;

  // SVG Ring calculations (radius 48, stroke 8)
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progressRatio);

  const ringColor = isUrgent ? colors.brand.accent : colors.brand.primary;

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '20px',
        backgroundColor: '#F8FAFC',
        border: `1.5px solid ${isUrgent ? 'rgba(227, 100, 20, 0.3)' : '#E2E8F0'}`,
        borderRadius: '16px',
        padding: '16px 20px',
        margin: '16px 0',
      }}
    >
      {/* Circular SVG Ring */}
      <div style={{ position: 'relative', width: '96px', height: '96px', flexShrink: 0 }}>
        <svg width="96" height="96" viewBox="0 0 112 112" style={{ transform: 'rotate(-90deg)' }}>
          {/* Background Track */}
          <circle
            cx="56"
            cy="56"
            r={radius}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth="8"
          />
          {/* Animated Progress Arc */}
          <circle
            cx="56"
            cy="56"
            r={radius}
            fill="none"
            stroke={ringColor}
            strokeWidth="8"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 1s linear' }}
          />
        </svg>

        {/* Center Countdown Text */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <span style={{ fontSize: '18px', fontWeight: 900, color: ringColor, lineHeight: 1 }}>
            {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
          </span>
          <span style={{ fontSize: '9px', fontWeight: 700, color: colors.light.textSecondary, marginTop: '3px' }}>
            HOLD TIMER
          </span>
        </div>
      </div>

      {/* Info & Extension CTA */}
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: '14px', fontWeight: 800, color: colors.light.textPrimary }}>
          {isUrgent ? '⚠️ Pickup Window Expiring Soon!' : 'Guaranteed Shelf Stock Lock'}
        </div>
        <p style={{ margin: '4px 0 10px 0', fontSize: '12px', color: colors.light.textSecondary, lineHeight: '1.4' }}>
          Medicine is set aside for you until{' '}
          <strong>{new Date(expiresAtIso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</strong>.
        </p>

        {canExtend && onExtend && (
          <button
            type="button"
            onClick={onExtend}
            style={{
              padding: '6px 12px',
              borderRadius: '8px',
              backgroundColor: '#FFFFFF',
              border: `1.5px solid ${colors.brand.primary}`,
              color: colors.brand.primary,
              fontSize: '11.5px',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            ⏱️ Need more time? (+30m extension)
          </button>
        )}
      </div>
    </div>
  );
};
