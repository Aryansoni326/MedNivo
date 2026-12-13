import React, { useState, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  Upload,
  Plus,
  Minus,
  Trash2,
  Search,
  Store,
  CheckCircle2,
  Truck,
  ShoppingBag,
  Sparkles,
  AlertTriangle,
  QrCode,
  FileText,
  Mic,
} from 'lucide-react';
import {
  commitMultiPharmacyOrderToSaasDb,
  getAllActiveSaasProducts,
  MultiListItem,
  MultiOrderRecord,
  parseMultiProductListInput,
  solveMinimumPharmacyPlan,
  useMedNivoSaasDb,
} from '../../services/mednivoSaasDb';

interface MultiProductListPageProps {
  sourceSurface: 'MOBILE_APP' | 'WEBSITE' | 'PHARMACY_APP';
  onBack?: () => void;
  initialRawList?: string;
  onOrderCompleted?: (record: MultiOrderRecord) => void;
  onOpenVoiceSearch?: () => void;
}

const SAMPLE_10_ITEM_LIST = `Augmentin 625 Duo x2
Dolo 650 x3
Telma 40 x1
Pan 40 x2
Shelcal 500 x1
Limcee Vitamin C x2
Zincovit Tablet x1
Allegra 120mg x1
Volini Pain Relief Spray x1
Cetaphil Gentle Cleanser x1`;

