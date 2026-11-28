import React, { useState, useMemo, useEffect } from 'react';
import type {
  EvaluatedPharmacyStock,
  PharmacyFilterOptions,
  PharmacySortOption,
  AvailabilityStatus,
  SupportedLanguage,
} from '@mednivo/types';
import { MEDICINE_CATALOGUE } from '@mednivo/types';
import { PharmacyService } from '../../../../api/src/pharmacy.service';
import { MockTeroMedAdapter } from '../../../../api/src/teromed-adapter';
import { CustomMap } from '../../components/CustomMap';
import { PharmacyCard } from '../../components/PharmacyCard';
import { BottomSheet, SnapPoint } from '../../components/BottomSheet';
import { PharmacyDetailModal } from '../../components/PharmacyDetailModal';
import { PharmacyComparisonModal } from '../../components/PharmacyComparisonModal';
import { colors, radii, shadows } from '../../../../../design-system/tokens';
import { getDictionary } from '@mednivo/i18n';

interface PharmacyDiscoveryPageProps {
  initialCity?: string;
  initialMedicineId?: string;
  initialTierFilter?: 'ALL' | AvailabilityStatus;
  initialCompareIds?: string[];
  initialDetailBranchId?: string;
  currentLanguage?: SupportedLanguage;
  onLanguageChange?: (lang: SupportedLanguage) => void;
  onNavigateHome?: () => void;
  onNavigateSearch?: () => void;
}

