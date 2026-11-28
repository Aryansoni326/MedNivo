import React from 'react';
import type { ReservationStatus } from '@mednivo/types';
import { colors } from '../../../../../design-system/tokens';

interface ReservationTimelineProps {
  status: ReservationStatus;
  createdAt: string;
  confirmedAt: string | null;
  holdExpiresAt: string | null;
  dispensedAt?: string | null;
  rejectionReason?: string | null;
}

export const ReservationTimeline: React.FC<ReservationTimelineProps> = ({
  status,
  createdAt,
  confirmedAt,
  holdExpiresAt,
  dispensedAt,
  rejectionReason,
}) => {
  const getStepState = (stepIndex: number): 'completed' | 'active' | 'pending' | 'failed' => {
    if (status === 'REJECTED' || status === 'CANCELLED' || status === 'EXPIRED') {
      if (stepIndex === 0) return 'completed';
      if (stepIndex === 1 && confirmedAt) return 'completed';
      return 'failed';
    }

    switch (status) {
      case 'DRAFT':
        return stepIndex === 0 ? 'active' : 'pending';
      case 'REQUESTED':
      case 'PENDING_PHARMACY':
        if (stepIndex === 0) return 'completed';
        if (stepIndex === 1) return 'active';
        return 'pending';
      case 'CONFIRMED':
      case 'PARTIALLY_ACCEPTED':
        if (stepIndex <= 1) return 'completed';
        if (stepIndex === 2) return 'active';
        return 'pending';
      case 'READY_FOR_PICKUP':
        if (stepIndex <= 2) return 'completed';
        if (stepIndex === 3) return 'active';
        return 'pending';
      case 'DISPENSED':
        return 'completed';
      default:
        return 'pending';
    }
  };

  const steps = [
    {
      title: 'Reservation Requested',
      desc: 'Transmitted securely to pharmacy POS',
      timestamp: createdAt ? new Date(createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Pending',
    },
    {
      title: 'Pharmacy Acceptance & Hold',
      desc: status === 'CONFIRMED' || status === 'PARTIALLY_ACCEPTED' || status === 'READY_FOR_PICKUP' || status === 'DISPENSED'
        ? 'Physical stock locked on pharmacy shelf'
        : status === 'REQUESTED'
        ? 'Awaiting counter verification by on-duty pharmacist'
        : 'Counter stock verification',
      timestamp: confirmedAt ? new Date(confirmedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Awaiting',
    },
    {
      title: 'Sealed & QR Ready',
      desc: 'Single-use cryptographic QR code generated',
      timestamp: holdExpiresAt ? `Hold active until ${new Date(holdExpiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'Pending acceptance',
    },
    {
      title: 'Counter Verification & Dispensed',
      desc: 'Prescription verified, QR redeemed at POS',
      timestamp: dispensedAt ? new Date(dispensedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Pending arrival',
    },
  ];

  return (
    <div style={{ padding: '8px 0' }}>
      {/* Terminal Alert Banner if Rejected / Expired / Cancelled */}
      {status === 'REJECTED' && (
        <div
          style={{
            backgroundColor: '#FEF2F2',
            border: '1.5px solid #FCA5A5',
            borderRadius: '12px',
            padding: '12px 16px',
            marginBottom: '18px',
            color: '#991B1B',
            fontSize: '13px',
          }}
        >
          <strong>Store Declined Request:</strong> {rejectionReason || 'Stock exhausted at counter before hold was secured.'}
        </div>
      )}

      {status === 'EXPIRED' && (
        <div
          style={{
            backgroundColor: '#FFF7ED',
            border: '1.5px solid #FDBA74',
            borderRadius: '12px',
            padding: '12px 16px',
            marginBottom: '18px',
            color: '#C2410C',
            fontSize: '13px',
          }}
        >
          <strong>Hold Window Elapsed:</strong> The 60-minute pickup deadline expired. Allocated stock has been safely returned to the pharmacy counter.
        </div>
      )}

      {status === 'CANCELLED' && (
        <div
          style={{
            backgroundColor: '#F1F5F9',
            border: '1.5px solid #CBD5E1',
            borderRadius: '12px',
            padding: '12px 16px',
            marginBottom: '18px',
            color: '#475569',
            fontSize: '13px',
          }}
        >
          <strong>Reservation Cancelled:</strong> You cancelled this reservation. Any locked stock was released back to the store immediately.
        </div>
      )}

      {/* Elegant Vertical Timeline */}
      <div style={{ position: 'relative', paddingLeft: '32px' }}>
        {/* Continuous Connecting Line */}
        <div
          style={{
            position: 'absolute',
            left: '11px',
            top: '12px',
            bottom: '24px',
            width: '2px',
            backgroundColor: '#E2E8F0',
          }}
        />

        {steps.map((step, idx) => {
          const state = getStepState(idx);

          let circleColor = '#CBD5E1';
          let circleBg = '#FFFFFF';
          let textColor = colors.light.textSecondary;
          let icon = String(idx + 1);

          if (state === 'completed') {
            circleColor = colors.brand.primary;
            circleBg = colors.brand.primary;
            textColor = colors.light.textPrimary;
            icon = '✓';
          } else if (state === 'active') {
            circleColor = colors.brand.accent;
            circleBg = colors.brand.accent;
            textColor = colors.light.textPrimary;
            icon = '●';
          } else if (state === 'failed') {
            circleColor = '#EF4444';
            circleBg = '#FEE2E2';
            textColor = '#94A3B8';
            icon = '✕';
          }

          return (
            <div key={step.title} style={{ position: 'relative', marginBottom: idx === steps.length - 1 ? 0 : '22px' }}>
              {/* Timeline Node Circle */}
              <div
                style={{
                  position: 'absolute',
                  left: '-32px',
                  top: '0px',
                  width: '24px',
                  height: '24px',
                  borderRadius: '50%',
                  backgroundColor: circleBg,
                  border: `2px solid ${circleColor}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: state === 'completed' ? '12px' : '10px',
                  fontWeight: 900,
                  color: state === 'completed' || state === 'active' ? '#FFFFFF' : '#64748B',
                  boxShadow: state === 'active' ? '0 0 0 4px rgba(227, 100, 20, 0.2)' : 'none',
                  zIndex: 2,
                }}
              >
                {icon}
              </div>

              {/* Node Details */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <div style={{ fontWeight: 800, fontSize: '13.5px', color: textColor }}>
                  {step.title}
                </div>
                <div style={{ fontSize: '11px', fontWeight: 600, color: state === 'active' ? colors.brand.accent : colors.light.textMuted }}>
                  {step.timestamp}
                </div>
              </div>
              <p style={{ margin: '3px 0 0 0', fontSize: '12px', color: colors.light.textSecondary, lineHeight: '1.4' }}>
                {step.desc}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
