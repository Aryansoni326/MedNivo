import React, { useState, useEffect } from 'react';
import { 
  FamilyMemberProfile, 
  MedicineCabinetItem, 
  DailyDoseEvent, 
  DoseStatus, 
  AdherenceStreak 
} from '@mednivo/types';
import { adherenceFamilyService } from '../../../../api/src/adherence-family.service';
import { FamilyCircleBar } from '../../components/adherence/FamilyCircleBar';
import { DailyTimeline } from '../../components/adherence/DailyTimeline';
import { RefillRingVisual } from '../../components/adherence/RefillRingVisual';
import { AddMedicineModal } from '../../components/adherence/AddMedicineModal';
import { CaregiverAccessModal } from '../../components/adherence/CaregiverAccessModal';
import { WatchlistDrawer } from '../../components/adherence/WatchlistDrawer';
import { 
  ArrowLeft, 
  Plus, 
  ShieldCheck, 
  Bell, 
  Bookmark, 
  Clock, 
  Layers, 
  Sparkles, 
  Calendar,
  Heart,
  UserCheck,
  ChevronRight,
  ShoppingBag,
  Volume2
} from 'lucide-react';

interface MyMedicinesDashboardScreenProps {
  onBack: () => void;
  onNavigateToSearch?: (query: string) => void;
  onNavigateToScanner?: () => void;
  onNavigateToPrescription?: () => void;
  onNavigateToReservation?: (medicineName: string) => void;
}

