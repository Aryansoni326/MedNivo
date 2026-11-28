import React, { useState } from 'react';
import { 
  ArrowLeft, 
  Radio, 
  Sparkles, 
  ShieldCheck, 
  MapPin, 
  Plus, 
  Share2, 
  Clock,
  Compass
} from 'lucide-react';
import type { MedicineDemandRequest, RequestUrgency } from '@mednivo/types';
import { UnavailableMedicineHero } from '../../components/demand/UnavailableMedicineHero';
import { MedicineRequestModal } from '../../components/demand/MedicineRequestModal';
import { MyRequestsTracker } from '../../components/demand/MyRequestsTracker';
import { BackInStockRevealModal } from '../../components/demand/BackInStockRevealModal';
import { PrivacyPreservedDemandVisualizer } from '../../components/demand/PrivacyPreservedDemandVisualizer';
import { demandAggregationService } from '../../../../api/src/demand-aggregation.service.ts';

interface UnavailableMedicineScreenProps {
  onBackToHome?: () => void;
  onNavigateToReservation?: (pharmacyId: string, medicineId: string) => void;
  onNavigateToCheckout?: (pharmacyId: string, medicineId: string) => void;
  initialMedicineId?: string;
}

export const UnavailableMedicineScreen: React.FC<UnavailableMedicineScreenProps> = ({
  onBackToHome,
  onNavigateToReservation,
  onNavigateToCheckout,
  initialMedicineId = 'med_036',
}) => {
  const currentUserId = 'user_patient_01'; // Bauji & Aarav session

  const [activeTab, setActiveTab] = useState<'RADAR' | 'MY_REQUESTS' | 'PRIVACY_HEATMAP'>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search).get('tab');
      if (p === 'requests' || p === 'request' || p === 'tracker') return 'MY_REQUESTS';
      if (p === 'privacy' || p === 'heatmap' || p === 'dpdp') return 'PRIVACY_HEATMAP';
    }
    return 'RADAR';
  });
  const [isRequestModalOpen, setIsRequestModalOpen] = useState<boolean>(false);
  const [selectedRevealRequest, setSelectedRevealRequest] = useState<MedicineDemandRequest | null>(null);
  const [isRevealModalOpen, setIsRevealModalOpen] = useState<boolean>(false);

  // Dynamic state of user's demand requests
  const [userRequests, setUserRequests] = useState<MedicineDemandRequest[]>(() =>
    demandAggregationService.getUserRequests(currentUserId)
  );

  const refreshRequests = () => {
    setUserRequests(demandAggregationService.getUserRequests(currentUserId));
  };

  // Sample unavailable medicine in focus
  const currentUnavailableMedicine = {
    id: 'med_036',
    name: 'Clexane 40mg Injection',
    genericComposition: 'Enoxaparin Sodium (40mg/0.4ml)',
    strength: '40mg/0.4ml Pre-filled Syringe',
    dosageForm: 'INJECTION',
    formulation: 'Cold-Chain Biological (2°C-8°C)',
  };

  const handleCreateRequest = (input: {
    quantityNeeded: number;
    urgency: RequestUrgency;
    notificationChannel: 'WHATSAPP' | 'SMS' | 'IN_APP';
    patientAlias: string;
  }) => {
    demandAggregationService.createDemandRequest({
      userId: currentUserId,
      patientAlias: input.patientAlias,
      medicineId: currentUnavailableMedicine.id,
      medicineName: currentUnavailableMedicine.name,
      genericName: currentUnavailableMedicine.genericComposition,
      strength: currentUnavailableMedicine.strength,
      dosageForm: currentUnavailableMedicine.dosageForm,
      quantityNeeded: input.quantityNeeded,
      urgency: input.urgency,
      userPincode: '380015',
      notificationChannel: input.notificationChannel,
    });
    refreshRequests();
    setActiveTab('MY_REQUESTS');
  };

  const handleWidenRadius = (requestId: string, newRadiusKm: number) => {
    demandAggregationService.widenAvailabilitySearch(requestId, newRadiusKm);
    refreshRequests();
  };

  const handleCancelRequest = (requestId: string) => {
    demandAggregationService.cancelRequest(requestId, currentUserId);
    refreshRequests();
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#FAF8FF] dark:bg-[#07060B] text-slate-900 dark:text-white pb-6">
      {/* Spacious Mobile Header */}
      <header className="sticky top-0 z-20 bg-white/95 dark:bg-[#0D0B14]/95 backdrop-blur-md border-b border-purple-100 dark:border-[#27203D] px-4 py-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {onBackToHome && (
              <button
                type="button"
                onClick={onBackToHome}
                aria-label="Back to home"
                className="w-9 h-9 rounded-2xl bg-purple-50 dark:bg-[#120F1D] border border-purple-200 dark:border-[#2E254B] flex items-center justify-center text-purple-600 dark:text-purple-300 shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div className="min-w-0">
              <h1 className="text-sm font-black text-slate-900 dark:text-white truncate">
                Medicine Demand Radar
              </h1>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                Out-of-Stock Capture &amp; Regional Aggregation
              </p>
            </div>
          </div>

          <span className="text-[10px] font-extrabold bg-purple-100 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300 px-2.5 py-1 rounded-full border border-purple-200 dark:border-purple-500/30 shrink-0">
            Gujarat Live
          </span>
        </div>

        {/* Full-Width Segmented Nav Buttons */}
        <div className="grid grid-cols-3 gap-1.5 bg-purple-50 dark:bg-[#120F1D] p-1 rounded-2xl border border-purple-100 dark:border-[#27203D]">
          <button
            type="button"
            onClick={() => setActiveTab('RADAR')}
            className={`py-2 px-3 rounded-xl text-xs font-extrabold transition-all ${
              activeTab === 'RADAR'
                ? 'bg-purple-600 dark:bg-purple-500 text-white dark:text-slate-950 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-purple-700'
            }`}
          >
            Radar
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('MY_REQUESTS')}
            className={`py-2 px-3 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center gap-1 ${
              activeTab === 'MY_REQUESTS'
                  ? 'bg-white text-indigo-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              My Requests ({userRequests.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('PRIVACY_HEATMAP')}
              className={`px-3 py-1 rounded-lg transition-all ${
                activeTab === 'PRIVACY_HEATMAP'
                  ? 'bg-white text-indigo-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              DPDP Heatmap
            </button>
          </div>
      </header>

      {/* Main Content */}
      <main className="max-w-2xl mx-auto px-4 pt-4 space-y-4">
        {/* VIEW 1: RADAR & HOPEFUL DEMAND CAPTURE */}
        {activeTab === 'RADAR' && (
          <div className="space-y-4">
            <UnavailableMedicineHero
              medicine={currentUnavailableMedicine}
              userArea="Ahmedabad West (Vastrapur / Bodakdev)"
              onRequestClick={() => setIsRequestModalOpen(true)}
              onWiderSearchClick={() => {
                const req = userRequests[0];
                if (req) handleWidenRadius(req.id, 15);
                setActiveTab('MY_REQUESTS');
              }}
            />

            {/* Quick Teaser of My Active Requests */}
            {userRequests.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Your Active Search Journey
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('MY_REQUESTS')}
                    className="text-xs font-bold text-indigo-600 hover:text-indigo-800"
                  >
                    View All ➔
                  </button>
                </div>
                <div className="flex items-center justify-between text-xs font-medium text-slate-800">
                  <span className="font-bold">{userRequests[0].medicineName}</span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 text-[11px] font-bold border border-emerald-200">
                    {userRequests[0].status.replace('_', ' ')}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* VIEW 2: MY REQUESTS & LIVE JOURNEY TRACKER */}
        {activeTab === 'MY_REQUESTS' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
              <div>
                <h3 className="text-xs font-bold text-slate-900">Need another unavailable medicine?</h3>
                <p className="text-[11px] text-slate-500">Submit a fresh demand radar query</p>
              </div>
              <button
                type="button"
                onClick={() => setIsRequestModalOpen(true)}
                className="py-1.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1 shadow-xs transition-colors"
              >
                <Plus className="w-4 h-4" /> New Request
              </button>
            </div>

            <MyRequestsTracker
              requests={userRequests}
              onWidenRadius={handleWidenRadius}
              onCancelRequest={handleCancelRequest}
              onViewBackInStockReveal={(req) => {
                setSelectedRevealRequest(req);
                setIsRevealModalOpen(true);
              }}
            />
          </div>
        )}

        {/* VIEW 3: DPDP STATUTORY PRIVACY DEMAND HEATMAP */}
        {activeTab === 'PRIVACY_HEATMAP' && (
          <div className="space-y-4">
            <PrivacyPreservedDemandVisualizer />
          </div>
        )}
      </main>

      {/* Medicine Request Modal */}
      <MedicineRequestModal
        isOpen={isRequestModalOpen}
        onClose={() => setIsRequestModalOpen(false)}
        medicine={currentUnavailableMedicine}
        userPincode="380015"
        onSubmit={handleCreateRequest}
      />

      {/* Back In Stock Reveal Modal */}
      <BackInStockRevealModal
        request={selectedRevealRequest}
        isOpen={isRevealModalOpen}
        onClose={() => setIsRevealModalOpen(false)}
        onReserveHold={(pharmaId, medId) => {
          if (onNavigateToReservation) {
            onNavigateToReservation(pharmaId, medId);
          } else {
            alert(`Opening 60-min counter reservation for ${medId} at ${pharmaId}`);
          }
        }}
        onOrderDelivery={(pharmaId, medId) => {
          if (onNavigateToCheckout) {
            onNavigateToCheckout(pharmaId, medId);
          } else {
            alert(`Starting express 45-min checkout from ${pharmaId}`);
          }
        }}
      />
    </div>
  );
};