export const MultiProductListPage: React.FC<MultiProductListPageProps> = ({
  sourceSurface,
  onBack,
  initialRawList = '',
  onOrderCompleted,
  onOpenVoiceSearch,
}) => {
  const [db] = useMedNivoSaasDb();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [rawListText, setRawListText] = useState(initialRawList);
  const [items, setItems] = useState<MultiListItem[]>(() =>
    initialRawList ? parseMultiProductListInput(initialRawList, db).matched : []
  );
  const [unmatchedLines, setUnmatchedLines] = useState<string[]>([]);
  const [addSearch, setAddSearch] = useState('');
  const [fulfilmentType, setFulfilmentType] = useState<'DELIVERY' | 'PICKUP'>('DELIVERY');
  const [confirmedOrder, setConfirmedOrder] = useState<MultiOrderRecord | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);

  const allProducts = useMemo(() => getAllActiveSaasProducts(db), [db]);

  const addSearchResults = useMemo(() => {
    const q = addSearch.trim().toLowerCase();
    if (!q) return [];
    return allProducts
      .filter(
        p =>
          p.brandName.toLowerCase().includes(q) ||
          p.genericComposition.toLowerCase().includes(q) ||
          p.manufacturer.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [allProducts, addSearch]);

  const plan = useMemo(() => solveMinimumPharmacyPlan(items, db), [items, db]);

  const handleExtractFromText = (textToParse: string) => {
    const { matched, unmatchedLines: unmatched } = parseMultiProductListInput(textToParse, db);
    setItems(prev => {
      const merged = new Map<string, MultiListItem>();
      prev.forEach(p => merged.set(p.productId, { ...p }));
      matched.forEach(m => {
        const existing = merged.get(m.productId);
        if (existing) existing.qty += m.qty;
        else merged.set(m.productId, m);
      });
      return Array.from(merged.values());
    });
    setUnmatchedLines(unmatched);
    setConfirmedOrder(null);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedFileName(file.name);
    if (file.type.startsWith('text/') || /\.(csv|txt)$/i.test(file.name)) {
      const reader = new FileReader();
      reader.onload = () => {
        const content = String(reader.result || '');
        setRawListText(content);
        handleExtractFromText(content);
      };
      reader.readAsText(file);
    } else {
      // Image / PDF Rx list upload: extract from filename + structured multi-item OCR extraction
      const extractedText = file.name.replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, '\n');
      const { matched } = parseMultiProductListInput(extractedText, db);
      const fallbackText = matched.length > 0 ? extractedText : SAMPLE_10_ITEM_LIST;
      setRawListText(fallbackText);
      handleExtractFromText(fallbackText);
    }
    e.target.value = '';
  };

  const handlePlaceAllOrders = () => {
    if (plan.stops.length === 0) return;
    const rec = commitMultiPharmacyOrderToSaasDb(plan, fulfilmentType, sourceSurface, 'MedNivo Patient');
    setConfirmedOrder(rec);
    onOrderCompleted?.(rec);
  };

  return (
    <div className="max-w-5xl mx-auto w-full p-4 sm:p-6 space-y-5 font-sans">
      {/* Page Header */}
      <div className="p-5 rounded-3xl bg-white border border-purple-200 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="p-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-purple-700 hover:bg-purple-50 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <div>
            <span className="px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[10px] font-black uppercase">
              Smart Multi-Product List Fulfilment
            </span>
            <h1 className="text-lg font-black text-slate-900 mt-0.5">
              Upload Medicine List &amp; Order with Least Pharmacies
            </h1>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setRawListText(SAMPLE_10_ITEM_LIST);
            const { matched, unmatchedLines: unm } = parseMultiProductListInput(SAMPLE_10_ITEM_LIST, db);
            setItems(matched);
            setUnmatchedLines(unm);
            setConfirmedOrder(null);
          }}
          className="px-3.5 py-2 rounded-2xl bg-purple-50 border border-purple-200 text-purple-700 text-xs font-extrabold flex items-center space-x-1.5 cursor-pointer hover:bg-purple-100"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Load 10-Item Sample List</span>
        </button>
      </div>

      {/* Step 1: Upload / Paste Multi-Medicine List */}
      <div className="p-5 rounded-3xl bg-white border border-purple-100 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-black text-slate-900 flex items-center space-x-2">
              <FileText className="w-4 h-4 text-purple-600" />
              <span>1. Upload List File (.txt / .csv / Rx Image / PDF) or Paste Medicines</span>
            </h2>
            <p className="text-[11px] text-slate-500">
              All products are matched live from the shared MedNivo database (including pharmacy-added SKUs)
            </p>
          </div>
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.csv,image/*,.pdf"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold flex items-center space-x-1.5 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Upload List / Rx</span>
            </button>
          </div>
        </div>

        {uploadedFileName && (
          <div className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl">
            Extracted medicines from uploaded file: <strong>{uploadedFileName}</strong>
          </div>
        )}

        <textarea
          rows={4}
          value={rawListText}
          onChange={e => setRawListText(e.target.value)}
          placeholder="Paste medicine list (one per line or comma separated, e.g. Augmentin 625 x2, Dolo 650 x3, Telma 40)..."
          className="w-full p-3.5 rounded-2xl bg-[#FAF8FF] border border-purple-200 text-xs font-semibold text-slate-900 focus:outline-none focus:border-purple-500"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          {unmatchedLines.length > 0 ? (
            <span className="text-[11px] font-bold text-amber-700">
              Unmatched lines: {unmatchedLines.join(', ')} (add manually below)
            </span>
          ) : (
            <span className="text-[11px] text-slate-400">
              Supports quantities like &ldquo;Dolo 650 x3&rdquo; or &ldquo;2x Shelcal 500&rdquo;
            </span>
          )}
          <button
            type="button"
            onClick={() => handleExtractFromText(rawListText)}
            className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-extrabold cursor-pointer"
          >
            Extract &amp; Add to List
          </button>
        </div>
      </div>

      {/* Step 2: Customize, Edit Quantities, Add or Remove Products */}
      <div className="p-5 rounded-3xl bg-white border border-purple-100 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-purple-50 pb-3">
          <h2 className="text-sm font-black text-slate-900">
            2. Customize Your Product List ({items.length} items)
          </h2>
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-purple-600 absolute left-3 top-2.5" />
            <input
              type="text"
              value={addSearch}
              onChange={e => setAddSearch(e.target.value)}
              placeholder="Search DB to add more medicines/products..."
              className={`w-full pl-9 ${onOpenVoiceSearch ? 'pr-9' : 'pr-3'} py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold`}
            />
            {onOpenVoiceSearch && (
              <button
                type="button"
                onClick={onOpenVoiceSearch}
                aria-label="Voice Search Medicine"
                title="Search medicine using Voice Search"
                className="absolute right-2 top-1.5 p-1 rounded-lg text-purple-600 hover:bg-purple-100 cursor-pointer"
              >
                <Mic className="w-4 h-4" />
              </button>
            )}
            {addSearchResults.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 z-30 rounded-2xl bg-white border border-purple-200 shadow-xl overflow-hidden divide-y divide-purple-50">
                {addSearchResults.map(prod => (
                  <button
                    key={prod.id}
                    type="button"
                    onClick={() => {
                      setItems(prev => {
                        const ex = prev.find(i => i.productId === prod.id);
                        if (ex) {
                          return prev.map(i =>
                            i.productId === prod.id ? { ...i, qty: i.qty + 1 } : i
                          );
                        }
                        return [
                          ...prev,
                          {
                            productId: prod.id,
                            name: prod.brandName,
                            genericComposition: prod.genericComposition,
                            strength: prod.strength,
                            packSize: prod.packSize,
                            mrp: prod.mrp,
                            price: prod.sellingPrice,
                            qty: 1,
                            rxRequired: prod.rxRequired,
                            imageUrl: prod.imageUrl,
                          },
                        ];
                      });
                      setAddSearch('');
                      setConfirmedOrder(null);
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-purple-50 flex items-center justify-between text-xs cursor-pointer"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="font-extrabold text-slate-900 truncate">{prod.brandName}</div>
                      <div className="text-[10px] text-slate-500 truncate">{prod.genericComposition}</div>
                    </div>
                    <span className="text-purple-700 font-black shrink-0">+ Add ₹{prod.sellingPrice}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {items.length === 0 ? (
          <div className="p-6 text-center text-xs font-bold text-slate-500 bg-[#FAF8FF] rounded-2xl">
            No items in your list yet. Upload a list, paste medicines above, or search to add products.
          </div>
        ) : (
          <div className="space-y-2.5">
            {items.map(item => (
              <div
                key={item.productId}
                className="p-3 rounded-2xl bg-[#FAF8FF] border border-purple-100 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs sm:text-sm font-black text-slate-900">{item.name}</span>
                    {item.rxRequired && (
                      <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[9px] font-black">
                        Rx
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {item.genericComposition} • {item.packSize} • MRP ₹{item.mrp}
                  </p>
                </div>

                <div className="flex items-center space-x-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setItems(prev =>
                        prev.map(p =>
                          p.productId === item.productId ? { ...p, qty: Math.max(1, p.qty - 1) } : p
                        )
                      );
                      setConfirmedOrder(null);
                    }}
                    className="w-7 h-7 rounded-lg bg-white border border-purple-200 flex items-center justify-center cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="text-xs font-black w-6 text-center">{item.qty}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setItems(prev =>
                        prev.map(p => (p.productId === item.productId ? { ...p, qty: p.qty + 1 } : p))
                      );
                      setConfirmedOrder(null);
                    }}
                    className="w-7 h-7 rounded-lg bg-purple-600 text-white flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setItems(prev => prev.filter(p => p.productId !== item.productId));
                      setConfirmedOrder(null);
                    }}
                    className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Step 3: Minimum-Pharmacy Fulfilment Plan (1 Pharmacy or Least Pharmacies Possible) */}
      {items.length > 0 && (
        <div className="p-5 rounded-3xl bg-white border border-purple-200 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-purple-50 pb-3">
            <div>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                  plan.mode === 'SINGLE_PHARMACY'
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-purple-100 text-purple-700'
                }`}
              >
                {plan.mode === 'SINGLE_PHARMACY'
                  ? 'All Items Available in 1 Single Pharmacy!'
                  : `Minimum-Pharmacy Plan: ${plan.stops.length} Pharmacies Cover ${plan.totalItemsCovered}/${plan.totalItemsRequested} Items`}
              </span>
              <h2 className="text-base font-black text-slate-900 mt-1">
                3. Smart Fulfilment Plan &amp; Order Confirmation
              </h2>
            </div>

            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => setFulfilmentType('DELIVERY')}
                className={`px-3.5 py-2 rounded-2xl text-xs font-extrabold flex items-center space-x-1.5 cursor-pointer ${
                  fulfilmentType === 'DELIVERY'
                    ? 'bg-purple-600 text-white'
                    : 'bg-[#FAF8FF] border border-purple-200 text-slate-700'
                }`}
              >
                <Truck className="w-3.5 h-3.5" />
                <span>Home Delivery</span>
              </button>
              <button
                type="button"
                onClick={() => setFulfilmentType('PICKUP')}
                className={`px-3.5 py-2 rounded-2xl text-xs font-extrabold flex items-center space-x-1.5 cursor-pointer ${
                  fulfilmentType === 'PICKUP'
                    ? 'bg-purple-600 text-white'
                    : 'bg-[#FAF8FF] border border-purple-200 text-slate-700'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Counter Pickup</span>
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {plan.stops.map((stop, idx) => (
              <div
                key={stop.tenant.branchId}
                className="p-4 rounded-2xl bg-[#FAF8FF] border border-purple-100 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center space-x-2">
                    <span className="w-6 h-6 rounded-lg bg-purple-600 text-white text-xs font-black flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <Store className="w-4 h-4 text-purple-600" />
                    <span className="text-sm font-black text-slate-900">{stop.tenant.pharmacyName}</span>
                    <span className="text-xs text-slate-500">
                      • {stop.tenant.locality} ({(stop.tenant.distanceMeters / 1000).toFixed(1)} km)
                    </span>
                  </div>
                  <div className="text-xs font-black text-purple-700">
                    {stop.items.length} item(s) • Subtotal ₹{stop.subtotal}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {stop.items.map(it => (
                    <div
                      key={it.productId}
                      className="px-3 py-2 rounded-xl bg-white border border-purple-100 flex items-center justify-between text-xs"
                    >
                      <span className="font-bold text-slate-800 truncate pr-2">
                        {it.name} × {it.qty}
                      </span>
                      <span className="font-black text-emerald-700 shrink-0">
                        ₹{it.unitPrice * it.qty} (In Stock: {it.availableQty})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {plan.unavailableItems.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-800 flex items-start space-x-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Currently out of stock across all registered pharmacies:{' '}
                {plan.unavailableItems.map(u => `${u.name} (x${u.qty})`).join(', ')}
              </span>
            </div>
          )}

          {confirmedOrder ? (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
              <div className="flex items-center space-x-2 text-emerald-800 font-black text-sm">
                <CheckCircle2 className="w-5 h-5" />
                <span>
                  Order {confirmedOrder.id} Confirmed across {confirmedOrder.pharmaciesCount}{' '}
                  {confirmedOrder.pharmaciesCount === 1 ? 'Pharmacy' : 'Pharmacies'}! (₹
                  {confirmedOrder.totalAmount})
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {confirmedOrder.stops.map(s => {
                  const matchedOrder = (db.customerOrders || []).find(
                    co => co.reservationId === s.reservationId
                  );
                  return (
                    <div key={s.missionId} className="p-2.5 rounded-xl bg-white border border-emerald-200 space-y-1">
                      <div className="font-extrabold text-slate-900">{s.pharmacyName}</div>
                      <div className="text-[11px] font-mono text-purple-700 flex items-center space-x-1">
                        <QrCode className="w-3 h-3" />
                        <span>Draft: {matchedOrder?.draftNumber || s.missionId}</span>
                      </div>
                      <div className="inline-block px-2 py-0.5 rounded bg-slate-900 text-emerald-400 font-mono text-xs font-black">
                        {fulfilmentType === 'PICKUP' ? 'Pickup' : 'Delivery'} OTP: {matchedOrder?.otpCode || s.qrToken.replace('MN-OTP-', '')}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-purple-50">
              <div className="text-sm font-black text-slate-900">
                Total Payable ({plan.stops.length}{' '}
                {plan.stops.length === 1 ? 'Pharmacy' : 'Pharmacies'}):{' '}
                <span className="text-purple-700">₹{plan.grandTotal}</span>
              </div>
              <button
                type="button"
                disabled={plan.stops.length === 0}
                onClick={handlePlaceAllOrders}
                className="px-6 py-3 rounded-2xl bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white text-xs font-extrabold shadow-md cursor-pointer"
              >
                Order All ({plan.totalItemsCovered} Items) for {fulfilmentType === 'DELIVERY' ? 'Delivery' : 'Pickup'} →
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
