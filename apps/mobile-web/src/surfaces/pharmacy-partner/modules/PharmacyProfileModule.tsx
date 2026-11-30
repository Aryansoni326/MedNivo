import React, { useState } from 'react';
import {
  Store,
  User,
  Phone,
  Mail,
  ShieldCheck,
  MapPin,
  Clock,
  Calendar,
  Truck,
  ShoppingBag,
  Edit3,
  Save,
  AlertTriangle,
  CheckCircle2,
  Building2,
  XCircle,
} from 'lucide-react';
import { PharmacyBranchRecord, PharmacyProfileData } from '../pharmaOsTypes';

interface PharmacyProfileModuleProps {
  profile: PharmacyProfileData;
  branches: PharmacyBranchRecord[];
  onSaveProfile: (updated: PharmacyProfileData) => void;
  onOpenLocationPicker: () => void;
  onOpenBranches: () => void;
}

const WEEK_DAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export const PharmacyProfileModule: React.FC<PharmacyProfileModuleProps> = ({
  profile,
  branches,
  onSaveProfile,
  onOpenLocationPicker,
  onOpenBranches,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<PharmacyProfileData>(profile);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile(draft);
    setIsEditing(false);
  };

  const toggleHoliday = (day: string) => {
    if (!isEditing) return;
    setDraft(prev => ({
      ...prev,
      weeklyHolidays: prev.weeklyHolidays.includes(day)
        ? prev.weeklyHolidays.filter(d => d !== day)
        : [...prev.weeklyHolidays, day],
    }));
  };

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <div className="p-6 rounded-3xl bg-white border border-purple-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-4">
          <div className="w-16 h-16 rounded-3xl bg-purple-600 text-white flex items-center justify-center shadow-lg shadow-purple-500/25 shrink-0">
            <Store className="w-8 h-8" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-black text-slate-900">{profile.pharmacyName}</h1>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-extrabold inline-flex items-center space-x-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Form 20 / 21 Verified</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Owner: <strong>{profile.ownerName}</strong> ({profile.ownerQualification}) • GSTIN:{' '}
              <span className="font-mono font-bold text-slate-700">{profile.gstin}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2.5">
          {!isEditing ? (
            <button
              type="button"
              onClick={() => {
                setDraft(profile);
                setIsEditing(true);
              }}
              className="px-4 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold flex items-center space-x-1.5 shadow-sm cursor-pointer transition"
            >
              <Edit3 className="w-4 h-4" />
              <span>Edit Pharmacy Profile</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-4 py-2.5 rounded-2xl bg-slate-100 text-slate-700 text-xs font-extrabold cursor-pointer"
            >
              Cancel
            </button>
          )}
        </div>
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 8 Cols: Core Details, Licences, Hours, Fulfilment */}
        <div className="lg:col-span-8 space-y-6">
          {/* Pharmacy & Owner Details */}
          <div className="bg-white border border-purple-100 rounded-3xl p-5 space-y-4 shadow-2xs">
            <h2 className="text-sm font-black text-slate-900 flex items-center space-x-2 border-b border-purple-50 pb-3">
              <User className="w-4 h-4 text-purple-600" />
              <span>Pharmacy, Owner &amp; Tax Registration Details</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  Pharmacy Name
                </label>
                <input
                  type="text"
                  disabled={!isEditing}
                  value={isEditing ? draft.pharmacyName : profile.pharmacyName}
                  onChange={e => setDraft(p => ({ ...p, pharmacyName: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold text-slate-900 disabled:opacity-80"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  Owner Name &amp; Role
                </label>
                <input
                  type="text"
                  disabled={!isEditing}
                  value={isEditing ? draft.ownerName : profile.ownerName}
                  onChange={e => setDraft(p => ({ ...p, ownerName: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold text-slate-900 disabled:opacity-80"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1 flex items-center space-x-1">
                  <Phone className="w-3 h-3" />
                  <span>Owner Contact</span>
                </label>
                <input
                  type="text"
                  disabled={!isEditing}
                  value={isEditing ? draft.ownerContact : profile.ownerContact}
                  onChange={e => setDraft(p => ({ ...p, ownerContact: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold text-slate-900 disabled:opacity-80"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1 flex items-center space-x-1">
                  <Mail className="w-3 h-3" />
                  <span>Email Address</span>
                </label>
                <input
                  type="email"
                  disabled={!isEditing}
                  value={isEditing ? draft.email : profile.email}
                  onChange={e => setDraft(p => ({ ...p, email: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold text-slate-900 disabled:opacity-80"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  GSTIN Number
                </label>
                <input
                  type="text"
                  disabled={!isEditing}
                  value={isEditing ? draft.gstin : profile.gstin}
                  onChange={e => setDraft(p => ({ ...p, gstin: e.target.value.toUpperCase() }))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8FF] border border-purple-200 font-mono text-xs font-bold text-slate-900 disabled:opacity-80"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  Registered Pharmacist Reg. No.
                </label>
                <input
                  type="text"
                  disabled={!isEditing}
                  value={isEditing ? draft.pharmacistRegNo : profile.pharmacistRegNo}
                  onChange={e => setDraft(p => ({ ...p, pharmacistRegNo: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8FF] border border-purple-200 font-mono text-xs font-bold text-slate-900 disabled:opacity-80"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  Drug Licence (Form 20)
                </label>
                <input
                  type="text"
                  disabled={!isEditing}
                  value={isEditing ? draft.drugLicenceForm20 : profile.drugLicenceForm20}
                  onChange={e => setDraft(p => ({ ...p, drugLicenceForm20: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8FF] border border-purple-200 font-mono text-xs font-bold text-slate-900 disabled:opacity-80"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  Drug Licence (Form 21)
                </label>
                <input
                  type="text"
                  disabled={!isEditing}
                  value={isEditing ? draft.drugLicenceForm21 : profile.drugLicenceForm21}
                  onChange={e => setDraft(p => ({ ...p, drugLicenceForm21: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8FF] border border-purple-200 font-mono text-xs font-bold text-slate-900 disabled:opacity-80"
                />
              </div>
            </div>
          </div>

          {/* GPS Location, Store Hours, Holidays, Pickup & Delivery */}
          <div className="bg-white border border-purple-100 rounded-3xl p-5 space-y-4 shadow-2xs">
            <h2 className="text-sm font-black text-slate-900 flex items-center space-x-2 border-b border-purple-50 pb-3">
              <MapPin className="w-4 h-4 text-purple-600" />
              <span>GPS Location, Operating Hours &amp; Fulfilment Availability</span>
            </h2>

            <div className="p-3.5 rounded-2xl bg-[#FAF8FF] border border-purple-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-bold text-purple-600 uppercase">
                  Pharmacy GPS Location
                </div>
                <div className="text-xs font-extrabold text-slate-900 mt-0.5">
                  {profile.gpsLocation}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  Lat: {profile.gpsCoords.lat}, Lng: {profile.gpsCoords.lng}
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenLocationPicker}
                className="px-3.5 py-2 rounded-xl bg-purple-600 text-white text-xs font-extrabold hover:bg-purple-700 shrink-0 cursor-pointer"
              >
                Update GPS Location
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1 flex items-center space-x-1">
                  <Clock className="w-3 h-3" />
                  <span>Opening Time</span>
                </label>
                <input
                  type="time"
                  disabled={!isEditing}
                  value={isEditing ? draft.openingTime : profile.openingTime}
                  onChange={e => setDraft(p => ({ ...p, openingTime: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold text-slate-900"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1 flex items-center space-x-1">
                  <Clock className="w-3 h-3" />
                  <span>Closing Time</span>
                </label>
                <input
                  type="time"
                  disabled={!isEditing}
                  value={isEditing ? draft.closingTime : profile.closingTime}
                  onChange={e => setDraft(p => ({ ...p, closingTime: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-2 flex items-center space-x-1">
                <Calendar className="w-3 h-3" />
                <span>Weekly Holidays {isEditing && '(Click to toggle)'}</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {WEEK_DAYS.map(day => {
                  const currentList = isEditing ? draft.weeklyHolidays : profile.weeklyHolidays;
                  const active = currentList.some(d => d.startsWith(day));
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleHoliday(day)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                        active
                          ? 'bg-purple-600 text-white border-purple-600'
                          : 'bg-[#FAF8FF] text-slate-600 border-purple-100'
                      } ${isEditing ? 'cursor-pointer' : 'cursor-default'}`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Pickup & Delivery Toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="p-3.5 rounded-2xl bg-[#FAF8FF] border border-purple-100 flex items-center justify-between">
                <div className="flex items-center space-x-2.5">
                  <ShoppingBag className="w-4 h-4 text-purple-600" />
                  <div>
                    <div className="text-xs font-extrabold text-slate-900">Counter Pickup</div>
                    <div className="text-[10px] text-slate-500">60m Smart Reserve hold</div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!isEditing}
                  onClick={() => setDraft(p => ({ ...p, pickupAvailable: !p.pickupAvailable }))}
                  className={`px-3 py-1 rounded-full text-[11px] font-extrabold ${
                    (isEditing ? draft.pickupAvailable : profile.pickupAvailable)
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {(isEditing ? draft.pickupAvailable : profile.pickupAvailable) ? 'Available' : 'Disabled'}
                </button>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#FAF8FF] border border-purple-100 flex items-center justify-between">
                <div className="flex items-center space-x-2.5">
                  <Truck className="w-4 h-4 text-purple-600" />
                  <div>
                    <div className="text-xs font-extrabold text-slate-900">
                      Home Delivery ({isEditing ? draft.deliveryRadiusKm : profile.deliveryRadiusKm} km)
                    </div>
                    <div className="text-[10px] text-slate-500">Where legally permitted</div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!isEditing}
                  onClick={() => setDraft(p => ({ ...p, deliveryAvailable: !p.deliveryAvailable }))}
                  className={`px-3 py-1 rounded-full text-[11px] font-extrabold ${
                    (isEditing ? draft.deliveryAvailable : profile.deliveryAvailable)
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {(isEditing ? draft.deliveryAvailable : profile.deliveryAvailable) ? 'Available' : 'Disabled'}
                </button>
              </div>
            </div>

            {isEditing && (
              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold flex items-center space-x-1.5 shadow-sm cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Pharmacy Profile</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right 4 Cols: Document Expiry Reminders + Linked Branches */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-purple-100 rounded-3xl p-5 space-y-3.5 shadow-2xs">
            <h2 className="text-sm font-black text-slate-900 flex items-center space-x-2 border-b border-purple-50 pb-3">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>Document Expiry Reminders</span>
            </h2>
            <div className="space-y-2.5">
              {profile.documentReminders.map(doc => (
                <div
                  key={doc.id}
                  className={`p-3 rounded-2xl border space-y-1 ${
                    doc.status === 'EXPIRED'
                      ? 'bg-rose-50/70 border-rose-200'
                      : doc.status === 'EXPIRING_SOON'
                        ? 'bg-amber-50/70 border-amber-200'
                        : 'bg-emerald-50/60 border-emerald-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-slate-900">{doc.docName}</span>
                    {doc.status === 'EXPIRED' ? (
                      <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    ) : doc.status === 'EXPIRING_SOON' ? (
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    )}
                  </div>
                  <div className="text-[11px] font-mono text-slate-600">{doc.docNumber}</div>
                  <div className="flex items-center justify-between text-[10px] font-bold pt-1">
                    <span>Expiry: {doc.expiryDate}</span>
                    <span
                      className={
                        doc.status === 'EXPIRED'
                          ? 'text-rose-700'
                          : doc.status === 'EXPIRING_SOON'
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                      }
                    >
                      {doc.daysRemaining < 0
                        ? `Expired ${Math.abs(doc.daysRemaining)}d ago`
                        : `${doc.daysRemaining} days left`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-purple-100 rounded-3xl p-5 space-y-3.5 shadow-2xs">
            <div className="flex items-center justify-between border-b border-purple-50 pb-3">
              <h2 className="text-sm font-black text-slate-900 flex items-center space-x-2">
                <Building2 className="w-4 h-4 text-purple-600" />
                <span>Registered Branches ({branches.length})</span>
              </h2>
              <button
                type="button"
                onClick={onOpenBranches}
                className="text-xs font-extrabold text-purple-600 hover:underline cursor-pointer"
              >
                Manage →
              </button>
            </div>
            <div className="space-y-2.5">
              {branches.map(b => (
                <div key={b.id} className="p-3 rounded-2xl bg-[#FAF8FF] border border-purple-100">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-900">{b.name}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold ${
                        b.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {b.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">{b.address}</p>
                  <p className="text-[10px] font-mono text-purple-700 mt-0.5">
                    GPS: {b.gps} • Mgr: {b.manager}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
