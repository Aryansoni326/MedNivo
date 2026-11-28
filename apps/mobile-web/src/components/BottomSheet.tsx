import React, { useState } from 'react';
import { colors, radii, shadows } from '../../../../design-system/tokens';

export type SnapPoint = 'collapsed' | 'half' | 'expanded';

interface BottomSheetProps {
  children: React.ReactNode;
  snapPoint?: SnapPoint;
  onSnapChange?: (snap: SnapPoint) => void;
  headerContent?: React.ReactNode;
}

export const BottomSheet: React.FC<BottomSheetProps> = ({
  children,
  snapPoint: controlledSnap,
  onSnapChange,
  headerContent,
}) => {
  const [internalSnap, setInternalSnap] = useState<SnapPoint>('half');
  const snap = controlledSnap || internalSnap;

  const getSnapHeight = () => {
    switch (snap) {
      case 'collapsed':
        return '110px';
      case 'half':
        return '52%';
      case 'expanded':
        return '88%';
    }
  };

  const handleToggle = () => {
    const next: SnapPoint = snap === 'collapsed' ? 'half' : snap === 'half' ? 'expanded' : 'half';
    if (onSnapChange) {
      onSnapChange(next);
    } else {
      setInternalSnap(next);
    }
  };

  const cycleSnap = (target: SnapPoint) => {
    if (onSnapChange) {
      onSnapChange(target);
    } else {
      setInternalSnap(target);
    }
  };

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: getSnapHeight(),
        backgroundColor: colors.light.surface,
        borderTopLeftRadius: radii['2xl'],
        borderTopRightRadius: radii['2xl'],
        boxShadow: '0 -6px 24px rgba(15, 76, 92, 0.16)',
        borderTop: '1px solid rgba(15, 76, 92, 0.12)',
        zIndex: 50,
        display: 'flex',
        flexDirection: 'column',
        transition: 'height 0.32s cubic-bezier(0.16, 1, 0.3, 1)',
        overflow: 'hidden',
      }}
    >
      {/* Draggable Header Handle Area */}
      <div
        onClick={handleToggle}
        style={{
          padding: '10px 16px 8px 16px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          cursor: 'pointer',
          borderBottom: '1px solid #F1F5F9',
          backgroundColor: '#FFFFFF',
        }}
      >
        {/* Grab Handle Pill */}
        <div
          style={{
            width: '40px',
            height: '4px',
            borderRadius: '2px',
            backgroundColor: '#CBD5E1',
            marginBottom: '8px',
          }}
        />

        {/* Snap Point Quick Switchers */}
        <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ flex: 1 }}>{headerContent}</div>

          <div style={{ display: 'flex', gap: '4px', marginLeft: '8px' }}>
            <button
              type="button"
              aria-label="Collapse view"
              onClick={(e) => {
                e.stopPropagation();
                cycleSnap('collapsed');
              }}
              style={{
                background: snap === 'collapsed' ? colors.brand.primarySubtle : '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: '6px',
                padding: '4px 8px',
                fontSize: '11px',
                cursor: 'pointer',
                fontWeight: snap === 'collapsed' ? 700 : 500,
                color: snap === 'collapsed' ? colors.brand.primary : colors.light.textSecondary,
              }}
            >
              Peek
            </button>
            <button
              type="button"
              aria-label="Half sheet view"
              onClick={(e) => {
                e.stopPropagation();
                cycleSnap('half');
              }}
              style={{
                background: snap === 'half' ? colors.brand.primarySubtle : '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: '6px',
                padding: '4px 8px',
                fontSize: '11px',
                cursor: 'pointer',
                fontWeight: snap === 'half' ? 700 : 500,
                color: snap === 'half' ? colors.brand.primary : colors.light.textSecondary,
              }}
            >
              Half
            </button>
            <button
              type="button"
              aria-label="Expand list view"
              onClick={(e) => {
                e.stopPropagation();
                cycleSnap('expanded');
              }}
              style={{
                background: snap === 'expanded' ? colors.brand.primarySubtle : '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: '6px',
                padding: '4px 8px',
                fontSize: '11px',
                cursor: 'pointer',
                fontWeight: snap === 'expanded' ? 700 : 500,
                color: snap === 'expanded' ? colors.brand.primary : colors.light.textSecondary,
              }}
            >
              Full
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable Sheet Content */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '12px 16px',
          WebkitOverflowScrolling: 'touch',
        }}
      >
        {children}
      </div>
    </div>
  );
};
