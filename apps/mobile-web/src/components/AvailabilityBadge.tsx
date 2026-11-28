import React from 'react';
import type { AvailabilityStatus } from '@mednivo/types';
import { colors } from '../../../../design-system/tokens';

interface AvailabilityBadgeProps {
  status: AvailabilityStatus;
  availableQuantity?: number;
  lastUpdatedText?: string;
  size?: 'compact' | 'normal' | 'detailed';
  showSubtext?: boolean;
}

export const AvailabilityBadge: React.FC<AvailabilityBadgeProps> = ({
  status,
  availableQuantity,
  lastUpdatedText,
  size = 'normal',
  showSubtext = true,
}) => {
  const getBadgeConfig = () => {
    switch (status) {
      case 'LIVE_SYNCED':
        return {
          colors: colors.availability.liveSynced,
          icon: (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9" />
              <path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5" />
              <circle cx="12" cy="12" r="2" fill="currentColor" />
              <path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5" />
              <path d="M19.1 4.9C23 8.8 23 15.2 19.1 19.1" />
            </svg>
          ),
          label: 'Live Synced',
          elderSubtext: 'Direct from retail counter POS',
          pulse: true,
        };
      case 'RECENTLY_CONFIRMED':
        return {
          colors: colors.availability.recentlyConfirmed,
          icon: (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          ),
          label: 'Recently Confirmed',
          elderSubtext: 'Physically checked by pharmacist',
          pulse: false,
        };
      case 'CONFIRMATION_REQUIRED':
        return {
          colors: colors.availability.confirmationRequired,
          icon: (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
          ),
          label: 'Confirmation Required',
          elderSubtext: 'Sync > 30m old. Confirm before travel',
          pulse: true,
        };
      case 'OUT_OF_STOCK':
        return {
          colors: colors.availability.outOfStock,
          icon: (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
            </svg>
          ),
          label: 'Out of Stock',
          elderSubtext: '0 units currently on pharmacy shelf',
          pulse: false,
        };
      case 'UNKNOWN':
      default:
        return {
          colors: colors.availability.unknown,
          icon: (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
          ),
          label: 'Stock Unverified',
          elderSubtext: 'No sync > 24 hours. Cannot verify',
          pulse: false,
        };
    }
  };

  const config = getBadgeConfig();

  if (size === 'compact') {
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '5px',
          padding: '3px 8px',
          borderRadius: '999px',
          backgroundColor: config.colors.bg,
          border: `1px solid ${config.colors.border}`,
          color: config.colors.text,
          fontSize: '11px',
          fontWeight: 700,
          letterSpacing: '0.2px',
        }}
      >
        <span
          style={{
            display: 'inline-block',
            width: '6px',
            height: '6px',
            borderRadius: '50%',
            backgroundColor: config.colors.dot,
            boxShadow: config.pulse ? `0 0 0 2px ${config.colors.border}` : 'none',
          }}
        />
        {config.label}
      </span>
    );
  }

  return (
    <div
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        gap: '2px',
      }}
    >
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          padding: size === 'detailed' ? '6px 12px' : '4px 10px',
          borderRadius: '8px',
          backgroundColor: config.colors.bg,
          border: `1.5px solid ${config.colors.border}`,
          color: config.colors.text,
          fontSize: size === 'detailed' ? '13px' : '12px',
          fontWeight: 700,
          boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
        }}
      >
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            color: config.colors.dot,
          }}
        >
          {config.icon}
        </span>
        <span>{config.label}</span>

        {availableQuantity !== undefined && status !== 'OUT_OF_STOCK' && (
          <span
            style={{
              marginLeft: '4px',
              paddingLeft: '6px',
              borderLeft: `1px solid ${config.colors.border}`,
              fontWeight: 800,
            }}
          >
            {availableQuantity} on shelf
          </span>
        )}

        {lastUpdatedText && (
          <span
            style={{
              marginLeft: 'auto',
              fontSize: '10px',
              fontWeight: 500,
              opacity: 0.85,
            }}
          >
            ({lastUpdatedText})
          </span>
        )}
      </div>

      {showSubtext && (
        <span
          style={{
            fontSize: '11px',
            color: colors.light.textSecondary,
            fontWeight: 500,
            paddingLeft: '2px',
          }}
        >
          {config.elderSubtext}
        </span>
      )}
    </div>
  );
};
