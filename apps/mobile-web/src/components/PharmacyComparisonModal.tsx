import React from 'react';
import type { EvaluatedPharmacyStock } from '@mednivo/types';
import { AvailabilityBadge } from './AvailabilityBadge';
import { colors, radii, shadows } from '../../../../design-system/tokens';

interface PharmacyComparisonModalProps {
  items: EvaluatedPharmacyStock[];
  onClose: () => void;
  onRemoveItem: (branchId: string) => void;
  onReserve: (stock: EvaluatedPharmacyStock) => void;
}

export const PharmacyComparisonModal: React.FC<PharmacyComparisonModalProps> = ({
  items,
  onClose,
  onRemoveItem,
  onReserve,
}) => {
  if (!items || items.length === 0) return null;

  // Identify champions
  let lowestPrice = Infinity;
  let cheapestId = '';
  let lowestDist = Infinity;
  let closestId = '';
  let fastestMins = Infinity;
  let fastestId = '';

  for (const item of items) {
    if (item.sellingPrice < lowestPrice) {
      lowestPrice = item.sellingPrice;
      cheapestId = item.branch.id;
    }
    if (item.distanceKm < lowestDist) {
      lowestDist = item.distanceKm;
      closestId = item.branch.id;
    }
    if (item.branch.hasDelivery && item.branch.deliveryMinMinutes < fastestMins) {
      fastestMins = item.branch.deliveryMinMinutes;
      fastestId = item.branch.id;
    }
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.7)',
        backdropFilter: 'blur(8px)',
        zIndex: 100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        animation: 'fadeIn 0.2s ease',
      }}
      onClick={onClose}
    >
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: radii['2xl'],
          maxWidth: '920px',
          width: '100%',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: shadows.xl,
          border: '1px solid rgba(15, 76, 92, 0.2)',
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '20px 24px',
            borderBottom: '1px solid #E2E8F0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            backgroundColor: '#F8FAFC',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '20px' }}>⚖️</span>
              <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 900, color: colors.light.textPrimary }}>
                Side-by-Side Pharmacy Comparison
              </h2>
            </div>
            <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: colors.light.textSecondary }}>
              Comparing pricing, availability and fulfillment speed across {items.length} selected pharmacies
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
            }}
          >
            ✕
          </button>
        </div>

        {/* Side-by-Side Cards Grid (NOT a table!) */}
        <div
          style={{
            padding: '24px',
            overflowY: 'auto',
            flex: 1,
            display: 'grid',
            gridTemplateColumns: `repeat(${Math.max(2, items.length)}, 1fr)`,
            gap: '16px',
            alignItems: 'stretch',
          }}
        >
          {items.map((stock) => {
            const isCheapest = stock.branch.id === cheapestId && items.length > 1;
            const isClosest = stock.branch.id === closestId && items.length > 1;
            const isFastest = stock.branch.id === fastestId && items.length > 1;

            return (
              <div
                key={stock.branch.id}
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: radii.xl,
                  border: isCheapest
                    ? `2.5px solid ${colors.brand.gold}`
                    : `1.5px solid #E2E8F0`,
                  boxShadow: isCheapest ? shadows.md : colors.light.cardShadow,
                  padding: '18px',
                  display: 'flex',
                  flexDirection: 'column',
                  position: 'relative',
                }}
              >
                {/* Champion Award Badges */}
                <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginBottom: '8px' }}>
                  {isCheapest && (
                    <span
                      style={{
                        backgroundColor: '#FEF3C7',
                        color: '#B45309',
                        padding: '3px 8px',
                        borderRadius: '6px',
                        fontSize: '11px',
                        fontWeight: 800,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      👑 Best Price
                    </span>
                  )}
                  {isClosest && (
                    <span
                      style={{
                        backgroundColor: '#E0F2FE',
                        color: '#0369A1',
                        padding: '3px 8px',
                        borderRadius: '6px',
                        fontSize: '11px',
                        fontWeight: 800,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      🧭 Closest
                    </span>
                  )}
                  {isFastest && (
                    <span
                      style={{
                        backgroundColor: '#F3E8FF',
                        color: '#7E22CE',
                        padding: '3px 8px',
                        borderRadius: '6px',
                        fontSize: '11px',
                        fontWeight: 800,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      ⚡ Fastest
                    </span>
                  )}
                </div>

                {/* Pharmacy Name & Locality */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: colors.light.textPrimary }}>
                      {stock.pharmacy.tradeName}
                    </h3>
                    <div style={{ fontSize: '12px', color: colors.light.textSecondary, marginTop: '2px' }}>
                      {stock.branch.locality}, {stock.branch.city}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveItem(stock.branch.id)}
                    title="Remove from comparison"
                    style={{
                      background: 'none',
                      border: 'none',
                      color: colors.light.textMuted,
                      fontSize: '14px',
                      cursor: 'pointer',
                    }}
                  >
                    ✕
                  </button>
                </div>

                {/* Price Display */}
                <div
                  style={{
                    backgroundColor: isCheapest ? '#FFFBEB' : '#F8FAFC',
                    padding: '12px',
                    borderRadius: radii.md,
                    margin: '14px 0',
                    textAlign: 'center',
                    border: `1px solid ${isCheapest ? '#FDE68A' : '#E2E8F0'}`,
                  }}
                >
                  <div style={{ fontSize: '11px', color: colors.light.textSecondary, fontWeight: 600 }}>
                    Medicine Price
                  </div>
                  <div style={{ fontSize: '22px', fontWeight: 900, color: colors.brand.primary }}>
                    ₹{stock.sellingPrice.toFixed(2)}
                  </div>
                  <div style={{ fontSize: '11px', color: colors.light.textMuted }}>
                    MRP ₹{stock.mrp.toFixed(2)}{' '}
                    {stock.discountPercent > 0 && (
                      <span style={{ color: '#059669', fontWeight: 700 }}>({stock.discountPercent}% OFF)</span>
                    )}
                  </div>
                </div>

                {/* Availability Tier */}
                <div style={{ marginBottom: '14px' }}>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: colors.light.textSecondary, marginBottom: '4px' }}>
                    STOCK FRESHNESS
                  </div>
                  <AvailabilityBadge
                    status={stock.availabilityStatus}
                    availableQuantity={stock.availableQuantity}
                    lastUpdatedText={stock.lastUpdatedDisplay}
                    size="normal"
                    showSubtext={true}
                  />
                </div>

                {/* Dimension Comparison List */}
                <div style={{ fontSize: '12px', display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F1F5F9', paddingBottom: '6px' }}>
                    <span style={{ color: '#64748B' }}>Distance:</span>
                    <strong>{stock.distanceKm} km</strong>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F1F5F9', paddingBottom: '6px' }}>
                    <span style={{ color: '#64748B' }}>Operating Hours:</span>
                    <strong style={{ color: stock.isOpenNow ? '#065F46' : '#94A3B8' }}>
                      {stock.branch.is24x7 ? '24 Hours Open' : `${stock.branch.openingTime} - ${stock.branch.closingTime}`}
                    </strong>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F1F5F9', paddingBottom: '6px' }}>
                    <span style={{ color: '#64748B' }}>Cold Chain (2-8°C):</span>
                    <strong>{stock.branch.hasColdChain ? '❄️ Dedicated Unit' : '❌ Not Available'}</strong>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F1F5F9', paddingBottom: '6px' }}>
                    <span style={{ color: '#64748B' }}>Fulfillment:</span>
                    <strong>
                      {stock.branch.hasDelivery
                        ? `🛵 Delivery (${stock.branch.deliveryMinMinutes}-${stock.branch.deliveryMaxMinutes}m)`
                        : '🚶 Counter Pickup'}
                    </strong>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F1F5F9', paddingBottom: '6px' }}>
                    <span style={{ color: '#64748B' }}>Licensed Store:</span>
                    <strong>{stock.pharmacy.isVerified ? '🛡️ Form 20/21 Verified' : 'Pending Verification'}</strong>
                  </div>
                </div>

                {/* Reserve Action Button */}
                <div style={{ marginTop: '18px' }}>
                  <button
                    type="button"
                    disabled={stock.availabilityStatus === 'OUT_OF_STOCK'}
                    onClick={() => onReserve(stock)}
                    style={{
                      width: '100%',
                      padding: '12px',
                      borderRadius: radii.md,
                      backgroundColor: stock.availabilityStatus === 'OUT_OF_STOCK'
                        ? '#E2E8F0'
                        : isCheapest
                        ? colors.brand.gold
                        : colors.brand.primary,
                      color: stock.availabilityStatus === 'OUT_OF_STOCK' ? '#94A3B8' : '#FFFFFF',
                      border: 'none',
                      fontSize: '13px',
                      fontWeight: 800,
                      cursor: stock.availabilityStatus === 'OUT_OF_STOCK' ? 'not-allowed' : 'pointer',
                      boxShadow: isCheapest ? '0 4px 12px rgba(251, 139, 36, 0.35)' : 'none',
                    }}
                  >
                    {stock.availabilityStatus === 'OUT_OF_STOCK' ? 'Out of Stock' : 'Smart Reserve Here'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
