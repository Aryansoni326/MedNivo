import React, { useState, useMemo, useRef } from 'react';
import {
  Pill,
  Plus,
  Edit3,
  Trash2,
  Search,
  Upload,
  Download,
  RefreshCw,
  Barcode,
  AlertTriangle,
  Layers,
  Package,
  Calendar,
  CheckCircle2,
  Sparkles,
  ArrowUpDown,
} from 'lucide-react';
import { DrugSchedule, DosageForm } from '@mednivo/types';
import {
  ALL_PHARMA_CATEGORIES,
  DOSAGE_FORMS,
  PharmaBatchItem,
  PharmaCategoryItem,
  PharmaMedicineItem,
} from '../pharmaOsTypes';

interface CatalogInventoryModulesProps {
  activeView: 'medicines' | 'categories' | 'inventory' | 'batches';
  globalSearchQuery: string;
  medicines: PharmaMedicineItem[];
  categories: PharmaCategoryItem[];
  batches: PharmaBatchItem[];
  onAddMedicine: (med: PharmaMedicineItem, initialQty?: number) => void;
  onUpdateMedicine: (med: PharmaMedicineItem) => void;
  onArchiveMedicine: (id: string) => void;
  onSyncCentralCatalogue: () => void;
  onSaveCategory: (cat: PharmaCategoryItem, isNew: boolean) => void;
  onAdjustBatchStock: (batchId: string, delta: number, reason: string) => void;
  onCreateBatch: (batch: PharmaBatchItem) => void;
  onAutoCreateMissingBatches: () => void;
  onShowToast: (msg: string) => void;
}