export const MyMedicinesDashboardScreen: React.FC<MyMedicinesDashboardScreenProps> = ({
  onBack,
  onNavigateToSearch,
  onNavigateToScanner,
  onNavigateToPrescription,
  onNavigateToReservation
}) => {
  const [profiles, setProfiles] = useState<FamilyMemberProfile[]>(adherenceFamilyService.getProfiles());
  const [activeProfileId, setActiveProfileId] = useState<string>('profile_bauji'); // Start with Bauji to showcase senior accessibility!
  const [timelineEvents, setTimelineEvents] = useState<DailyDoseEvent[]>([]);
  const [cabinetMeds, setCabinetMeds] = useState<MedicineCabinetItem[]>([]);
  const [streak, setStreak] = useState<AdherenceStreak>(adherenceFamilyService.getAdherenceStreak('profile_bauji'));
  
  // Modals state
  const [showAddMedicine, setShowAddMedicine] = useState(false);
  const [showCaregiverModal, setShowCaregiverModal] = useState(false);
  const [showWatchlist, setShowWatchlist] = useState(false);
  const [activeViewTab, setActiveViewTab] = useState<'timeline' | 'cabinet'>('timeline');

  const activeProfile = profiles.find(p => p.id === activeProfileId) || profiles[0];

  const refreshData = (profileId: string = activeProfileId) => {
    setTimelineEvents(adherenceFamilyService.getDailyTimeline(profileId));
    setCabinetMeds(adherenceFamilyService.getCabinetItems(profileId));
    setStreak(adherenceFamilyService.getAdherenceStreak(profileId));
  };

  useEffect(() => {
    refreshData(activeProfileId);
  }, [activeProfileId]);

  const handleSelectProfile = (id: string) => {
    setActiveProfileId(id);
    refreshData(id);
  };

  const handleLogDose = (eventId: string, status: DoseStatus, userNotes?: string) => {
    adherenceFamilyService.logDoseEvent(activeProfileId, eventId, status, `${activeProfile.honorific || activeProfile.name} (Self)`, '2026-11-24', userNotes);
    refreshData(activeProfileId);
  };

  const handleAddMedicine = (itemData: any) => {
    adherenceFamilyService.addMedicineToCabinet(activeProfileId, itemData);
    refreshData(activeProfileId);
  };

  const handleToggleWatchlist = (itemId: string) => {
    adherenceFamilyService.toggleWatchlist(activeProfileId, itemId);
    refreshData(activeProfileId);
  };

  const handleAddNewFamilyMember = () => {
    const name = prompt('Enter family member name (e.g. Dadi Ji, Brother):');
    if (name) {
      const newP = adherenceFamilyService.addProfile({
        name,
        relationship: 'OTHER',
        honorific: name,
        avatarColor: 'purple',
        avatarEmoji: '👤',
        birthYear: 1960,
        isPrimaryUser: false,
        chronicConditions: [],
        caregiverManaged: true,
        reminderChannel: 'NOTIFICATION',
        readAloudEnabled: false
      });
      setProfiles(adherenceFamilyService.getProfiles());
      setActiveProfileId(newP.id);
    }
  };

  const watchlistedItems = cabinetMeds.filter(m => m.isWatchlisted);

  return (
    <div className="min-h-full bg-slate-950 text-slate-100 flex flex-col font-sans select-none pb-14">
      {/* Top Navigation Bar */}
      <div className="sticky top-0 z-40 bg-slate-950/85 backdrop-blur-md border-b border-white/10 p-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <button
              onClick={onBack}
              className="p-2.5 rounded-2xl bg-slate-900 border border-white/10 text-white hover:bg-slate-800 transition-all shadow-md"
              title="Go back"
              style={{ minHeight: '48px', minWidth: '48px' }} // Senior friendly
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-base sm:text-lg font-black text-white tracking-tight">
                  My Medicines & Care
                </h1>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  Adherence
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Care Circle for {activeProfile.honorific || activeProfile.name}
              </p>
            </div>
          </div>

          {/* Quick Header Actions */}
          <div className="flex items-center space-x-2">
            {/* Watchlist Quick Button */}
            <button
              onClick={() => setShowWatchlist(true)}
              className="p-2.5 rounded-2xl bg-slate-900 border border-white/10 text-slate-300 hover:text-amber-300 transition-all relative"
              title="Watchlisted Medicines"
              style={{ minHeight: '48px', minWidth: '48px' }}
            >
              <Bookmark className="w-4 h-4" />
              {watchlistedItems.length > 0 && (
                <span className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-amber-400" />
              )}
            </button>

            {/* Caregiver Access Button */}
            <button
              onClick={() => setShowCaregiverModal(true)}
              className="p-2.5 rounded-2xl bg-slate-900 border border-white/10 text-slate-300 hover:text-purple-300 transition-all flex items-center space-x-1.5 text-xs font-semibold"
              title="Caregiver Permissions"
              style={{ minHeight: '48px' }}
            >
              <ShieldCheck className="w-4 h-4 text-purple-400" />
              <span className="hidden sm:inline">Caregiver</span>
            </button>

            {/* Add Medicine CTA */}
            <button
              onClick={() => setShowAddMedicine(true)}
              className="px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/20 hover:from-emerald-400 transition-all flex items-center space-x-1"
              style={{ minHeight: '48px' }}
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span className="hidden sm:inline">Add Med</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Container */}
      <div className="flex-1 max-w-5xl w-full mx-auto p-4 sm:p-6 space-y-6">
        {/* Family Care Circle Avatar Switcher Bar */}
        <FamilyCircleBar
          profiles={profiles}
          activeProfileId={activeProfileId}
          onSelectProfile={handleSelectProfile}
          onAddMember={handleAddNewFamilyMember}
        />

        {/* View Switcher Tabs: Daily Schedule Timeline vs Supply Cabinet */}
        <div className="flex p-1.5 bg-slate-900/90 rounded-2xl border border-white/10 max-w-sm mx-auto text-xs font-bold">
          <button
            onClick={() => setActiveViewTab('timeline')}
            className={`flex-1 py-2.5 rounded-xl transition-all flex items-center justify-center space-x-2 ${
              activeViewTab === 'timeline'
                ? 'bg-emerald-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Today's Schedule</span>
          </button>

          <button
            onClick={() => setActiveViewTab('cabinet')}
            className={`flex-1 py-2.5 rounded-xl transition-all flex items-center justify-center space-x-2 ${
              activeViewTab === 'cabinet'
                ? 'bg-emerald-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Supply & Refill ({cabinetMeds.length})</span>
          </button>
        </div>

        {/* Tab 1: Daily Timeline View */}
        {activeViewTab === 'timeline' && (
          <DailyTimeline
            events={timelineEvents}
            streak={streak}
            onLogDose={handleLogDose}
            seniorMode={activeProfile.readAloudEnabled}
          />
        )}

        {/* Tab 2: Medicine Cabinet & Refill Rings View */}
        {activeViewTab === 'cabinet' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between text-xs text-slate-400 px-1">
              <span className="font-semibold text-slate-300">
                Pill Inventory & Refill Assistants
              </span>
              <span className="text-[11px] text-emerald-400 font-mono">
                {cabinetMeds.filter(m => m.supply.needsRefill).length} Needs Refill
              </span>
            </div>

            {cabinetMeds.length === 0 ? (
              <div className="p-12 text-center text-slate-400 space-y-3 bg-slate-900/40 rounded-3xl border border-white/10">
                <Layers className="w-10 h-10 mx-auto text-slate-600" />
                <h3 className="font-bold text-white text-base">Medicine Cabinet Empty</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  Add medicines via search, blister pack scanner, or doctor prescription to start tracking supply rings.
                </p>
                <button
                  onClick={() => setShowAddMedicine(true)}
                  className="py-3 px-6 rounded-2xl bg-emerald-500 text-slate-950 font-bold text-xs"
                >
                  + Add First Medicine
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {cabinetMeds.map(med => (
                  <div
                    key={med.id}
                    className="p-5 rounded-3xl bg-slate-900/80 border border-white/10 flex flex-col justify-between space-y-4 hover:border-white/20 transition-all shadow-md"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <h4 className="font-bold text-white text-base">{med.brandName}</h4>
                          <button
                            onClick={() => handleToggleWatchlist(med.id)}
                            className={`p-1 rounded-lg ${
                              med.isWatchlisted ? 'text-amber-400' : 'text-slate-600 hover:text-slate-400'
                            }`}
                            title="Bookmark for stock watching"
                          >
                            <Bookmark className="w-4 h-4 fill-current" />
                          </button>
                        </div>
                        <p className="text-xs text-emerald-400 font-medium">
                          {med.genericComposition} * {med.strength}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {med.dosingSchedule.map(s => `${s.slot} (${s.timeString})`).join(' + ')}
                        </p>
                      </div>

                      {/* Circular Refill Ring Visual */}
                      <RefillRingVisual
                        supply={med.supply}
                        medicineName={med.brandName}
                        onQuickRefill={() => {
                          if (onNavigateToReservation) {
                            onNavigateToReservation(med.brandName);
                          }
                        }}
                        compact={true}
                      />
                    </div>

                    {/* Instructions Banner - Strictly Non-Hallucinated */}
                    <div className="p-3 rounded-2xl bg-slate-950/60 border border-white/5 text-[11px] text-slate-300 space-y-1">
                      <span className="text-[10px] uppercase tracking-wider font-bold text-slate-500 font-mono">
                        Instructions ({med.instructionOrigin === 'PRESCRIPTION_EXTRACTED' ? 'Rx Verified' : 'User Entered'})
                      </span>
                      <p className="leading-relaxed">
                        {med.foodTiming.replace('_', ' ')}: {med.userCustomNotes || 'Follow scheduled timing with warm water.'}
                      </p>
                    </div>

                    {/* Bottom Refill Bar Action */}
                    {med.supply.needsRefill && (
                      <button
                        onClick={() => {
                          if (onNavigateToReservation) {
                            onNavigateToReservation(med.brandName);
                          }
                        }}
                        className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-amber-500 to-rose-500 text-slate-950 font-bold text-xs shadow-lg shadow-amber-500/20 hover:brightness-110 transition-all flex items-center justify-center space-x-1.5"
                      >
                        <ShoppingBag className="w-4 h-4" />
                        <span>Low Supply ({med.supply.daysRemaining}d Left) - Reserve at Store</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Add Medicine Modal */}
      {showAddMedicine && (
        <AddMedicineModal
          profileName={activeProfile.honorific || activeProfile.name}
          onAddMedicine={handleAddMedicine}
          onOpenScanner={onNavigateToScanner}
          onOpenPrescription={onNavigateToPrescription}
          onClose={() => setShowAddMedicine(false)}
        />
      )}

      {/* Caregiver Access & Audit Modal */}
      {showCaregiverModal && (
        <CaregiverAccessModal
          targetProfileName={activeProfile.honorific || activeProfile.name}
          caregivers={adherenceFamilyService.getCaregivers(activeProfileId)}
          auditLogs={adherenceFamilyService.getAccessAuditLogs(activeProfileId)}
          onUpdatePermissions={(relId, perms) => {
            adherenceFamilyService.updateCaregiverPermissions(activeProfileId, relId, perms);
            refreshData();
          }}
          onRevokeAccess={(relId) => {
            adherenceFamilyService.revokeCaregiverAccess(activeProfileId, relId);
            refreshData();
          }}
          onInviteCaregiver={(invite) => {
            adherenceFamilyService.inviteCaregiver(activeProfileId, invite);
            refreshData();
          }}
          onClose={() => setShowCaregiverModal(false)}
        />
      )}

      {/* Watchlist Drawer */}
      {showWatchlist && (
        <WatchlistDrawer
          items={watchlistedItems}
          onRemoveFromWatchlist={(id) => handleToggleWatchlist(id)}
          onReserveRefill={(name) => {
            setShowWatchlist(false);
            if (onNavigateToReservation) onNavigateToReservation(name);
          }}
          onClose={() => setShowWatchlist(false)}
        />
      )}
    </div>
  );
};
