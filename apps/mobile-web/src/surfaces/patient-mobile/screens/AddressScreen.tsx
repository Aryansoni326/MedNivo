import React, { useState } from 'react';
import { Home, Heart, Briefcase, Plus, CheckCircle2, ArrowRight } from 'lucide-react';
import { TranslationKeys } from '@mednivo/i18n';
import { UserAddress, AddressType } from '@mednivo/types';

interface AddressScreenProps {
  onComplete: (addresses: UserAddress[]) => void;
  t: TranslationKeys;
}

export const AddressScreen: React.FC<AddressScreenProps> = ({
  onComplete,
  t,
}) => {
  const [addresses, setAddresses] = useState<UserAddress[]>([
    {
      id: 'addr_1',
      type: 'HOME',
      label: 'Home (Ahmedabad)',
      recipientName: 'Dev Patel',
      flatBuilding: '402, Shivalik Highstreet',
      streetArea: 'Keshavbaug, Vastrapur',
      city: 'Ahmedabad',
      pincode: '380015',
      state: 'Gujarat',
      isDefault: true,
    },
    {
      id: 'addr_2',
      type: 'PARENTS',
      label: 'Parents (Vadodara)',
      recipientName: 'Ramesh Patel',
      flatBuilding: '12, Nilkanth Society',
      streetArea: 'Near Alkapuri Club',
      city: 'Vadodara',
      pincode: '390007',
      state: 'Gujarat',
      isDefault: false,
    },
  ]);

  const [selectedId, setSelectedId] = useState<string>('addr_1');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [newStreet, setNewStreet] = useState('');
  const [newCity, setNewCity] = useState('Surat');
  const [newPin, setNewPin] = useState('395007');

  const handleAddNew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel || !newStreet) return;

    const created: UserAddress = {
      id: `addr_${Date.now()}`,
      type: 'OTHER',
      label: newLabel,
      recipientName: 'Care Recipient',
      flatBuilding: 'Flat 101',
      streetArea: newStreet,
      city: newCity,
      pincode: newPin,
      state: 'Gujarat',
      isDefault: false,
    };

    setAddresses([...addresses, created]);
    setSelectedId(created.id);
    setShowAddModal(false);
    setNewLabel('');
    setNewStreet('');
  };

  const handleFinish = () => {
    onComplete(addresses);
  };

  return (
    <div className="flex-1 flex flex-col justify-between p-6 bg-white dark:bg-[#090D16] text-slate-900 dark:text-slate-100">
      <div>
        <div className="w-10 h-10 rounded-xl bg-brand/10 dark:bg-brand/20 text-brand dark:text-emerald-400 flex items-center justify-center mb-4">
          <Home className="w-5 h-5" />
        </div>

        <h2 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
          {t.address.title}
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {t.address.subtitle}
        </p>

        {/* Address List */}
        <div className="mt-6 space-y-3">
          {addresses.map(addr => {
            const isSelected = selectedId === addr.id;
            const Icon = addr.type === 'HOME' ? Home : addr.type === 'PARENTS' ? Heart : Briefcase;

            return (
              <div
                key={addr.id}
                onClick={() => setSelectedId(addr.id)}
                className={`p-3.5 rounded-2xl border-2 cursor-pointer transition-all ${
                  isSelected
                    ? 'border-brand bg-brand/5 dark:bg-brand/15 shadow-sm'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center space-x-2">
                    <div className={`p-1 rounded-md ${isSelected ? 'bg-brand text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-600'}`}>
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      {addr.label}
                    </span>
                    {addr.isDefault && (
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                        Default
                      </span>
                    )}
                  </div>
                  {isSelected ? (
                    <CheckCircle2 className="w-4 h-4 text-brand" />
                  ) : (
                    <div className="w-4 h-4 rounded-full border border-slate-300 dark:border-slate-700" />
                  )}
                </div>

                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  {addr.flatBuilding}, {addr.streetArea}
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  {addr.city}, Gujarat - {addr.pincode}
                </p>
              </div>
            );
          })}
        </div>

        {/* Add Address CTA */}
        {!showAddModal ? (
          <button
            onClick={() => setShowAddModal(true)}
            className="mt-3 w-full py-2.5 px-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-xs font-semibold text-brand dark:text-emerald-400 hover:bg-slate-50 dark:hover:bg-slate-900 flex items-center justify-center space-x-1.5 transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t.address.addCta}</span>
          </button>
        ) : (
          <form onSubmit={handleAddNew} className="mt-3 p-3.5 rounded-2xl border border-brand/40 bg-slate-50 dark:bg-slate-900 space-y-2.5">
            <h4 className="text-xs font-bold text-slate-900 dark:text-white">Add Quick Address</h4>
            <input
              type="text"
              value={newLabel}
              onChange={e => setNewLabel(e.target.value)}
              placeholder="Label (e.g., Office, In-laws)"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs outline-none focus:border-brand"
            />
            <input
              type="text"
              value={newStreet}
              onChange={e => setNewStreet(e.target.value)}
              placeholder="Street / Locality (e.g., Vesu, Surat)"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs outline-none focus:border-brand"
            />
            <div className="flex space-x-2">
              <button
                type="submit"
                className="flex-1 py-1.5 rounded-lg bg-brand text-white text-xs font-bold"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>

      <div className="pt-4">
        <button
          onClick={handleFinish}
          className="w-full py-3.5 px-4 rounded-xl bg-brand hover:bg-brand-hover text-white font-bold text-sm shadow-lg shadow-brand/20 transition-all active:scale-[0.99] flex items-center justify-center space-x-2"
        >
          <span>{t.address.finishOnboarding}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