export const CatalogInventoryModules: React.FC<CatalogInventoryModulesProps> = ({
  activeView,
  globalSearchQuery,
  medicines,
  categories,
  batches,
  onAddMedicine,
  onUpdateMedicine,
  onArchiveMedicine,
  onSyncCentralCatalogue,
  onSaveCategory,
  onAdjustBatchStock,
  onCreateBatch,
  onAutoCreateMissingBatches,
  onShowToast,
}) => {
  // Medicine Form State
  const [showMedForm, setShowMedForm] = useState(false);
  const [editingMedId, setEditingMedId] = useState<string | null>(null);
  const [medSearch, setMedSearch] = useState('');
  const [medCategoryFilter, setMedCategoryFilter] = useState('ALL');
  const [scheduleFilter, setScheduleFilter] = useState('ALL');
  const [barcodeQuickInput, setBarcodeQuickInput] = useState('');
  const csvImportRef = useRef<HTMLInputElement | null>(null);

  const [medForm, setMedForm] = useState({
    brandName: '',
    genericComposition: '',
    strength: '',
    dosageForm: 'TABLET' as DosageForm,
    manufacturer: '',
    categoryName: 'Tablet',
    therapeuticCategory: 'General Care',
    hsnCode: '30049099',
    mrp: 100,
    sellingPrice: 90,
    barcode: '',
    imageUrl: '',
    schedule: 'OTC' as DrugSchedule,
    storageConditions: 'Store below 25°C in a dry place',
    packSize: 'Strip of 10 Tablets',
    minStockLevel: 10,
    maxStockLevel: 100,
    initialQty: 25,
  });

  // Category Form State
  const [catNameInput, setCatNameInput] = useState('');
  const [catDescInput, setCatDescInput] = useState('');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [selectedCatFilter, setSelectedCatFilter] = useState<string>('ALL');

  // Batch Form State
  const [batchFilter, setBatchFilter] = useState<'ALL' | 'NEAR_EXPIRY' | 'EXPIRED' | 'FEFO'>('ALL');
  const [batchForm, setBatchForm] = useState({
    medicineId: medicines[0]?.id || '',
    batchNumber: `MN-${Math.floor(3000 + Math.random() * 6000)}`,
    mfgDate: '2026-01-15',
    expiryDate: '2028-01-15',
    quantity: 25,
    purchasePrice: 80,
    mrp: 110,
    supplierName: 'MedPlus Distributors Pvt Ltd',
    rack: 'A-10',
  });

  const effectiveSearch = (medSearch || globalSearchQuery).trim().toLowerCase();

  // Duplicate Detection while typing new medicine
  const duplicateMatch = useMemo(() => {
    const b = medForm.brandName.trim().toLowerCase();
    const g = medForm.genericComposition.trim().toLowerCase();
    if (!b && !g) return null;
    return medicines.find(
      m =>
        m.id !== editingMedId &&
        !m.isArchived &&
        ((b && m.brandName.toLowerCase() === b) ||
          (b && g && m.brandName.toLowerCase().includes(b) && m.genericComposition.toLowerCase().includes(g)))
    );
  }, [medForm.brandName, medForm.genericComposition, medicines, editingMedId]);

  const filteredMedicines = useMemo(() => {
    return medicines.filter(m => {
      if (m.isArchived) return false;
      if (medCategoryFilter !== 'ALL' && m.categoryName !== medCategoryFilter) return false;
      if (scheduleFilter !== 'ALL' && m.schedule !== scheduleFilter) return false;
      if (!effectiveSearch) return true;
      return (
        m.brandName.toLowerCase().includes(effectiveSearch) ||
        m.genericComposition.toLowerCase().includes(effectiveSearch) ||
        m.manufacturer.toLowerCase().includes(effectiveSearch) ||
        m.barcode.toLowerCase().includes(effectiveSearch) ||
        m.hsnCode.toLowerCase().includes(effectiveSearch)
      );
    });
  }, [medicines, medCategoryFilter, scheduleFilter, effectiveSearch]);

  const handleOpenEditMed = (m: PharmaMedicineItem) => {
    setEditingMedId(m.id);
    setMedForm({
      brandName: m.brandName,
      genericComposition: m.genericComposition,
      strength: m.strength,
      dosageForm: m.dosageForm,
      manufacturer: m.manufacturer,
      categoryName: m.categoryName,
      therapeuticCategory: m.therapeuticCategory,
      hsnCode: m.hsnCode,
      mrp: m.mrp,
      sellingPrice: m.sellingPrice,
      barcode: m.barcode,
      imageUrl: m.imageUrl || '',
      schedule: m.schedule,
      storageConditions: m.storageConditions,
      packSize: m.packSize,
      minStockLevel: m.minStockLevel,
      maxStockLevel: m.maxStockLevel,
    });
    setShowMedForm(true);
  };

  const handleSaveMedicine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!medForm.brandName.trim()) return;
    const item: PharmaMedicineItem = {
      id: editingMedId || `med_custom_${Date.now()}`,
      brandName: medForm.brandName.trim(),
      genericComposition: medForm.genericComposition.trim() || 'Generic Salt',
      strength: medForm.strength.trim() || 'Standard',
      dosageForm: medForm.dosageForm,
      packSize: medForm.packSize,
      unitsPerPack: 10,
      mrp: Number(medForm.mrp) || 100,
      discountedPrice: Number(medForm.sellingPrice) || Number(medForm.mrp),
      sellingPrice: Number(medForm.sellingPrice) || Number(medForm.mrp),
      manufacturer: medForm.manufacturer.trim() || 'MedNivo Partner Brand',
      barcode: medForm.barcode.trim() || `890${Math.floor(1000000000 + Math.random() * 8999999999)}`,
      rxRequired: medForm.schedule !== 'OTC',
      schedule: medForm.schedule,
      isDpcoCapped: false,
      storageConditions: medForm.storageConditions,
      therapeuticCategory: medForm.therapeuticCategory,
      description: `${medForm.brandName} (${medForm.genericComposition})`,
      categoryName: medForm.categoryName,
      hsnCode: medForm.hsnCode,
      imageUrl: medForm.imageUrl || undefined,
      minStockLevel: Number(medForm.minStockLevel) || 10,
      maxStockLevel: Number(medForm.maxStockLevel) || 100,
      isArchived: false,
    };

    if (editingMedId) {
      onUpdateMedicine(item);
    } else {
      onAddMedicine(item, Number(medForm.initialQty) || 25);
    }
    setShowMedForm(false);
    setEditingMedId(null);
  };

  const handleExportCsv = (filename: string, rows: string[][]) => {
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    onShowToast(`Exported ${filename}`);
  };

  const handleCsvBulkImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const lines = text.split(/\r?\n/).filter(Boolean).slice(1, 25);
      let added = 0;
      lines.forEach((line, idx) => {
        const cols = line.split(',').map(c => c.replace(/^"|"$/g, '').trim());
        if (!cols[0]) return;
        onAddMedicine({
          id: `med_imp_${Date.now()}_${idx}`,
          brandName: cols[0],
          genericComposition: cols[1] || 'Paracetamol',
          strength: cols[2] || '500mg',
          dosageForm: 'TABLET',
          packSize: 'Strip of 10',
          unitsPerPack: 10,
          mrp: Number(cols[3]) || 85,
          sellingPrice: Number(cols[4]) || 78,
          discountedPrice: Number(cols[4]) || 78,
          manufacturer: cols[5] || 'Imported Pharma',
          barcode: cols[6] || `89099${Date.now().toString().slice(-8)}`,
          rxRequired: false,
          schedule: 'OTC',
          isDpcoCapped: false,
          storageConditions: 'Cool dry place',
          therapeuticCategory: 'Imported Bulk',
          description: cols[0],
          categoryName: cols[7] || 'Tablet',
          hsnCode: '30049099',
          minStockLevel: 10,
          maxStockLevel: 100,
          isArchived: false,
        });
        added += 1;
      });
      onShowToast(`Imported ${added} medicine(s) into shared catalogue`);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // ---------------- VIEW 1: MEDICINE MANAGEMENT ----------------
  if (activeView === 'medicines') {
    return (
      <div className="space-y-5">
        <div className="p-5 rounded-3xl bg-white border border-purple-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-2xs">
          <div>
            <h1 className="text-lg font-black text-slate-900 flex items-center space-x-2">
              <Pill className="w-5 h-5 text-purple-600" />
              <span>Medicine Catalogue Management</span>
            </h1>
            <p className="text-xs text-slate-500">
              Add/edit/archive SKUs, detect duplicates, scan barcodes, bulk import/export Excel CSV &amp; sync with Central MedNivo Catalogue
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onSyncCentralCatalogue}
              className="px-3.5 py-2 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-extrabold flex items-center space-x-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Central Catalogue Sync</span>
            </button>
            <input
              ref={csvImportRef}
              type="file"
              accept=".csv,.txt"
              onChange={handleCsvBulkImport}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => csvImportRef.current?.click()}
              className="px-3.5 py-2 rounded-2xl bg-[#FAF8FF] border border-purple-200 text-purple-700 text-xs font-extrabold flex items-center space-x-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Bulk Import CSV/Excel</span>
            </button>
            <button
              type="button"
              onClick={() =>
                handleExportCsv(
                  'mednivo_medicines.csv',
                  [
                    ['Brand Name', 'Generic', 'Strength', 'MRP', 'Selling Price', 'Manufacturer', 'Barcode', 'Category', 'HSN', 'Schedule'],
                    ...filteredMedicines.map(m => [
                      m.brandName,
                      m.genericComposition,
                      m.strength,
                      String(m.mrp),
                      String(m.sellingPrice),
                      m.manufacturer,
                      m.barcode,
                      m.categoryName,
                      m.hsnCode,
                      m.schedule,
                    ]),
                  ]
                )
              }
              className="px-3.5 py-2 rounded-2xl bg-[#FAF8FF] border border-purple-200 text-purple-700 text-xs font-extrabold flex items-center space-x-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Excel/CSV</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingMedId(null);
                setShowMedForm(prev => !prev);
              }}
              className="px-4 py-2 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold flex items-center space-x-1.5 shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Medicine</span>
            </button>
          </div>
        </div>

        {/* Barcode Quick Entry + Filters */}
        <div className="p-4 rounded-3xl bg-white border border-purple-100 grid grid-cols-1 md:grid-cols-4 gap-3 shadow-2xs">
          <div className="relative">
            <Search className="w-4 h-4 text-purple-500 absolute left-3 top-3" />
            <input
              type="text"
              value={medSearch}
              onChange={e => setMedSearch(e.target.value)}
              placeholder="Search brand, salt, HSN, mfr..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-semibold"
            />
          </div>
          <div className="flex items-center space-x-2">
            <div className="relative flex-1">
              <Barcode className="w-4 h-4 text-purple-500 absolute left-3 top-3" />
              <input
                type="text"
                value={barcodeQuickInput}
                onChange={e => setBarcodeQuickInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && barcodeQuickInput.trim()) {
                    e.preventDefault();
                    setMedForm(p => ({ ...p, barcode: barcodeQuickInput.trim() }));
                    setEditingMedId(null);
                    setShowMedForm(true);
                    onShowToast(`Barcode ${barcodeQuickInput.trim()} prefilled for entry`);
                  }
                }}
                placeholder="Scan Barcode + Enter..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-mono text-xs font-semibold"
              />
            </div>
          </div>
          <select
            value={medCategoryFilter}
            onChange={e => setMedCategoryFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold"
          >
            <option value="ALL">All Categories</option>
            {ALL_PHARMA_CATEGORIES.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            value={scheduleFilter}
            onChange={e => setScheduleFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold"
          >
            <option value="ALL">All Schedules (OTC / H / H1 / X)</option>
            <option value="OTC">OTC</option>
            <option value="SCHEDULE_H">Schedule H</option>
            <option value="SCHEDULE_H1">Schedule H1</option>
            <option value="SCHEDULE_X">Schedule X</option>
          </select>
        </div>

        {/* Add / Edit Medicine Form */}
        {showMedForm && (
          <form
            onSubmit={handleSaveMedicine}
            className="p-5 rounded-3xl bg-white border border-purple-300 shadow-md space-y-4"
          >
            <div className="flex items-center justify-between border-b border-purple-50 pb-2.5">
              <h2 className="text-sm font-black text-slate-900">
                {editingMedId ? 'Edit Medicine SKU' : 'Add New Medicine to Shared MedNivo Catalogue'}
              </h2>
              {duplicateMatch && (
                <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-[11px] font-extrabold flex items-center space-x-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Possible Duplicate Detected: {duplicateMatch.brandName}</span>
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <input required placeholder="Brand / Medicine Name *" value={medForm.brandName} onChange={e => setMedForm(p => ({ ...p, brandName: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
              <input required placeholder="Generic / Salt Composition *" value={medForm.genericComposition} onChange={e => setMedForm(p => ({ ...p, genericComposition: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
              <input placeholder="Strength (e.g. 500mg)" value={medForm.strength} onChange={e => setMedForm(p => ({ ...p, strength: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
              <select value={medForm.dosageForm} onChange={e => setMedForm(p => ({ ...p, dosageForm: e.target.value as DosageForm }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold">
                {DOSAGE_FORMS.map(df => <option key={df} value={df}>{df}</option>)}
              </select>
              <input placeholder="Manufacturer" value={medForm.manufacturer} onChange={e => setMedForm(p => ({ ...p, manufacturer: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
              <select value={medForm.categoryName} onChange={e => setMedForm(p => ({ ...p, categoryName: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold">
                {ALL_PHARMA_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <input placeholder="Therapeutic Category" value={medForm.therapeuticCategory} onChange={e => setMedForm(p => ({ ...p, therapeuticCategory: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
              <input placeholder="HSN Code (e.g. 30049099)" value={medForm.hsnCode} onChange={e => setMedForm(p => ({ ...p, hsnCode: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-mono text-xs font-bold" />
              <input type="number" placeholder="MRP (₹)" value={medForm.mrp} onChange={e => setMedForm(p => ({ ...p, mrp: Number(e.target.value) }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
              <input type="number" placeholder="Selling Price (₹)" value={medForm.sellingPrice} onChange={e => setMedForm(p => ({ ...p, sellingPrice: Number(e.target.value) }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
              <input placeholder="Barcode (EAN-13)" value={medForm.barcode} onChange={e => setMedForm(p => ({ ...p, barcode: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-mono text-xs font-bold" />
              <select value={medForm.schedule} onChange={e => setMedForm(p => ({ ...p, schedule: e.target.value as DrugSchedule }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold">
                <option value="OTC">OTC (No Rx)</option>
                <option value="SCHEDULE_H">Schedule H (Rx Required)</option>
                <option value="SCHEDULE_H1">Schedule H1 (Strict Rx)</option>
                <option value="SCHEDULE_X">Schedule X (Restricted)</option>
              </select>
              <input placeholder="Pack Size (e.g. Strip of 10)" value={medForm.packSize} onChange={e => setMedForm(p => ({ ...p, packSize: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
              {!editingMedId && (
                <input type="number" min={1} placeholder="Opening Stock Qty *" value={medForm.initialQty} onChange={e => setMedForm(p => ({ ...p, initialQty: Number(e.target.value) || 1 }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
              )}
              <input placeholder="Storage Instruction" value={medForm.storageConditions} onChange={e => setMedForm(p => ({ ...p, storageConditions: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
              <input placeholder="Product Image URL (Optional)" value={medForm.imageUrl} onChange={e => setMedForm(p => ({ ...p, imageUrl: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
            </div>

            <div className="flex justify-end space-x-2">
              <button type="button" onClick={() => setShowMedForm(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-purple-600 text-white text-xs font-extrabold cursor-pointer">
                {editingMedId ? 'Save Changes' : 'Save & Sync to Shared DB'}
              </button>
            </div>
          </form>
        )}

        {/* Medicine Catalogue Table */}
        <div className="bg-white border border-purple-100 rounded-3xl p-5 shadow-2xs overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-[10px] uppercase tracking-wider text-slate-400 border-b border-purple-50">
                <th className="py-2 pr-3">Brand &amp; Salt Composition</th>
                <th className="py-2 px-3">Category / Form</th>
                <th className="py-2 px-3">HSN &amp; Barcode</th>
                <th className="py-2 px-3">MRP / Sell</th>
                <th className="py-2 px-3">Rx Class</th>
                <th className="py-2 px-3">Storage</th>
                <th className="py-2 pl-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-50">
              {filteredMedicines.map(m => (
                <tr key={m.id} className="hover:bg-purple-50/40">
                  <td className="py-3 pr-3">
                    <div className="font-extrabold text-slate-900">{m.brandName}</div>
                    <div className="text-[11px] text-purple-700 font-semibold">{m.genericComposition} ({m.strength})</div>
                    <div className="text-[10px] text-slate-400">{m.manufacturer} • {m.packSize}</div>
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-bold text-slate-800">{m.categoryName}</div>
                    <div className="text-[10px] text-slate-500">{m.therapeuticCategory}</div>
                  </td>
                  <td className="py-3 px-3 font-mono text-[11px]">
                    <div>HSN: {m.hsnCode}</div>
                    <div className="text-slate-500">{m.barcode}</div>
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-black text-slate-900">₹{m.sellingPrice}</div>
                    <div className="text-[10px] text-slate-400 line-through">MRP ₹{m.mrp}</div>
                  </td>
                  <td className="py-3 px-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${m.schedule === 'OTC' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                      {m.schedule.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-[11px] text-slate-500 max-w-[160px] truncate">{m.storageConditions}</td>
                  <td className="py-3 pl-3 text-right space-x-1 whitespace-nowrap">
                    <button type="button" onClick={() => handleOpenEditMed(m)} className="p-1.5 rounded-lg bg-purple-50 text-purple-700 hover:bg-purple-100 cursor-pointer" title="Edit">
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" onClick={() => onArchiveMedicine(m.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer" title="Archive / Delete">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ---------------- VIEW 2: CATEGORY MANAGEMENT ----------------
  if (activeView === 'categories') {
    const catMeds =
      selectedCatFilter === 'ALL'
        ? medicines.filter(m => !m.isArchived)
        : medicines.filter(m => !m.isArchived && m.categoryName === selectedCatFilter);

    return (
      <div className="space-y-5">
        <div className="p-5 rounded-3xl bg-white border border-purple-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
          <div>
            <h1 className="text-lg font-black text-slate-900 flex items-center space-x-2">
              <Layers className="w-5 h-5 text-purple-600" />
              <span>Medicine Category Management (20 Canonical Types)</span>
            </h1>
            <p className="text-xs text-slate-500">
              Create, edit, and filter across Tablets, Injections, Drops, Surgical, Medical Devices, Nutrition &amp; Wellness
            </p>
          </div>
          <form
            onSubmit={e => {
              e.preventDefault();
              if (!catNameInput.trim()) return;
              onSaveCategory(
                {
                  id: editingCatId || `cat_${Date.now()}`,
                  name: catNameInput.trim(),
                  description: catDescInput.trim() || `Pharmacy category: ${catNameInput.trim()}`,
                  productCount: 0,
                  isActive: true,
                },
                !editingCatId
              );
              setCatNameInput('');
              setCatDescInput('');
              setEditingCatId(null);
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <input
              placeholder="Category name..."
              value={catNameInput}
              onChange={e => setCatNameInput(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold"
            />
            <input
              placeholder="Description..."
              value={catDescInput}
              onChange={e => setCatDescInput(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold"
            />
            <button type="submit" className="px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-extrabold cursor-pointer">
              {editingCatId ? 'Update Category' : '+ Create Category'}
            </button>
          </form>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
          {categories.map(cat => {
            const count = medicines.filter(m => !m.isArchived && m.categoryName === cat.name).length;
            const active = selectedCatFilter === cat.name;
            return (
              <div
                key={cat.id}
                onClick={() => setSelectedCatFilter(active ? 'ALL' : cat.name)}
                className={`p-3.5 rounded-2xl border cursor-pointer transition space-y-1.5 ${
                  active ? 'bg-purple-600 text-white border-purple-600' : 'bg-white border-purple-100 hover:border-purple-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black truncate">{cat.name}</span>
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      setEditingCatId(cat.id);
                      setCatNameInput(cat.name);
                      setCatDescInput(cat.description);
                    }}
                    className={`p-1 rounded-lg ${active ? 'hover:bg-white/20' : 'hover:bg-purple-50 text-purple-600'}`}
                  >
                    <Edit3 className="w-3 h-3" />
                  </button>
                </div>
                <div className={`text-[11px] font-bold ${active ? 'text-purple-100' : 'text-purple-600'}`}>
                  {count} products
                </div>
              </div>
            );
          })}
        </div>

        <div className="bg-white border border-purple-100 rounded-3xl p-5 space-y-3 shadow-2xs">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black text-slate-900">
              Category Filtered Products: {selectedCatFilter === 'ALL' ? 'All Categories' : selectedCatFilter} ({catMeds.length})
            </h2>
            {selectedCatFilter !== 'ALL' && (
              <button type="button" onClick={() => setSelectedCatFilter('ALL')} className="text-xs font-extrabold text-purple-600 hover:underline cursor-pointer">
                Reset Filter
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {catMeds.slice(0, 12).map(m => (
              <div key={m.id} className="p-3 rounded-2xl bg-[#FAF8FF] border border-purple-100 flex items-center justify-between">
                <div className="min-w-0 pr-2">
                  <div className="text-xs font-extrabold text-slate-900 truncate">{m.brandName}</div>
                  <div className="text-[10px] text-slate-500 truncate">{m.genericComposition}</div>
                </div>
                <span className="text-xs font-black text-purple-700 shrink-0">₹{m.sellingPrice}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ---------------- VIEW 3: INVENTORY & STOCK MANAGEMENT ----------------
  if (activeView === 'inventory') {
    const filteredBatches = batches.filter(b => {
      if (!effectiveSearch) return true;
      return (
        b.medicineName.toLowerCase().includes(effectiveSearch) ||
        b.batchNumber.toLowerCase().includes(effectiveSearch) ||
        b.rack.toLowerCase().includes(effectiveSearch)
      );
    });

    return (
      <div className="space-y-5">
        <div className="p-5 rounded-3xl bg-white border border-purple-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-2xs">
          <div>
            <h1 className="text-lg font-black text-slate-900 flex items-center space-x-2">
              <Package className="w-5 h-5 text-purple-600" />
              <span>Inventory &amp; Real-Time Stock Control</span>
            </h1>
            <p className="text-xs text-slate-500">
              Opening stock, available vs reserved vs expired qty, min-max thresholds, auto-batch creation &amp; shared MedNivo sync
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onAutoCreateMissingBatches}
              className="px-3.5 py-2 rounded-2xl bg-purple-600 text-white text-xs font-extrabold flex items-center space-x-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Auto-Create Batches for All Products</span>
            </button>
            <button
              type="button"
              onClick={() =>
                handleExportCsv(
                  'mednivo_inventory.csv',
                  [
                    ['Medicine', 'Batch', 'Available', 'Reserved', 'Purchase Rate', 'MRP', 'Expiry', 'Rack'],
                    ...batches.map(b => [
                      b.medicineName,
                      b.batchNumber,
                      String(b.quantity),
                      String(b.reservedQty),
                      String(b.purchasePrice),
                      String(b.mrp),
                      b.expiryDate,
                      b.rack,
                    ]),
                  ]
                )
              }
              className="px-3.5 py-2 rounded-2xl bg-[#FAF8FF] border border-purple-200 text-purple-700 text-xs font-extrabold flex items-center space-x-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Stock</span>
            </button>
          </div>
        </div>

        <div className="bg-white border border-purple-100 rounded-3xl p-5 shadow-2xs overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-[10px] uppercase tracking-wider text-slate-400 border-b border-purple-50">
                <th className="py-2 pr-3">Medicine &amp; Batch</th>
                <th className="py-2 px-3">Available</th>
                <th className="py-2 px-3">Reserved</th>
                <th className="py-2 px-3">Min / Max Level</th>
                <th className="py-2 px-3">Rack &amp; Expiry</th>
                <th className="py-2 px-3">Alert Status</th>
                <th className="py-2 pl-3 text-right">Stock Adjustment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-50">
              {filteredBatches.map(b => {
                const med = medicines.find(m => m.id === b.medicineId);
                const minLvl = med?.minStockLevel ?? 10;
                const maxLvl = med?.maxStockLevel ?? 100;
                const isExpired = new Date(b.expiryDate) < new Date('2026-11-29');
                return (
                  <tr key={b.id} className="hover:bg-purple-50/40">
                    <td className="py-3 pr-3">
                      <div className="font-extrabold text-slate-900">{b.medicineName}</div>
                      <div className="text-[10px] font-mono text-purple-700">Batch: {b.batchNumber}</div>
                    </td>
                    <td className="py-3 px-3 font-black text-slate-900">{b.quantity}</td>
                    <td className="py-3 px-3 font-bold text-purple-600">{b.reservedQty}</td>
                    <td className="py-3 px-3 text-[11px] text-slate-500">Min {minLvl} / Max {maxLvl}</td>
                    <td className="py-3 px-3 text-[11px]">
                      <div>Rack {b.rack}</div>
                      <div className="text-slate-500">Exp {b.expiryDate}</div>
                    </td>
                    <td className="py-3 px-3">
                      {isExpired ? (
                        <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-extrabold">Expired Stock</span>
                      ) : b.quantity === 0 ? (
                        <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-extrabold">Out of Stock</span>
                      ) : b.quantity <= minLvl ? (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-extrabold">Low Stock</span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-extrabold">Synced Live</span>
                      )}
                    </td>
                    <td className="py-3 pl-3 text-right space-x-1 whitespace-nowrap">
                      <button type="button" onClick={() => onAdjustBatchStock(b.id, -5, 'Manual reduction')} className="px-2 py-1 rounded-lg bg-rose-50 text-rose-700 font-bold text-[11px] cursor-pointer">-5</button>
                      <button type="button" onClick={() => onAdjustBatchStock(b.id, 10, 'Opening/Restock')} className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold text-[11px] cursor-pointer">+10</button>
                      <button type="button" onClick={() => onAdjustBatchStock(b.id, 50, 'New stock inward')} className="px-2 py-1 rounded-lg bg-purple-600 text-white font-bold text-[11px] cursor-pointer">+50</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ---------------- VIEW 4: BATCH & EXPIRY MANAGEMENT (FEFO) ----------------
  const now = new Date('2026-11-29');
  const sortedBatches = [...batches]
    .sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime())
    .filter(b => {
      const days = Math.ceil((new Date(b.expiryDate).getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      if (batchFilter === 'EXPIRED') return days < 0;
      if (batchFilter === 'NEAR_EXPIRY') return days >= 0 && days <= 90;
      if (batchFilter === 'FEFO') return days >= 0 && b.quantity > 0;
      return true;
    });

  return (
    <div className="space-y-5">
      <div className="p-5 rounded-3xl bg-white border border-purple-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-2xs">
        <div>
          <h1 className="text-lg font-black text-slate-900 flex items-center space-x-2">
            <Calendar className="w-5 h-5 text-purple-600" />
            <span>Batch &amp; Expiry Intelligence (FEFO Order)</span>
          </h1>
          <p className="text-xs text-slate-500">
            Batch entry, Mfg/Exp tracking, FEFO billing suggestion, near-expiry alerts &amp; batch-wise sales/return history
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(['ALL', 'FEFO', 'NEAR_EXPIRY', 'EXPIRED'] as const).map(f => (
            <button
              key={f}
              type="button"
              onClick={() => setBatchFilter(f)}
              className={`px-3.5 py-2 rounded-2xl text-xs font-extrabold cursor-pointer ${
                batchFilter === f ? 'bg-purple-600 text-white' : 'bg-[#FAF8FF] border border-purple-200 text-purple-700'
              }`}
            >
              {f === 'FEFO' ? 'FEFO Priority Queue' : f.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Add Batch Form */}
      <form
        onSubmit={e => {
          e.preventDefault();
          const med = medicines.find(m => m.id === batchForm.medicineId) || medicines[0];
          if (!med) return;
          onCreateBatch({
            id: `batch_${Date.now()}`,
            medicineId: med.id,
            medicineName: med.brandName,
            batchNumber: batchForm.batchNumber,
            mfgDate: batchForm.mfgDate,
            expiryDate: batchForm.expiryDate,
            quantity: Number(batchForm.quantity) || 10,
            reservedQty: 0,
            purchasePrice: Number(batchForm.purchasePrice) || med.mrp * 0.72,
            mrp: Number(batchForm.mrp) || med.mrp,
            sellingPrice: med.sellingPrice,
            supplierName: batchForm.supplierName,
            rack: batchForm.rack,
            salesCount: 0,
            returnCount: 0,
          });
        }}
        className="p-4 rounded-3xl bg-white border border-purple-100 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 shadow-2xs"
      >
        <select value={batchForm.medicineId} onChange={e => setBatchForm(p => ({ ...p, medicineId: e.target.value }))} className="col-span-2 px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold">
          {medicines.map(m => <option key={m.id} value={m.id}>{m.brandName}</option>)}
        </select>
        <input placeholder="Batch No" value={batchForm.batchNumber} onChange={e => setBatchForm(p => ({ ...p, batchNumber: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-mono text-xs font-bold" />
        <input type="date" value={batchForm.mfgDate} onChange={e => setBatchForm(p => ({ ...p, mfgDate: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
        <input type="date" value={batchForm.expiryDate} onChange={e => setBatchForm(p => ({ ...p, expiryDate: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
        <input type="number" placeholder="Qty" value={batchForm.quantity} onChange={e => setBatchForm(p => ({ ...p, quantity: Number(e.target.value) }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
        <input placeholder="Rack" value={batchForm.rack} onChange={e => setBatchForm(p => ({ ...p, rack: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
        <button type="submit" className="px-3 py-2 rounded-xl bg-purple-600 text-white text-xs font-extrabold cursor-pointer">
          + Add Batch
        </button>
      </form>

      <div className="bg-white border border-purple-100 rounded-3xl p-5 shadow-2xs overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="text-[10px] uppercase tracking-wider text-slate-400 border-b border-purple-50">
              <th className="py-2 pr-3">Batch &amp; Medicine</th>
              <th className="py-2 px-3">Mfg / Expiry</th>
              <th className="py-2 px-3">FEFO Status</th>
              <th className="py-2 px-3">Qty</th>
              <th className="py-2 px-3">Purchase / MRP</th>
              <th className="py-2 px-3">Supplier</th>
              <th className="py-2 pl-3 text-right">Sales / Returns</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-purple-50">
            {sortedBatches.map((b, idx) => {
              const days = Math.ceil((new Date(b.expiryDate).getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
              return (
                <tr key={b.id} className="hover:bg-purple-50/40">
                  <td className="py-3 pr-3">
                    <div className="font-mono font-extrabold text-purple-700">{b.batchNumber}</div>
                    <div className="font-bold text-slate-900">{b.medicineName}</div>
                  </td>
                  <td className="py-3 px-3 text-[11px]">
                    <div>Mfg: {b.mfgDate}</div>
                    <div className="font-bold">Exp: {b.expiryDate}</div>
                  </td>
                  <td className="py-3 px-3">
                    {days < 0 ? (
                      <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-extrabold">Expired ({Math.abs(days)}d)</span>
                    ) : days <= 90 ? (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-extrabold">Near Expiry ({days}d)</span>
                    ) : idx < 3 ? (
                      <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[10px] font-extrabold inline-flex items-center space-x-1">
                        <ArrowUpDown className="w-3 h-3" />
                        <span>FEFO Pick #1</span>
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-extrabold inline-flex items-center space-x-1">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>{days}d Left</span>
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3 font-black">{b.quantity}</td>
                  <td className="py-3 px-3 text-[11px]">Buy ₹{b.purchasePrice} • MRP ₹{b.mrp}</td>
                  <td className="py-3 px-3 text-[11px] text-slate-600">{b.supplierName}</td>
                  <td className="py-3 pl-3 text-right text-[11px] font-bold">
                    <span className="text-emerald-600">{b.salesCount} sold</span> • <span className="text-rose-600">{b.returnCount} ret</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
