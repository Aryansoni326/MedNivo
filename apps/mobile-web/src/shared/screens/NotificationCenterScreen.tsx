import React, { useState } from 'react';
import {
  Bell,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Pill,
  ShieldAlert,
  ShieldCheck,
  Eye,
  EyeOff,
  Sliders,
  Check,
  Trash2,
  Sparkles,
  ExternalLink,
  Lock
} from 'lucide-react';
import { TranslationKeys } from '@mednivo/i18n';
import { NotificationItem, NotificationCategory, NotificationPreferences } from '@mednivo/types';
import { supportService } from '../../../../api/src/support.service';

interface NotificationCenterScreenProps {
  onBack: () => void;
  onNavigateToReservation?: (id?: string) => void;
  onNavigateToSearch?: (q?: string) => void;
  t: TranslationKeys;
}

export const NotificationCenterScreen: React.FC<NotificationCenterScreenProps> = ({
  onBack,
  onNavigateToReservation,
  onNavigateToSearch,
  t,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | NotificationCategory>('ALL');
  const [showPreferences, setShowPreferences] = useState<boolean>(false);
  const [notificationsData, setNotificationsData] = useState(() => supportService.getNotifications('default'));
  const [prefs, setPrefs] = useState<NotificationPreferences>(() => supportService.getPreferences('default'));
  const [showLockScreenSimulator, setShowLockScreenSimulator] = useState<boolean>(false);

  const reloadNotifications = () => {
    setNotificationsData(supportService.getNotifications('default'));
  };

  const handleMarkRead = (id: string) => {
    supportService.markRead(id);
    reloadNotifications();
  };

  const handleMarkAllRead = () => {
    supportService.markAllRead();
    reloadNotifications();
  };

  const handleTogglePref = (key: keyof NotificationPreferences) => {
    const updated = supportService.updatePreferences('default', {
      [key]: !prefs[key]
    });
    setPrefs({ ...updated });
    reloadNotifications();
  };

  const categories: Array<{ id: 'ALL' | NotificationCategory; label: string }> = [
    { id: 'ALL', label: 'All Alerts' },
    { id: 'RESERVATION_UPDATE', label: 'Reservations' },
    { id: 'STOCK_ALERT', label: 'Stock Alerts' },
    { id: 'REFILL_REMINDER', label: 'Refills' },
    { id: 'SYSTEM_ADVISORY', label: 'Advisories' },
  ];

  const filteredNotifications = notificationsData.notifications.filter(n => {
    if (selectedCategory === 'ALL') return true;
    return n.category === selectedCategory;
  });

  const getCategoryIcon = (category: NotificationCategory) => {
    switch (category) {
      case 'RESERVATION_UPDATE':
        return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
      case 'STOCK_ALERT':
        return <Sparkles className="w-4 h-4 text-brand-gold" />;
      case 'REFILL_REMINDER':
        return <Pill className="w-4 h-4 text-blue-500" />;
      case 'SYSTEM_ADVISORY':
        return <ShieldAlert className="w-4 h-4 text-purple-500" />;
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-slate-50 dark:bg-[#090D16] text-slate-900 dark:text-slate-100 overflow-y-auto">
      {/* Top Header */}
      <div className="sticky top-0 z-20 px-5 py-4 bg-white/95 dark:bg-[#0E1526]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <button
            onClick={onBack}
            className="w-8 h-8 rounded-full flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-base font-bold text-slate-900 dark:text-white flex items-center space-x-2">
              <span>Notification Centre</span>
              {notificationsData.unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-brand text-white">
                  {notificationsData.unreadCount} NEW
                </span>
              )}
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Verified availability & privacy-protected alerts
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowPreferences(true)}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-brand/40 transition"
            title="Notification Preferences"
          >
            <Sliders className="w-4 h-4" />
          </button>
          {notificationsData.unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              className="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold text-brand dark:text-emerald-400 border border-brand/20 hover:bg-brand/5 transition"
            >
              Mark all read
            </button>
          )}
        </div>
      </div>

      {/* DPDP Act Lock-Screen Privacy Banner */}
      <div className="m-4 p-3.5 rounded-2xl bg-gradient-to-r from-emerald-950/40 via-slate-900/40 to-slate-900/60 border border-emerald-500/30">
        <div className="flex items-start justify-between">
          <div className="flex items-start space-x-3">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xs font-bold text-emerald-400">
                  DPDP Act 2023 Lock-Screen Privacy Masking
                </span>
                <span className="px-1.5 py-0.2 rounded text-[9px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  {prefs.lockScreenPrivacyMasking ? 'ACTIVE' : 'OFF'}
                </span>
              </div>
              <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">
                Medicine names, dosages, and health conditions are strictly masked on external lock-screen push notifications to protect patient confidentiality.
              </p>
            </div>
          </div>

          <button
            onClick={() => setShowLockScreenSimulator(!showLockScreenSimulator)}
            className="px-2.5 py-1 rounded-lg text-[10px] font-bold border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10 transition shrink-0 ml-2"
          >
            {showLockScreenSimulator ? 'Hide Preview' : 'Preview Lock Screen'}
          </button>
        </div>

        {/* Lock Screen Live Simulator */}
        {showLockScreenSimulator && (
          <div className="mt-3 pt-3 border-t border-emerald-500/20">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Live Lock-Screen Preview (How alerts appear without unlocking phone):
            </span>
            <div className="mt-2 p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] text-slate-300 space-y-2">
              <div className="flex items-center justify-between text-slate-400 text-[10px]">
                <span>🔔 MEDNIVO • JUST NOW</span>
                <span>🔒 Confidential Alert</span>
              </div>
              <p className="text-white font-sans font-semibold">
                {prefs.lockScreenPrivacyMasking
                  ? 'MedNivo: Your reserved medicine package is verified and ready for pickup at Apollo Pharmacy.'
                  : 'MedNivo: Augmentin 625 Duo (Strip of 10) is verified and ready for pickup at Apollo Pharmacy.'}
              </p>
              <div className="text-[10px] text-emerald-400 font-sans flex items-center space-x-1">
                <ShieldCheck className="w-3 h-3" />
                <span>Zero medical condition or drug salt exposed to bystanders</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Category Pills */}
      <div className="px-4 pb-2 flex items-center space-x-2 overflow-x-auto no-scrollbar">
        {categories.map(cat => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
              selectedCategory === cat.id
                ? 'bg-brand text-white shadow-xs'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-brand/40'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Notifications List */}
      <div className="p-4 space-y-3 flex-1">
        {filteredNotifications.length === 0 ? (
          <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800">
            <Bell className="w-8 h-8 text-slate-400 mx-auto mb-2 opacity-50" />
            <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">
              No notifications in this category
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              You are all caught up with your prescription alerts.
            </p>
          </div>
        ) : (
          filteredNotifications.map(item => (
            <div
              key={item.id}
              onClick={() => handleMarkRead(item.id)}
              className={`p-4 rounded-2xl transition-all border cursor-pointer ${
                item.read
                  ? 'bg-white dark:bg-[#0E1526] border-slate-200/80 dark:border-slate-800/80 opacity-90'
                  : 'bg-white dark:bg-slate-900 border-brand/40 shadow-xs ring-1 ring-brand/10'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-2">
                  <div className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800">
                    {getCategoryIcon(item.category)}
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {item.category.replace('_', ' ')}
                  </span>
                  {!item.read && (
                    <span className="w-2 h-2 rounded-full bg-brand" />
                  )}
                </div>

                <span className="text-[10px] text-slate-400 font-medium">
                  {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>

              <h3 className="text-xs font-bold text-slate-900 dark:text-white mt-2">
                {item.title}
              </h3>

              <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                {item.body}
              </p>

              {/* Source Verification Badge */}
              <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                <div className="flex items-center space-x-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate max-w-[220px]">{item.sourceVerification}</span>
                </div>

                {item.actionUrl && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (item.category === 'RESERVATION_UPDATE' && onNavigateToReservation) {
                        onNavigateToReservation(item.metadata?.reservationId);
                      } else if (item.category === 'STOCK_ALERT' && onNavigateToSearch) {
                        onNavigateToSearch('Metformin');
                      }
                    }}
                    className="text-[11px] font-bold text-brand dark:text-emerald-400 flex items-center space-x-1 hover:underline"
                  >
                    <span>View Detail</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Preferences Slide-over Modal */}
      {showPreferences && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-[#0E1526] rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center space-x-2">
                <Sliders className="w-4 h-4 text-brand" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Notification & Privacy Settings
                </h3>
              </div>
              <button
                onClick={() => setShowPreferences(false)}
                className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-emerald-400">
                      Lock-Screen Privacy Masking
                    </h4>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      Never show medicine or illness names on lock screen
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefs.lockScreenPrivacyMasking}
                    onChange={() => handleTogglePref('lockScreenPrivacyMasking')}
                    className="w-4 h-4 accent-emerald-500 rounded cursor-pointer"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-1">
                {[
                  { key: 'reservationUpdates', label: 'Reservation & Pickup Alerts', desc: 'Hold countdowns, pharmacist approvals, ready status' },
                  { key: 'stockAlerts', label: 'Monitored Medicine Stock', desc: 'Live alerts when previously out-of-stock items sync' },
                  { key: 'refillReminders', label: 'Course Refill Reminders', desc: 'Pre-reserve alerts 3 days prior to medicine depletion' },
                  { key: 'systemAnnouncements', label: 'CDSCO & Health Bulletins', desc: 'State drug authority recall and safety notifications' },
                ].map(item => (
                  <div key={item.key} className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800/60 last:border-0">
                    <div>
                      <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {item.label}
                      </h4>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        {item.desc}
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={(prefs as any)[item.key]}
                      onChange={() => handleTogglePref(item.key as any)}
                      className="w-4 h-4 accent-brand rounded cursor-pointer"
                    />
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={() => setShowPreferences(false)}
              className="mt-6 w-full py-3 rounded-xl bg-brand text-white text-xs font-bold shadow-md hover:bg-brand/90 transition"
            >
              Save Preferences
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
