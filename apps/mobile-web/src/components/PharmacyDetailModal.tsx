import React from 'react';
import type { EvaluatedPharmacyStock } from '@mednivo/types';
import { AvailabilityBadge } from './AvailabilityBadge';
import { colors, radii, shadows } from '../../../../design-system/tokens';

interface PharmacyDetailModalProps {
  stock: EvaluatedPharmacyStock | null;
  onClose: () => void;
  onReserve: (stock: EvaluatedPharmacyStock) => void;
  onRequestConfirm: (branchId: string, medicineId: string) => void;
  isConfirming?: boolean;
}

export const PharmacyDetailModal: React.FC<PharmacyDetailModalProps> = ({
  stock,
  onClose,
  onReserve,
  onRequestConfirm,
  isConfirming = false,
}) => {
  if (!stock) return null;

  const { pharmacy, branch, signal, availabilityStatus, availableQuantity, distanceKm, sellingPrice, mrp } = stock;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(6px)',
        zIndex: 100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        animation: 'fadeIn 0.2s ease',
      }}
      onClick={onClose}
    >
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: radii['2xl'],
          maxWidth: '560px',
          width: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          boxShadow: shadows.xl,
          border: '1px solid rgba(15, 76, 92, 0.15)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '20px 24px 16px 24px',
            borderBottom: '1px solid #E2E8F0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            backgroundColor: '#F8FAFC',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 900, color: colors.light.textPrimary }}>
                {pharmacy.tradeName}
              </h2>
              {pharmacy.isVerified && (
                <span
                  title="Form 20/21 Drug License Verified"
                  style={{
                    backgroundColor: colors.brand.primarySubtle,
                    color: colors.brand.primary,
                    padding: '3px 8px',
                    borderRadius: '6px',
                    fontSize: '11px',
                    fontWeight: 700,
                  }}
                >
                  🛡️ Verified Store
                </span>
              )}
            </div>
            <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: colors.light.textSecondary }}>
              Legal Entity: {pharmacy.legalName}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '22px',
              cursor: 'pointer',
              color: colors.light.textMuted,
              padding: '4px',
            }}
          >
            ✕
          </button>
        </div>

        {/* Modal Body */}
        <div style={{ padding: '20px 24px' }}>
          {/* Regulatory & Licensing Credential Card */}
          <div
            style={{
              backgroundColor: '#F0F9FF',
              border: '1.5px solid #BAE6FD',
              borderRadius: radii.lg,
              padding: '14px 16px',
              marginBottom: '18px',
            }}
          >
            <div style={{ fontSize: '12px', fontWeight: 800, color: '#0369A1', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              ⚖️ Verified Pharmacy Credentials (Gujarat FDA)
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '12px' }}>
              <div>
                <span style={{ color: '#64748B' }}>Form 20 License:</span>{' '}
                <strong style={{ color: '#0F172A' }}>{pharmacy.drugLicenseNoForm20}</strong>
              </div>
              <div>
                <span style={{ color: '#64748B' }}>Form 21 License:</span>{' '}
                <strong style={{ color: '#0F172A' }}>{pharmacy.drugLicenseNoForm21}</strong>
              </div>
              <div>
                <span style={{ color: '#64748B' }}>GSTIN:</span>{' '}
                <strong style={{ color: '#0F172A' }}>{pharmacy.gstin}</strong>
              </div>
              <div>
                <span style={{ color: '#64748B' }}>Pharmacist on Duty:</span>{' '}
                <strong style={{ color: '#0F172A' }}>{pharmacy.registeredPharmacistName}</strong>
              </div>
            </div>
          </div>

          {/* LiveStock Batch & Freshness Card */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: '1.5px solid #E2E8F0',
              borderRadius: radii.lg,
              padding: '16px',
              marginBottom: '18px',
              boxShadow: colors.light.cardShadow,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <div style={{ fontSize: '13px', fontWeight: 800, color: colors.brand.primary }}>
                📦 LiveStock Signal Intelligence
              </div>
              <div style={{ fontSize: '16px', fontWeight: 900, color: colors.brand.primary }}>
                ₹{sellingPrice.toFixed(2)}{' '}
                <span style={{ fontSize: '12px', color: colors.light.textMuted, fontWeight: 500 }}>(MRP ₹{mrp.toFixed(2)})</span>
              </div>
            </div>

            <AvailabilityBadge
              status={availabilityStatus}
              availableQuantity={availableQuantity}
              lastUpdatedText={stock.lastUpdatedDisplay}
              size="detailed"
              showSubtext={true}
            />

            <div
              style={{
                marginTop: '14px',
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '8px',
                paddingTop: '12px',
                borderTop: '1px solid #F1F5F9',
                fontSize: '11.5px',
              }}
            >
              <div>
                <span style={{ color: '#64748B' }}>Batch Number:</span><br />
                <strong>{signal.batchNumber}</strong>
              </div>
              <div>
                <span style={{ color: '#64748B' }}>Expiry Date:</span><br />
                <strong>{signal.expiryDate}</strong>
              </div>
              <div>
                <span style={{ color: '#64748B' }}>Sync Source:</span><br />
                <strong>{stock.sourceOfConfirmation}</strong>
              </div>
            </div>

            {/* Confirmation CTA in Modal */}
            {stock.canRequestConfirmation && (
              <div style={{ marginTop: '14px' }}>
                <button
                  type="button"
                  disabled={isConfirming}
                  onClick={() => onRequestConfirm(branch.id, stock.medicineId)}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: radii.md,
                    backgroundColor: colors.brand.gold,
                    color: '#FFFFFF',
                    border: 'none',
                    fontSize: '13px',
                    fontWeight: 800,
                    cursor: isConfirming ? 'wait' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    boxShadow: '0 2px 8px rgba(251, 139, 36, 0.35)',
                  }}
                >
                  {isConfirming ? (
                    <>⏳ Contacting on-duty pharmacist via TeroMed POS...</>
                  ) : (
                    <>⚡ Ask pharmacy to confirm availability right now</>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Location & Operating Hours */}
          <div style={{ marginBottom: '18px' }}>
            <div style={{ fontSize: '13px', fontWeight: 800, color: colors.light.textPrimary, marginBottom: '6px' }}>
              📍 Location & Operating Hours
            </div>
            <p style={{ margin: '0 0 6px 0', fontSize: '13px', color: colors.light.textSecondary, lineHeight: '1.5' }}>
              {branch.addressLine1}, {branch.locality}, {branch.city} - {branch.pincode}, Gujarat
            </p>
            <div style={{ display: 'flex', gap: '8px', fontSize: '12px', color: colors.brand.primary, fontWeight: 700 }}>
              <span>🕒 {stock.operatingHoursDisplay}</span>
              <span>·</span>
              <span>🚗 {distanceKm} km driving distance</span>
            </div>
          </div>

          {/* Facilities Assurance Matrix */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '24px' }}>
            <div
              style={{
                backgroundColor: branch.hasColdChain ? '#EFF6FF' : '#F8FAFC',
                border: `1px solid ${branch.hasColdChain ? '#BFDBFE' : '#E2E8F0'}`,
                padding: '12px',
                borderRadius: radii.md,
              }}
            >
              <div style={{ fontSize: '12px', fontWeight: 800, color: branch.hasColdChain ? '#1D4ED8' : '#64748B' }}>
                ❄️ Cold Chain Facility
              </div>
              <div style={{ fontSize: '11px', color: '#475569', marginTop: '3px' }}>
                {branch.hasColdChain ? '2°C - 8°C monitored refrigeration with auto-backup' : 'Ambient storage only'}
              </div>
            </div>

            <div
              style={{
                backgroundColor: branch.hasDelivery ? '#FAF5FF' : '#F8FAFC',
                border: `1px solid ${branch.hasDelivery ? '#E9D5FF' : '#E2E8F0'}`,
                padding: '12px',
                borderRadius: radii.md,
              }}
            >
              <div style={{ fontSize: '12px', fontWeight: 800, color: branch.hasDelivery ? '#7E22CE' : '#64748B' }}>
                🛵 Home Delivery
              </div>
              <div style={{ fontSize: '11px', color: '#475569', marginTop: '3px' }}>
                {branch.hasDelivery
                  ? `${branch.deliveryMinMinutes}-${branch.deliveryMaxMinutes} mins (₹${branch.deliveryFeeInr})`
                  : 'Counter pickup only'}
              </div>
            </div>
          </div>

          {/* Action Footer */}
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              type="button"
              disabled={availabilityStatus === 'OUT_OF_STOCK'}
              onClick={() => onReserve(stock)}
              style={{
                flex: 2,
                padding: '14px',
                borderRadius: radii.lg,
                backgroundColor: availabilityStatus === 'OUT_OF_STOCK' ? '#E2E8F0' : colors.brand.primary,
                color: availabilityStatus === 'OUT_OF_STOCK' ? '#94A3B8' : '#FFFFFF',
                border: 'none',
                fontSize: '14px',
                fontWeight: 800,
                cursor: availabilityStatus === 'OUT_OF_STOCK' ? 'not-allowed' : 'pointer',
                boxShadow: shadows.md,
              }}
            >
              {availabilityStatus === 'OUT_OF_STOCK' ? 'Medicine Out of Stock' : 'Smart Reserve (60m Hold)'}
            </button>

            <button
              type="button"
              style={{
                flex: 1,
                padding: '14px',
                borderRadius: radii.lg,
                backgroundColor: '#F1F5F9',
                color: colors.brand.primary,
                border: '1px solid #CBD5E1',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              📞 Call Store
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
