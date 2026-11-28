import React, { useState } from 'react';
import { 
  MedicineSource, 
  InstructionOrigin, 
  FoodTiming, 
  TimeOfDaySlot,
  MedicineProduct,
  SAMPLE_MEDICINES
} from '@mednivo/types';
import { 
  Search, 
  Camera, 
  FileText, 
  Edit3, 
  X, 
  Plus, 
  CheckCircle2, 
  AlertTriangle,
  Clock,
  Sparkles,
  Layers,
  Utensils
} from 'lucide-react';

interface AddMedicineModalProps {
  profileName: string;
  onAddMedicine: (item: {
    productId?: string;
    brandName: string;
    genericComposition: string;
    strength: string;
    dosageForm: string;
    source: MedicineSource;
    prescriptionId?: string;
    instructionOrigin: InstructionOrigin;
    foodTiming: FoodTiming;
    userCustomNotes?: string;
    dosingSchedule: {
      slot: TimeOfDaySlot;
      timeString: string;
      doseUnits: number;
      label: string;
    }[];
    totalPackSize: number;
    currentPillsRemaining?: number;
    colorTag?: string;
  }) => void;
  onOpenScanner?: () => void;
  onOpenPrescription?: () => void;
  onClose: () => void;
}

export const AddMedicineModal: React.FC<AddMedicineModalProps> = ({
  profileName,
  onAddMedicine,
  onOpenScanner,
  onOpenPrescription,
  onClose
}) => {
  const [tab, setTab] = useState<'search' | 'scan' | 'prescription' | 'manual'>('search');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<MedicineProduct | null>(SAMPLE_MEDICINES[0]);

  // Form Fields
  const [brandName, setBrandName] = useState(SAMPLE_MEDICINES[0].brandName);
  const [genericComposition, setGenericComposition] = useState(SAMPLE_MEDICINES[0].genericComposition);
  const [strength, setStrength] = useState(SAMPLE_MEDICINES[0].strength);
  const [dosageForm, setDosageForm] = useState(SAMPLE_MEDICINES[0].dosageForm);
  const [foodTiming, setFoodTiming] = useState<FoodTiming>('AFTER_FOOD');
  const [userNotes, setUserNotes] = useState('');
  const [totalPackSize, setTotalPackSize] = useState(SAMPLE_MEDICINES[0].unitsPerPack || 15);
  const [currentPills, setCurrentPills] = useState(SAMPLE_MEDICINES[0].unitsPerPack || 15);

  // Time Slots Selection
  const [slots, setSlots] = useState<{ slot: TimeOfDaySlot; time: string; active: boolean }[]>([
    { slot: 'MORNING', time: '08:30 AM', active: true },
    { slot: 'AFTERNOON', time: '01:30 PM', active: false },
    { slot: 'EVENING', time: '06:30 PM', active: false },
    { slot: 'NIGHT', time: '08:30 PM', active: false }
  ]);

  const searchResults = SAMPLE_MEDICINES.filter(m => 
    m.brandName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.genericComposition.toLowerCase().includes(searchQuery.toLowerCase())
  ).slice(0, 4);

  const handleSelectProduct = (prod: MedicineProduct) => {
    setSelectedProduct(prod);
    setBrandName(prod.brandName);
    setGenericComposition(prod.genericComposition);
    setStrength(prod.strength);
    setDosageForm(prod.dosageForm);
    setTotalPackSize(prod.unitsPerPack || 15);
    setCurrentPills(prod.unitsPerPack || 15);
  };

  const handleToggleSlot = (index: number) => {
    const updated = [...slots];
    updated[index].active = !updated[index].active;
    setSlots(updated);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const activeSchedule = slots
      .filter(s => s.active)
      .map(s => ({
        slot: s.slot,
        timeString: s.time,
        doseUnits: 1,
        label: `1 ${dosageForm.toLowerCase()}`
      }));

    if (activeSchedule.length === 0) {
      alert('Please select at least one daily reminder time slot (Morning, Afternoon, Evening, or Night).');
      return;
    }

    onAddMedicine({
      productId: selectedProduct?.id,
      brandName: brandName.trim(),
      genericComposition: genericComposition.trim(),
      strength: strength.trim(),
      dosageForm,
      source: tab === 'search' ? 'SEARCH_ADDED' : tab === 'scan' ? 'SCAN_ADDED' : tab === 'prescription' ? 'PRESCRIPTION_DERIVED' : 'MANUAL_ENTERED',
      instructionOrigin: tab === 'prescription' ? 'PRESCRIPTION_EXTRACTED' : 'USER_ENTERED',
      foodTiming,
      userCustomNotes: userNotes.trim() || undefined,
      dosingSchedule: activeSchedule,
      totalPackSize: Number(totalPackSize) || 15,
      currentPillsRemaining: Number(currentPills) || Number(totalPackSize) || 15,
      colorTag: 'emerald'
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-white/10 rounded-3xl max-w-lg w-full max-h-[90vh] overflow-hidden flex flex-col text-slate-100 shadow-2xl animate-scaleUp">
        {/* Header */}
        <div className="p-4 border-b border-white/10 flex items-center justify-between bg-slate-950/60">
          <div>
            <h3 className="font-bold text-white text-base">Add to Medicine Cabinet</h3>
            <p className="text-xs text-slate-400">For {profileName}'s Care Schedule</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 4 Ingestion Pathways Tabs */}
        <div className="grid grid-cols-4 p-1.5 bg-slate-950 border-b border-white/10 text-xs font-semibold text-center">
          <button
            onClick={() => setTab('search')}
            className={`py-2 px-1 rounded-xl transition-all flex flex-col items-center space-y-1 ${
              tab === 'search' ? 'bg-emerald-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>Search</span>
          </button>

          <button
            onClick={() => {
              if (onOpenScanner) onOpenScanner();
              else setTab('scan');
            }}
            className={`py-2 px-1 rounded-xl transition-all flex flex-col items-center space-y-1 ${
              tab === 'scan' ? 'bg-emerald-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Scan Box</span>
          </button>

          <button
            onClick={() => {
              if (onOpenPrescription) onOpenPrescription();
              else setTab('prescription');
            }}
            className={`py-2 px-1 rounded-xl transition-all flex flex-col items-center space-y-1 ${
              tab === 'prescription' ? 'bg-emerald-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>From Rx</span>
          </button>

          <button
            onClick={() => setTab('manual')}
            className={`py-2 px-1 rounded-xl transition-all flex flex-col items-center space-y-1 ${
              tab === 'manual' ? 'bg-emerald-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Manual</span>
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4 text-xs">
          {tab === 'search' && (
            <div className="space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Type brand name (e.g. Telma, Glycomet, Shelcal)..."
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-950 border border-white/10 text-white font-medium focus:border-emerald-400 outline-none text-xs"
                />
              </div>

              {searchQuery && (
                <div className="space-y-1.5">
                  {searchResults.map(prod => (
                    <div
                      key={prod.id}
                      onClick={() => {
                        handleSelectProduct(prod);
                        setSearchQuery('');
                      }}
                      className="p-2.5 rounded-xl bg-slate-950 border border-white/5 hover:border-emerald-500/40 cursor-pointer flex items-center justify-between"
                    >
                      <div>
                        <p className="font-bold text-white text-xs">{prod.brandName}</p>
                        <p className="text-[11px] text-slate-400">{prod.genericComposition} * {prod.strength}</p>
                      </div>
                      <span className="text-emerald-400 font-bold text-xs">₹{prod.mrp}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Selected Medicine Summary Banner */}
          <div className="p-3.5 rounded-2xl bg-emerald-950/20 border border-emerald-500/30 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-emerald-400 font-mono uppercase">Target Medication</span>
              <h4 className="text-sm font-bold text-white">{brandName}</h4>
              <p className="text-[11px] text-slate-400">{genericComposition} * {strength}</p>
            </div>
            <span className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-emerald-950 text-emerald-300 border border-emerald-500/40">
              {dosageForm}
            </span>
          </div>

          {/* Food Instructions Selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-300 flex items-center space-x-1">
              <Utensils className="w-3.5 h-3.5 text-emerald-400" />
              <span>Meal Timing (જમવાની સૂચના)</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { key: 'AFTER_FOOD' as FoodTiming, label: 'After Meal (જમ્યા પછી)' },
                { key: 'BEFORE_FOOD' as FoodTiming, label: 'Before Meal (જમ્યા પહેલા)' },
                { key: 'WITH_FOOD' as FoodTiming, label: 'With Meal (જમવાની સાથે)' },
                { key: 'EMPTY_STOMACH' as FoodTiming, label: 'Empty Stomach (નયણા કોઠે)' }
              ].map(f => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setFoodTiming(f.key)}
                  className={`p-2.5 rounded-xl border text-left font-semibold transition-all ${
                    foodTiming === f.key
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                      : 'bg-slate-950 border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Daily Schedule Time Slots */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-300 flex items-center space-x-1">
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              <span>Daily Dose Times (કયા સમયે લેવી)</span>
            </label>

            <div className="grid grid-cols-2 gap-2">
              {slots.map((s, idx) => (
                <button
                  key={s.slot}
                  type="button"
                  onClick={() => handleToggleSlot(idx)}
                  className={`p-2.5 rounded-xl border flex items-center justify-between transition-all ${
                    s.active
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                      : 'bg-slate-950 border-white/10 text-slate-400'
                  }`}
                >
                  <span className="font-bold">{s.slot}</span>
                  <span className="font-mono text-[11px]">{s.time}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Pack Size & Refill Ring Initializer */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-slate-400">Total Pack Size</label>
              <input
                type="number"
                value={totalPackSize}
                onChange={(e) => setTotalPackSize(Number(e.target.value))}
                className="w-full mt-1 p-2.5 rounded-xl bg-slate-950 border border-white/10 text-white font-mono font-bold outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-400">Pills In Hand Now</label>
              <input
                type="number"
                value={currentPills}
                onChange={(e) => setCurrentPills(Number(e.target.value))}
                className="w-full mt-1 p-2.5 rounded-xl bg-slate-950 border border-white/10 text-white font-mono font-bold outline-none"
              />
            </div>
          </div>

          {/* User Custom Notes */}
          <div>
            <label className="text-[11px] text-slate-400">Doctor / Patient Custom Notes (Optional)</label>
            <input
              type="text"
              value={userNotes}
              onChange={(e) => setUserNotes(e.target.value)}
              placeholder="e.g. Prescribed by Dr. Shah for 1 month"
              className="w-full mt-1 p-2.5 rounded-xl bg-slate-950 border border-white/10 text-white outline-none"
            />
          </div>

          {/* Responsible AI Compliance Notice */}
          <p className="text-[10px] text-slate-400 italic">
            * In adherence with clinical safety rules, dosage instructions are strictly derived from your input or verified prescription review. MedNivo never invents medication instructions.
          </p>

          {/* Action Buttons */}
          <div className="pt-2">
            <button
              type="submit"
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 font-bold text-sm shadow-xl hover:from-emerald-400 hover:to-teal-300 transition-all flex items-center justify-center space-x-1.5"
              style={{ minHeight: '52px' }}
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Add to Cabinet & Set Reminders</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