export const PharmacyDiscoveryPage: React.FC<PharmacyDiscoveryPageProps> = ({
  initialCity = 'Ahmedabad',
  initialMedicineId = 'med_001',
  initialTierFilter = 'ALL',
  initialCompareIds = [],
  initialDetailBranchId,
  currentLanguage = 'en',
  onLanguageChange,
  onNavigateHome,
  onNavigateSearch,
}) => {
  const dict = getDictionary(currentLanguage);

  // Initialize service with Mock TeroMed POS adapter
  const [adapter] = useState(() => new MockTeroMedAdapter(350));
  const [service] = useState(() => new PharmacyService(adapter));

  // State
  const [city, setCity] = useState<string>(initialCity);
  const [medicineId, setMedicineId] = useState<string>(initialMedicineId);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [tierFilter, setTierFilter] = useState<'ALL' | AvailabilityStatus>(initialTierFilter);
  const [openNowOnly, setOpenNowOnly] = useState<boolean>(false);
  const [pickupOnly, setPickupOnly] = useState<boolean>(false);
  const [deliveryOnly, setDeliveryOnly] = useState<boolean>(false);
  const [verifiedOnly, setVerifiedOnly] = useState<boolean>(false);
  const [coldChainOnly, setColdChainOnly] = useState<boolean>(false);
  const [onlyFavourites, setOnlyFavourites] = useState<boolean>(false);
  const [sortOption, setSortOption] = useState<PharmacySortOption>('CLOSEST');

  const [selectedBranchId, setSelectedBranchId] = useState<string | undefined>(initialDetailBranchId);
  const [detailModalStock, setDetailModalStock] = useState<EvaluatedPharmacyStock | null>(null);
  const [comparisonIds, setComparisonIds] = useState<string[]>(initialCompareIds);
  const [showComparisonModal, setShowComparisonModal] = useState<boolean>(initialCompareIds.length > 0);
  const [isConfirmingId, setIsConfirmingId] = useState<string | null>(null);
  const [confirmationToast, setConfirmationToast] = useState<string | null>(null);
  const [mobileSnap, setMobileSnap] = useState<SnapPoint>('half');
  const [viewportWidth, setViewportWidth] = useState<number>(typeof window !== 'undefined' ? window.innerWidth : 1200);

  // Handle Window Resize
  useEffect(() => {
    const handleResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isDesktop = viewportWidth >= 880;

  // Selected Medicine details
  const activeMedicine = useMemo(() => {
    return MEDICINE_CATALOGUE.find(m => m.id === medicineId) || MEDICINE_CATALOGUE[0];
  }, [medicineId]);

  // City Coordinates
  const cityCoordinates: Record<string, { lat: number; lon: number }> = {
    Ahmedabad: { lat: 23.0338, lon: 72.5850 },
    Surat: { lat: 21.1702, lon: 72.8311 },
    Vadodara: { lat: 22.3072, lon: 73.1812 },
    Rajkot: { lat: 22.3039, lon: 70.8022 },
  };

  const userCoords = cityCoordinates[city] || cityCoordinates.Ahmedabad;

  // Search and Evaluate Nearby Pharmacies
  const [stockVersion, setStockVersion] = useState<number>(0);
  const evaluatedPharmacies = useMemo(() => {
    // depend on stockVersion to trigger re-evaluation after confirmation
    void stockVersion;

    const filters: PharmacyFilterOptions = {
      city,
      searchMedicineId: medicineId,
      query: searchQuery,
      availabilityTier: tierFilter,
      openNow: openNowOnly,
      hasPickup: pickupOnly,
      hasDelivery: deliveryOnly,
      verifiedOnly,
      coldChainOnly,
      onlyFavourites,
    };

    return service.searchNearbyPharmacies(
      userCoords.lat,
      userCoords.lon,
      filters,
      sortOption
    );
  }, [
    service,
    city,
    medicineId,
    searchQuery,
    tierFilter,
    openNowOnly,
    pickupOnly,
    deliveryOnly,
    verifiedOnly,
    coldChainOnly,
    onlyFavourites,
    sortOption,
    userCoords.lat,
    userCoords.lon,
    stockVersion,
  ]);

  // Initial Detail Branch setup
  useEffect(() => {
    if (initialDetailBranchId) {
      const match = evaluatedPharmacies.find(p => p.branch.id === initialDetailBranchId);
      if (match) {
        setDetailModalStock(match);
        setSelectedBranchId(initialDetailBranchId);
      }
    }
  }, [initialDetailBranchId, evaluatedPharmacies]);

  // Action: "Ask pharmacy to confirm"
  const handleRequestConfirm = async (branchId: string, medId: string) => {
    setIsConfirmingId(branchId);
    try {
      const res = await service.requestPharmacistConfirmation(branchId, medId);
      if (res.success) {
        setStockVersion(v => v + 1);
        setConfirmationToast(`⚡ ${res.message} (${res.confirmedQuantity} units reserved)`);
        setTimeout(() => setConfirmationToast(null), 4500);

        // Update active modal stock if open
        if (detailModalStock && detailModalStock.branch.id === branchId) {
          const updated = service.searchNearbyPharmacies(userCoords.lat, userCoords.lon, { searchMedicineId: medId })
            .find(p => p.branch.id === branchId);
          if (updated) setDetailModalStock(updated);
        }
      }
    } catch {
      setConfirmationToast('Failed to contact pharmacy POS. Please try again.');
    } finally {
      setIsConfirmingId(null);
    }
  };

  const handleToggleFavourite = (branchId: string) => {
    service.toggleFavourite(branchId);
    setStockVersion(v => v + 1);
  };

  const handleToggleCompare = (branchId: string) => {
    setComparisonIds(prev => {
      if (prev.includes(branchId)) {
        return prev.filter(id => id !== branchId);
      } else {
        if (prev.length >= 3) {
          alert('You can compare up to 3 pharmacies side-by-side.');
          return prev;
        }
        return [...prev, branchId];
      }
    });
  };

  const comparisonItems = useMemo(() => {
    return comparisonIds
      .map(id => evaluatedPharmacies.find(p => p.branch.id === id))
      .filter((p): p is EvaluatedPharmacyStock => p !== undefined);
  }, [comparisonIds, evaluatedPharmacies]);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        width: '100%',
        backgroundColor: colors.light.background,
        overflow: 'hidden',
        fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
      }}
    >
      {/* Top Application Navigation Bar */}
      <header
        style={{
          height: '64px',
          backgroundColor: '#FFFFFF',
          borderBottom: '1px solid #E2E8F0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 20px',
          zIndex: 40,
          boxShadow: '0 2px 4px rgba(15, 76, 92, 0.04)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          {/* Brand Motif & Logo */}
          <div
            onClick={onNavigateHome}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              cursor: 'pointer',
            }}
          >
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                backgroundColor: colors.brand.primary,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FFFFFF',
                fontWeight: 900,
                fontSize: '18px',
                boxShadow: '0 2px 8px rgba(15, 76, 92, 0.3)',
              }}
            >
              M
            </div>
            <div>
              <div style={{ fontSize: '18px', fontWeight: 900, color: colors.brand.primary, letterSpacing: '-0.4px', lineHeight: 1 }}>
                MedNivo
              </div>
              <div style={{ fontSize: '10px', color: colors.light.textSecondary, fontWeight: 700, letterSpacing: '0.4px' }}>
                LIVESTOCK DISCOVERY
              </div>
            </div>
          </div>

          {/* City Selector Dropdown */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginLeft: '12px' }}>
            <span style={{ fontSize: '14px' }}>📍</span>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              style={{
                padding: '6px 12px',
                borderRadius: '8px',
                border: '1.5px solid #CBD5E1',
                backgroundColor: '#F8FAFC',
                color: colors.brand.primary,
                fontWeight: 700,
                fontSize: '13px',
                cursor: 'pointer',
                outline: 'none',
              }}
            >
              <option value="Ahmedabad">Ahmedabad (12 Pharmacies)</option>
              <option value="Surat">Surat (8 Pharmacies)</option>
              <option value="Vadodara">Vadodara (6 Pharmacies)</option>
              <option value="Rajkot">Rajkot (4 Pharmacies)</option>
            </select>
          </div>
        </div>

        {/* Search Medicine Switcher & Language Switcher */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {/* Quick Medicine Switcher Pills */}
          <div style={{ display: isDesktop ? 'flex' : 'none', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, color: colors.light.textSecondary }}>Medicine:</span>
            {[
              { id: 'med_001', label: 'Augmentin 625 Duo' },
              { id: 'med_009', label: 'Dolo 650' },
              { id: 'med_015', label: 'Telma 40' },
              { id: 'med_035', label: 'Lantus Insulin ❄️' },
            ].map(m => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMedicineId(m.id)}
                style={{
                  padding: '5px 10px',
                  borderRadius: '6px',
                  border: medicineId === m.id ? `1.5px solid ${colors.brand.primary}` : '1px solid #E2E8F0',
                  backgroundColor: medicineId === m.id ? colors.brand.primarySubtle : '#FFFFFF',
                  color: medicineId === m.id ? colors.brand.primary : colors.light.textSecondary,
                  fontSize: '11.5px',
                  fontWeight: medicineId === m.id ? 800 : 500,
                  cursor: 'pointer',
                }}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Search Button */}
          {onNavigateSearch && (
            <button
              type="button"
              onClick={onNavigateSearch}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 14px',
                borderRadius: '8px',
                backgroundColor: '#F1F5F9',
                border: '1px solid #CBD5E1',
                color: colors.brand.primary,
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              🔍 Search Medicines
            </button>
          )}

          {/* Language Switcher */}
          {onLanguageChange && (
            <div style={{ display: 'flex', borderRadius: '8px', border: '1px solid #CBD5E1', overflow: 'hidden' }}>
              {(['en', 'gu', 'hi'] as SupportedLanguage[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => onLanguageChange(lang)}
                  style={{
                    padding: '5px 9px',
                    border: 'none',
                    backgroundColor: currentLanguage === lang ? colors.brand.primary : '#FFFFFF',
                    color: currentLanguage === lang ? '#FFFFFF' : colors.light.textSecondary,
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {lang.toUpperCase()}
                </button>
              ))}
            </div>
          )}
        </div>
      </header>

      {/* Confirmation Toast Alert */}
      {confirmationToast && (
        <div
          style={{
            position: 'fixed',
            top: '76px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 100,
            backgroundColor: '#065F46',
            color: '#FFFFFF',
            padding: '12px 22px',
            borderRadius: '12px',
            boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
            fontSize: '13.5px',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            animation: 'fadeInDown 0.3s ease',
          }}
        >
          <span>✓</span>
          <span>{confirmationToast}</span>
        </div>
      )}

      {/* Main Split Layout */}
      <div style={{ flex: 1, display: 'flex', position: 'relative', overflow: 'hidden' }}>
        {/* LEFT PANEL: Filter, Search & Pharmacy List (Desktop 440px / Mobile inside bottom sheet) */}
        {isDesktop && (
          <aside
            style={{
              width: '450px',
              backgroundColor: '#FFFFFF',
              borderRight: '1px solid #E2E8F0',
              display: 'flex',
              flexDirection: 'column',
              zIndex: 10,
              boxShadow: '2px 0 8px rgba(0,0,0,0.03)',
            }}
          >
            {/* Filter & Medicine Header */}
            <div style={{ padding: '16px 20px 12px 20px', borderBottom: '1px solid #F1F5F9' }}>
              {/* Active Medicine Banner */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  backgroundColor: colors.brand.primarySubtle,
                  borderRadius: '10px',
                  padding: '10px 14px',
                  marginBottom: '14px',
                  border: '1px solid rgba(15, 76, 92, 0.15)',
                }}
              >
                <div>
                  <div style={{ fontSize: '10.5px', fontWeight: 800, color: colors.brand.primary, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Searching Stock For
                  </div>
                  <div style={{ fontSize: '15px', fontWeight: 900, color: colors.brand.primary }}>
                    {activeMedicine.brandName}
                  </div>
                  <div style={{ fontSize: '11px', color: colors.light.textSecondary }}>
                    {activeMedicine.genericComposition} · {activeMedicine.strength}
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '10px', color: '#047857', fontWeight: 700 }}>
                    MRP ₹{activeMedicine.mrp.toFixed(2)}
                  </div>
                  <div style={{ fontSize: '11px', color: colors.brand.primary, fontWeight: 800 }}>
                    {activeMedicine.packSize}
                  </div>
                </div>
              </div>

              {/* Search Locality Input */}
              <div style={{ position: 'relative', marginBottom: '12px' }}>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search pharmacy, locality, road..."
                  style={{
                    width: '100%',
                    padding: '10px 36px 10px 12px',
                    borderRadius: '8px',
                    border: '1.5px solid #CBD5E1',
                    fontSize: '13px',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    style={{
                      position: 'absolute',
                      right: '10px',
                      top: '10px',
                      background: 'none',
                      border: 'none',
                      color: '#94A3B8',
                      cursor: 'pointer',
                    }}
                  >
                    ✕
                  </button>
                ) : (
                  <span style={{ position: 'absolute', right: '12px', top: '10px', color: '#94A3B8' }}>
                    🔍
                  </span>
                )}
              </div>

              {/* Canonical 5-Tier Freshness Filter Pills */}
              <div style={{ marginBottom: '10px' }}>
                <div style={{ fontSize: '11px', fontWeight: 800, color: colors.light.textSecondary, marginBottom: '6px' }}>
                  AVAILABILITY FRESHNESS TIERS
                </div>
                <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                  {[
                    { id: 'ALL', label: 'All Tiers' },
                    { id: 'LIVE_SYNCED', label: '● Live Synced', color: '#10B981' },
                    { id: 'RECENTLY_CONFIRMED', label: '● Confirmed', color: '#0F4C5C' },
                    { id: 'CONFIRMATION_REQUIRED', label: '● Needs Check', color: '#FB8B24' },
                    { id: 'OUT_OF_STOCK', label: '● Out of Stock', color: '#EF4444' },
                    { id: 'UNKNOWN', label: '● Unverified', color: '#9CA3AF' },
                  ].map(t => {
                    const isSelected = tierFilter === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTierFilter(t.id as any)}
                        style={{
                          padding: '4px 9px',
                          borderRadius: '6px',
                          border: isSelected ? '1.5px solid #0F4C5C' : '1px solid #E2E8F0',
                          backgroundColor: isSelected ? colors.brand.primarySubtle : '#FFFFFF',
                          color: isSelected ? colors.brand.primary : colors.light.textPrimary,
                          fontSize: '11px',
                          fontWeight: isSelected ? 800 : 600,
                          cursor: 'pointer',
                        }}
                      >
                        {t.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Secondary Feature Filter Chips */}
              <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap', marginBottom: '8px' }}>
                <button
                  type="button"
                  onClick={() => setOpenNowOnly(!openNowOnly)}
                  style={{
                    padding: '4px 8px',
                    borderRadius: '6px',
                    border: openNowOnly ? `1.5px solid #059669` : '1px solid #E2E8F0',
                    backgroundColor: openNowOnly ? '#ECFDF5' : '#FFFFFF',
                    color: openNowOnly ? '#065F46' : colors.light.textSecondary,
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {openNowOnly ? '✓ Open Now' : 'Open Now'}
                </button>
                <button
                  type="button"
                  onClick={() => setDeliveryOnly(!deliveryOnly)}
                  style={{
                    padding: '4px 8px',
                    borderRadius: '6px',
                    border: deliveryOnly ? `1.5px solid #7E22CE` : '1px solid #E2E8F0',
                    backgroundColor: deliveryOnly ? '#FAF5FF' : '#FFFFFF',
                    color: deliveryOnly ? '#7E22CE' : colors.light.textSecondary,
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {deliveryOnly ? '✓ Home Delivery' : 'Home Delivery'}
                </button>
                <button
                  type="button"
                  onClick={() => setColdChainOnly(!coldChainOnly)}
                  style={{
                    padding: '4px 8px',
                    borderRadius: '6px',
                    border: coldChainOnly ? `1.5px solid #0284C7` : '1px solid #E2E8F0',
                    backgroundColor: coldChainOnly ? '#E0F2FE' : '#FFFFFF',
                    color: coldChainOnly ? '#0369A1' : colors.light.textSecondary,
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {coldChainOnly ? '✓ Cold Chain' : 'Cold Chain (2-8°C)'}
                </button>
                <button
                  type="button"
                  onClick={() => setVerifiedOnly(!verifiedOnly)}
                  style={{
                    padding: '4px 8px',
                    borderRadius: '6px',
                    border: verifiedOnly ? `1.5px solid #0F4C5C` : '1px solid #E2E8F0',
                    backgroundColor: verifiedOnly ? colors.brand.primarySubtle : '#FFFFFF',
                    color: verifiedOnly ? colors.brand.primary : colors.light.textSecondary,
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {verifiedOnly ? '✓ Verified (Form 20/21)' : 'Verified Store'}
                </button>
                <button
                  type="button"
                  onClick={() => setOnlyFavourites(!onlyFavourites)}
                  style={{
                    padding: '4px 8px',
                    borderRadius: '6px',
                    border: onlyFavourites ? `1.5px solid ${colors.brand.accent}` : '1px solid #E2E8F0',
                    backgroundColor: onlyFavourites ? colors.brand.accentSubtle : '#FFFFFF',
                    color: onlyFavourites ? colors.brand.accent : colors.light.textSecondary,
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {onlyFavourites ? '❤️ Favourites' : '🤍 Favourites'}
                </button>
              </div>

              {/* Results Count & Sort Dropdown */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px' }}>
                <span style={{ fontSize: '12.5px', fontWeight: 800, color: colors.light.textPrimary }}>
                  {evaluatedPharmacies.length} pharmacies found in {city}
                </span>

                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span style={{ fontSize: '11px', color: colors.light.textSecondary }}>Sort:</span>
                  <select
                    value={sortOption}
                    onChange={(e) => setSortOption(e.target.value as PharmacySortOption)}
                    style={{
                      padding: '4px 8px',
                      borderRadius: '6px',
                      border: '1px solid #CBD5E1',
                      fontSize: '11px',
                      fontWeight: 700,
                      color: colors.brand.primary,
                      backgroundColor: '#FFFFFF',
                    }}
                  >
                    <option value="CLOSEST">Closest Distance</option>
                    <option value="AVAILABILITY">Stock Freshness</option>
                    <option value="PRICE_ASC">Lowest Price</option>
                    <option value="CONVENIENCE">Convenience</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Scrollable Pharmacy List */}
            <div
              style={{
                flex: 1,
                overflowY: 'auto',
                padding: '16px 20px',
              }}
            >
              {evaluatedPharmacies.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 20px', color: colors.light.textSecondary }}>
                  <div style={{ fontSize: '36px', marginBottom: '12px' }}>🏪</div>
                  <h4 style={{ margin: '0 0 6px 0', fontSize: '16px', fontWeight: 800, color: colors.light.textPrimary }}>
                    No matching pharmacies found
                  </h4>
                  <p style={{ margin: 0, fontSize: '12px' }}>
                    Try clearing the filters or selecting a different availability tier.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setTierFilter('ALL');
                      setOpenNowOnly(false);
                      setDeliveryOnly(false);
                      setColdChainOnly(false);
                      setVerifiedOnly(false);
                      setSearchQuery('');
                      setOnlyFavourites(false);
                    }}
                    style={{
                      marginTop: '14px',
                      padding: '8px 16px',
                      borderRadius: '8px',
                      backgroundColor: colors.brand.primary,
                      color: '#FFFFFF',
                      border: 'none',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Reset All Filters
                  </button>
                </div>
              ) : (
                evaluatedPharmacies.map(stock => (
                  <PharmacyCard
                    key={stock.branch.id}
                    stock={stock}
                    isSelected={selectedBranchId === stock.branch.id}
                    isFavourite={service.isFavourite(stock.branch.id)}
                    isInComparison={comparisonIds.includes(stock.branch.id)}
                    onSelect={(s) => setSelectedBranchId(s.branch.id)}
                    onToggleFavourite={handleToggleFavourite}
                    onToggleCompare={handleToggleCompare}
                    onViewDetails={(s) => setDetailModalStock(s)}
                    onReserve={(s) => alert(`Smart Reserve started for ${s.pharmacy.tradeName}. 60-minute hold initiated!`)}
                    onRequestConfirm={handleRequestConfirm}
                    isConfirming={isConfirmingId === stock.branch.id}
                  />
                ))
              )}
            </div>
          </aside>
        )}

        {/* RIGHT PANEL: Custom Vector Map (Always active in Desktop; background in Mobile) */}
        <main style={{ flex: 1, position: 'relative', height: '100%' }}>
          <CustomMap
            pharmacies={evaluatedPharmacies}
            selectedPharmacyId={selectedBranchId}
            onSelectPharmacy={(stock) => {
              setSelectedBranchId(stock.branch.id);
              if (!isDesktop) setMobileSnap('half');
            }}
            userLocation={{ latitude: userCoords.lat, longitude: userCoords.lon, label: `${city} Central` }}
            currentCity={city}
            onCityChange={(c) => setCity(c)}
            onRequestConfirm={handleRequestConfirm}
            isConfirmingId={isConfirmingId}
          />

          {/* Floating Comparison Tray (Sticky across Desktop & Mobile) */}
          {comparisonIds.length > 0 && (
            <div
              style={{
                position: 'absolute',
                top: '20px',
                right: '70px',
                zIndex: 35,
                backgroundColor: '#FFFFFF',
                borderRadius: '14px',
                padding: '10px 16px',
                boxShadow: '0 8px 24px rgba(15, 76, 92, 0.18)',
                border: `1.5px solid ${colors.brand.primary}`,
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                animation: 'fadeInDown 0.25s ease',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '18px' }}>⚖️</span>
                <span style={{ fontSize: '13px', fontWeight: 800, color: colors.light.textPrimary }}>
                  {comparisonIds.length} Stores Selected
                </span>
              </div>

              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  type="button"
                  onClick={() => setShowComparisonModal(true)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '8px',
                    backgroundColor: colors.brand.primary,
                    color: '#FFFFFF',
                    border: 'none',
                    fontSize: '12px',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  Compare Side-by-Side ➔
                </button>
                <button
                  type="button"
                  onClick={() => setComparisonIds([])}
                  style={{
                    padding: '8px',
                    borderRadius: '8px',
                    backgroundColor: '#F1F5F9',
                    border: 'none',
                    color: colors.light.textSecondary,
                    cursor: 'pointer',
                    fontSize: '12px',
                  }}
                  title="Clear comparison"
                >
                  ✕
                </button>
              </div>
            </div>
          )}
        </main>

        {/* MOBILE BOTTOM SHEET (Rendered only on narrow mobile screens) */}
        {!isDesktop && (
          <BottomSheet
            snapPoint={mobileSnap}
            onSnapChange={setMobileSnap}
            headerContent={
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <strong style={{ fontSize: '14px', color: colors.light.textPrimary }}>
                    {evaluatedPharmacies.length} Pharmacies Nearby
                  </strong>
                  <div style={{ fontSize: '11px', color: colors.light.textSecondary }}>
                    {activeMedicine.brandName} · {city}
                  </div>
                </div>
                {comparisonIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowComparisonModal(true)}
                    style={{
                      padding: '6px 10px',
                      borderRadius: '6px',
                      backgroundColor: colors.brand.primary,
                      color: '#FFFFFF',
                      fontSize: '11px',
                      fontWeight: 700,
                      border: 'none',
                    }}
                  >
                    Compare ({comparisonIds.length})
                  </button>
                )}
              </div>
            }
          >
            {evaluatedPharmacies.map(stock => (
              <PharmacyCard
                key={stock.branch.id}
                stock={stock}
                isSelected={selectedBranchId === stock.branch.id}
                isFavourite={service.isFavourite(stock.branch.id)}
                isInComparison={comparisonIds.includes(stock.branch.id)}
                onSelect={(s) => setSelectedBranchId(s.branch.id)}
                onToggleFavourite={handleToggleFavourite}
                onToggleCompare={handleToggleCompare}
                onViewDetails={(s) => setDetailModalStock(s)}
                onReserve={(s) => alert(`Smart Reserve started for ${s.pharmacy.tradeName}. 60-minute hold initiated!`)}
                onRequestConfirm={handleRequestConfirm}
                isConfirming={isConfirmingId === stock.branch.id}
              />
            ))}
          </BottomSheet>
        )}
      </div>

      {/* Pharmacy Detail Inspector Modal */}
      <PharmacyDetailModal
        stock={detailModalStock}
        onClose={() => setDetailModalStock(null)}
        onReserve={(s) => alert(`Smart Reserve started for ${s.pharmacy.tradeName}. 60-minute hold initiated!`)}
        onRequestConfirm={handleRequestConfirm}
        isConfirming={isConfirmingId === detailModalStock?.branch.id}
      />

      {/* Pharmacy Side-by-Side Comparison Modal */}
      {showComparisonModal && (
        <PharmacyComparisonModal
          items={comparisonItems}
          onClose={() => setShowComparisonModal(false)}
          onRemoveItem={(id) => setComparisonIds(prev => prev.filter(x => x !== id))}
          onReserve={(s) => alert(`Smart Reserve started for ${s.pharmacy.tradeName}. 60-minute hold initiated!`)}
        />
      )}
    </div>
  );
};
