import React from 'react';
import type { EvaluatedPharmacyStock } from '@mednivo/types';
import { AvailabilityBadge } from './AvailabilityBadge';
import { colors, radii, shadows } from '../../../../design-system/tokens';

interface PharmacyCardProps {
  stock: EvaluatedPharmacyStock;
  isSelected?: boolean;
  isFavourite?: boolean;
  isInComparison?: boolean;
  onSelect: (stock: EvaluatedPharmacyStock) => void;
  onToggleFavourite: (branchId: string) => void;
  onToggleCompare: (branchId: string) => void;
  onViewDetails: (stock: EvaluatedPharmacyStock) => void;
  onReserve: (stock: EvaluatedPharmacyStock) => void;
  onRequestConfirm: (branchId: string, medicineId: string) => void;
  isConfirming?: boolean;
}

export const PharmacyCard: React.FC<PharmacyCardProps> = ({
  stock,
  isSelected = false,
  isFavourite = false,
  isInComparison = false,
  onSelect,
  onToggleFavourite,
  onToggleCompare,
  onViewDetails,
  onReserve,
  onRequestConfirm,
  isConfirming = false,
}) => {
  const { pharmacy, branch, sellingPrice, mrp, discountPercent, availabilityStatus, availableQuantity, distanceKm, isOpenNow } = stock;

  return (
    <div
      onClick={() => onSelect(stock)}
      style={{
        backgroundColor: colors.light.surface,
        borderRadius: radii.xl,
        border: isSelected ? `2px solid ${colors.brand.primary}` : `1.5px solid ${colors.light.border}`,
        boxShadow: isSelected ? shadows.md : colors.light.cardShadow,
        padding: '16px',
        marginBottom: '12px',
        cursor: 'pointer',
        transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
        position: 'relative',
      }}
    >
      {/* Top Header Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <h3
              style={{
                margin: 0,
                fontSize: '15px',
                fontWeight: 800,
                color: colors.light.textPrimary,
                letterSpacing: '-0.2px',
              }}
            >
              {pharmacy.tradeName}
            </h3>
            {pharmacy.isVerified && (
              <span
                title="Licensed Allopathic Retailer (Form 20/21 Verified)"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '3px',
                  backgroundColor: colors.brand.primarySubtle,
                  color: colors.brand.primary,
                  padding: '2px 6px',
                  borderRadius: '6px',
                  fontSize: '10px',
                  fontWeight: 700,
                }}
              >
                🛡️ Form 20/21
              </span>
            )}
          </div>

          <p style={{ margin: '3px 0 0 0', fontSize: '12px', color: colors.light.textSecondary }}>
            {branch.locality}, {branch.city} · <strong>{distanceKm} km away</strong>
          </p>
        </div>

        {/* Favorite Heart Button */}
        <button
          type="button"
          aria-label={isFavourite ? "Remove from favourites" : "Add to favourites"}
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavourite(branch.id);
          }}
          style={{
            background: 'none',
            border: 'none',
            fontSize: '18px',
            cursor: 'pointer',
            padding: '4px',
            color: isFavourite ? colors.brand.accent : '#CBD5E1',
            transition: 'transform 0.15s ease',
          }}
        >
          {isFavourite ? '❤️' : '🤍'}
        </button>
      </div>

      {/* Facility & Service Badges */}
      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', margin: '10px 0' }}>
        {/* Open Now Pill */}
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            padding: '3px 8px',
            borderRadius: '6px',
            backgroundColor: isOpenNow ? '#ECFDF5' : '#F1F5F9',
            color: isOpenNow ? '#065F46' : '#64748B',
            fontSize: '11px',
            fontWeight: 700,
          }}
        >
          <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: isOpenNow ? '#10B981' : '#94A3B8' }} />
          {stock.operatingHoursDisplay}
        </span>

        {/* Cold Chain Badge */}
        {branch.hasColdChain && (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '3px 8px',
              borderRadius: '6px',
              backgroundColor: '#E0F2FE',
              color: '#0369A1',
              fontSize: '11px',
              fontWeight: 700,
            }}
          >
            ❄️ Cold Chain (2°C - 8°C)
          </span>
        )}

        {/* Delivery / Pickup Badge */}
        {branch.hasDelivery ? (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '3px 8px',
              borderRadius: '6px',
              backgroundColor: '#F3E8FF',
              color: '#7E22CE',
              fontSize: '11px',
              fontWeight: 700,
            }}
          >
            🛵 Delivery in {branch.deliveryMinMinutes}-{branch.deliveryMaxMinutes}m
          </span>
        ) : (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '3px 8px',
              borderRadius: '6px',
              backgroundColor: '#F1F5F9',
              color: '#475569',
              fontSize: '11px',
              fontWeight: 700,
            }}
          >
            🚶 Counter Pickup
          </span>
        )}
      </div>

      {/* LiveStock Availability Row (Triple-Encoded for Elders) */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          backgroundColor: '#F8FAFC',
          padding: '10px 12px',
          borderRadius: radii.md,
          border: '1px solid #EDF2F7',
          marginTop: '6px',
        }}
      >
        <div style={{ flex: 1 }}>
          <AvailabilityBadge
            status={availabilityStatus}
            availableQuantity={availableQuantity}
            lastUpdatedText={stock.lastUpdatedDisplay}
            size="normal"
            showSubtext={true}
          />
        </div>

        {/* Selling Price & MRP */}
        <div style={{ textAlign: 'right', marginLeft: '12px' }}>
          <div style={{ fontSize: '18px', fontWeight: 900, color: colors.brand.primary }}>
            ₹{sellingPrice.toFixed(2)}
          </div>
          {discountPercent > 0 && (
            <div style={{ fontSize: '11px', color: colors.light.textMuted }}>
              <span style={{ textDecoration: 'line-through' }}>₹{mrp.toFixed(2)}</span>{' '}
              <span style={{ color: '#059669', fontWeight: 700 }}>{discountPercent}% OFF</span>
            </div>
          )}
        </div>
      </div>

      {/* Confirmation Required Action Button */}
      {stock.canRequestConfirmation && (
        <div style={{ marginTop: '10px' }}>
          <button
            type="button"
            disabled={isConfirming}
            onClick={(e) => {
              e.stopPropagation();
              onRequestConfirm(branch.id, stock.medicineId);
            }}
            style={{
              width: '100%',
              padding: '10px 14px',
              borderRadius: radii.md,
              backgroundColor: colors.brand.gold,
              color: '#FFFFFF',
              border: 'none',
              fontSize: '12px',
              fontWeight: 800,
              cursor: isConfirming ? 'wait' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              boxShadow: '0 2px 8px rgba(251, 139, 36, 0.35)',
              transition: 'background-color 0.15s ease',
            }}
          >
            {isConfirming ? (
              <>⏳ Contacting on-duty pharmacist via TeroMed POS...</>
            ) : (
              <>⚡ Ask pharmacy to confirm availability (Live Ping)</>
            )}
          </button>
        </div>
      )}

      {/* Card Action Row */}
      <div style={{ display: 'flex', gap: '8px', marginTop: '12px', alignItems: 'center' }}>
        <button
          type="button"
          disabled={availabilityStatus === 'OUT_OF_STOCK'}
          onClick={(e) => {
            e.stopPropagation();
            onReserve(stock);
          }}
          style={{
            flex: 1,
            padding: '9px 12px',
            borderRadius: radii.md,
            backgroundColor: availabilityStatus === 'OUT_OF_STOCK' ? '#E2E8F0' : colors.brand.primary,
            color: availabilityStatus === 'OUT_OF_STOCK' ? '#94A3B8' : '#FFFFFF',
            border: 'none',
            fontSize: '12px',
            fontWeight: 800,
            cursor: availabilityStatus === 'OUT_OF_STOCK' ? 'not-allowed' : 'pointer',
          }}
        >
          {availabilityStatus === 'OUT_OF_STOCK' ? 'Unavailable' : 'Smart Reserve (60m Hold)'}
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleCompare(branch.id);
          }}
          style={{
            padding: '9px 12px',
            borderRadius: radii.md,
            backgroundColor: isInComparison ? colors.brand.accentSubtle : '#F1F5F9',
            color: isInComparison ? colors.brand.accent : colors.brand.primary,
            border: isInComparison ? `1.5px solid ${colors.brand.accent}` : '1px solid #E2E8F0',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          {isInComparison ? '✓ Added' : 'Compare'}
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onViewDetails(stock);
          }}
          style={{
            padding: '9px 12px',
            borderRadius: radii.md,
            backgroundColor: '#FFFFFF',
            color: colors.brand.primary,
            border: '1px solid #E2E8F0',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          Details ➔
        </button>
      </div>
    </div>
  );
};
