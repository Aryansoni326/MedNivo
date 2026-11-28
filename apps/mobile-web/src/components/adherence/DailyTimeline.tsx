import React, { useState } from 'react';
import { 
  DailyDoseEvent, 
  DoseStatus, 
  TimeOfDaySlot, 
  AdherenceStreak 
} from '@mednivo/types';
import { 
  Sun, 
  CloudSun, 
  Sunset, 
  Moon, 
  CheckCircle2, 
  Clock, 
  Volume2, 
  VolumeX, 
  AlertCircle, 
  Sparkles, 
  Calendar, 
  Check, 
  RotateCcw,
  Coffee,
  Utensils
} from 'lucide-react';

interface DailyTimelineProps {
  events: DailyDoseEvent[];
  streak: AdherenceStreak;
  onLogDose: (eventId: string, status: DoseStatus, userNotes?: string) => void;
  seniorMode?: boolean;
}

export const DailyTimeline: React.FC<DailyTimelineProps> = ({
  events,
  streak,
  onLogDose,
  seniorMode = true
}) => {
  const [speakingText, setSpeakingText] = useState<string | null>(null);
  const [skipModalEventId, setSkipModalEventId] = useState<string | null>(null);
  const [skipReason, setSkipReason] = useState<string>('Advised by doctor to pause');

  // Time slot configurations
  const timeSlots: { key: TimeOfDaySlot; label: string; icon: React.ReactNode; color: string; timeRange: string }[] = [
    {
      key: 'MORNING',
      label: 'Morning (સવાર / सुबह)',
      icon: <Sun className="w-5 h-5 text-amber-400" />,
      color: 'border-amber-500/30 bg-amber-500/5',
      timeRange: '08:00 AM - 11:30 AM'
    },
    {
      key: 'AFTERNOON',
      label: 'Afternoon (બપોર / दोपहर)',
      icon: <CloudSun className="w-5 h-5 text-orange-400" />,
      color: 'border-orange-500/30 bg-orange-500/5',
      timeRange: '01:00 PM - 03:30 PM'
    },
    {
      key: 'EVENING',
      label: 'Evening (સાંજ / शाम)',
      icon: <Sunset className="w-5 h-5 text-rose-400" />,
      color: 'border-rose-500/30 bg-rose-500/5',
      timeRange: '06:00 PM - 08:00 PM'
    },
    {
      key: 'NIGHT',
      label: 'Night (રાત્રિ / रात)',
      icon: <Moon className="w-5 h-5 text-indigo-400" />,
      color: 'border-indigo-500/30 bg-indigo-500/5',
      timeRange: '08:30 PM - 10:30 PM'
    }
  ];

  // Senior Accessibility: Voice Read-Aloud for Scheduled Medicines
  const handleReadAloud = (text: string) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      if (speakingText) {
        window.speechSynthesis.cancel();
        setSpeakingText(null);
        return;
      }
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9; // Slightly slower, senior-friendly pacing
      utterance.onend = () => setSpeakingText(null);
      utterance.onerror = () => setSpeakingText(null);
      window.speechSynthesis.speak(utterance);
      setSpeakingText(text);
    } else {
      alert(`Voice Readout: "${text}"`);
    }
  };

  const handleConfirmSkip = () => {
    if (skipModalEventId) {
      onLogDose(skipModalEventId, 'SKIPPED', skipReason);
      setSkipModalEventId(null);
    }
  };

  return (
    <div className="space-y-6 text-slate-100 font-sans">
      {/* Warm Adherence Streak Banner without Guilt-Tripping */}
      <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-emerald-950/40 via-slate-900 to-amber-950/30 border border-emerald-500/30 shadow-lg flex items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 to-emerald-400 flex items-center justify-center text-slate-950 flex-shrink-0 shadow-md">
            <Sparkles className="w-6 h-6 stroke-[2.5]" />
          </div>
          <div className="space-y-0.5">
            <div className="flex items-center space-x-2">
              <span className="font-extrabold text-white text-base">
                {streak.currentStreakDays}-Day Wellness Streak!
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                {streak.weeklyAdherencePercent}% This Week
              </span>
            </div>
            <p className="text-xs text-slate-300">
              {streak.celebrationMessage}
            </p>
          </div>
        </div>

        {/* Global Voice Readout Button */}
        <button
          onClick={() => {
            const summary = events
              .map(e => `${e.medicineName}, ${e.doseUnits} tablet at ${e.scheduledTime}`)
              .join('. ');
            handleReadAloud(`Today's medicine schedule: ${summary}`);
          }}
          className={`p-3 rounded-2xl border transition-all flex items-center space-x-2 text-xs font-bold ${
            speakingText 
              ? 'bg-amber-400 text-slate-950 border-amber-300 animate-pulse' 
              : 'bg-slate-800 text-slate-200 border-white/10 hover:bg-slate-700'
          }`}
          title="Read Schedule Out Loud"
          style={{ minHeight: '48px', minWidth: '48px' }} // 70yo friendly
        >
          {speakingText ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5 text-emerald-400" />}
          <span className="hidden sm:inline">{speakingText ? 'Stop' : 'Read Aloud'}</span>
        </button>
      </div>

      {/* Daily Time Bands (Morning -> Afternoon -> Evening -> Night) */}
      <div className="space-y-4">
        {timeSlots.map(slot => {
          const slotEvents = events.filter(e => e.slot === slot.key);
          if (slotEvents.length === 0) return null;

          return (
            <div 
              key={slot.key}
              className={`rounded-3xl border p-4 sm:p-5 transition-all space-y-3.5 ${slot.color}`}
            >
              {/* Slot Header */}
              <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                <div className="flex items-center space-x-2.5">
                  <div className="p-2 rounded-xl bg-slate-950/60 border border-white/10">
                    {slot.icon}
                  </div>
                  <div>
                    <h3 className="font-extrabold text-white text-base tracking-tight">
                      {slot.label}
                    </h3>
                    <span className="text-xs text-slate-400 font-mono">
                      {slot.timeRange}
                    </span>
                  </div>
                </div>

                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-900/80 border border-white/10 text-slate-300 font-mono">
                  {slotEvents.filter(e => e.status === 'TAKEN').length}/{slotEvents.length} Taken
                </span>
              </div>

              {/* Medication Cards inside this Slot */}
              <div className="space-y-3">
                {slotEvents.map(evt => {
                  const isTaken = evt.status === 'TAKEN';
                  const isSkipped = evt.status === 'SKIPPED';
                  const isSnoozed = evt.status === 'SNOOZED';

                  return (
                    <div
                      key={evt.id}
                      className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                        isTaken
                          ? 'bg-emerald-950/30 border-emerald-500/50 shadow-md'
                          : isSkipped
                            ? 'bg-slate-900/40 border-white/5 opacity-70'
                            : 'bg-slate-900/90 border-white/15 shadow-lg'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        {/* Medicine Details - Large high-contrast typography for seniors */}
                        <div className="space-y-1.5">
                          <div className="flex items-center space-x-2">
                            <h4 className="text-lg sm:text-xl font-black text-white tracking-tight">
                              {evt.medicineName}
                            </h4>
                            <span className="px-2 py-0.5 rounded-lg text-xs font-mono font-bold bg-slate-800 text-cyan-300 border border-white/10">
                              {evt.strength}
                            </span>
                          </div>

                          {/* Food Instructions - Strictly prescription-derived or user-entered */}
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="px-2.5 py-1 rounded-full font-bold bg-slate-950 text-slate-200 border border-white/10 flex items-center space-x-1">
                              <Clock className="w-3.5 h-3.5 text-amber-400" />
                              <span>{evt.scheduledTime}</span>
                            </span>

                            <span className="px-2.5 py-1 rounded-full font-bold bg-slate-950 text-emerald-300 border border-white/10 flex items-center space-x-1">
                              <Utensils className="w-3.5 h-3.5 text-emerald-400" />
                              <span>
                                {evt.foodTiming === 'AFTER_FOOD' ? 'After Meal (જમ્યા પછી / भोजन के बाद)' :
                                 evt.foodTiming === 'BEFORE_FOOD' ? 'Before Meal (જમ્યા પહેલા / भोजन से पहले)' :
                                 evt.foodTiming === 'WITH_FOOD' ? 'With Food (જમવાની સાથે)' : 'Empty Stomach'}
                              </span>
                            </span>

                            <span className="text-slate-400 font-medium">
                              {evt.doseUnits} {evt.dosageForm.toLowerCase()}
                            </span>
                          </div>

                          {evt.userNotes && (
                            <p className="text-xs text-amber-200/90 italic pt-0.5">
                              Note: {evt.userNotes}
                            </p>
                          )}
                        </div>

                        {/* Dose Actions - Large 56px touch targets for senior hands */}
                        <div className="flex items-center space-x-2 pt-1 sm:pt-0">
                          {isTaken ? (
                            <div className="flex items-center space-x-2">
                              <div className="px-4 py-3 rounded-2xl bg-emerald-500/20 border border-emerald-400 text-emerald-300 font-black text-sm flex items-center space-x-2 shadow-inner">
                                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                                <span>Taken at {evt.loggedAt ? new Date(evt.loggedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : 'Scheduled'}</span>
                              </div>

                              <button
                                onClick={() => onLogDose(evt.id, 'SCHEDULED')}
                                className="p-3 rounded-2xl bg-slate-800 text-slate-400 hover:text-white border border-white/10"
                                title="Undo / Reset"
                                style={{ minHeight: '48px', minWidth: '48px' }}
                              >
                                <RotateCcw className="w-4 h-4" />
                              </button>
                            </div>
                          ) : isSkipped ? (
                            <div className="flex items-center space-x-2">
                              <span className="text-xs text-slate-400 italic">
                                Skipped: {evt.userNotes || 'Doctor advised pause'}
                              </span>
                              <button
                                onClick={() => onLogDose(evt.id, 'SCHEDULED')}
                                className="px-3 py-2 rounded-xl bg-slate-800 text-xs text-slate-300 hover:text-white"
                              >
                                Undo
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center space-x-2 w-full sm:w-auto">
                              {/* Primary TAKEN Button */}
                              <button
                                onClick={() => onLogDose(evt.id, 'TAKEN', 'Self-administered')}
                                className="flex-1 sm:flex-initial px-6 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-black text-sm shadow-xl shadow-emerald-500/25 active:scale-95 transition-all flex items-center justify-center space-x-2"
                                style={{ minHeight: '56px', minWidth: '120px' }} // Large senior target
                              >
                                <Check className="w-5 h-5 stroke-[3]" />
                                <span>Mark Taken</span>
                              </button>

                              {/* Snooze Button */}
                              <button
                                onClick={() => onLogDose(evt.id, 'SNOOZED', 'Remind in 15 mins')}
                                className="px-3 py-3 rounded-2xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 font-bold text-xs border border-white/10"
                                title="Snooze 15 minutes"
                                style={{ minHeight: '56px', minWidth: '48px' }}
                              >
                                <span>+15m</span>
                              </button>

                              {/* Skip Button (Empathetic) */}
                              <button
                                onClick={() => setSkipModalEventId(evt.id)}
                                className="px-3 py-3 rounded-2xl bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-rose-300 text-xs font-semibold border border-white/10"
                                title="Skip Dose"
                                style={{ minHeight: '56px', minWidth: '48px' }}
                              >
                                <span>Skip</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Empathetic Skip Modal (Never Guilt-Tripping) */}
      {skipModalEventId && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-white/10 rounded-3xl max-w-md w-full p-6 text-slate-100 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center mx-auto">
              <Calendar className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-lg font-bold text-white">Pause this dose?</h3>
              <p className="text-xs text-slate-400">
                It's completely okay. We'll keep your schedule gentle and ready for next time.
              </p>
            </div>

            <div className="space-y-2 text-xs">
              <label className="text-[11px] text-slate-400">Reason for records (optional):</label>
              <select
                value={skipReason}
                onChange={(e) => setSkipReason(e.target.value)}
                className="w-full p-3 rounded-xl bg-slate-950 border border-white/10 text-white font-medium outline-none"
              >
                <option value="Advised by doctor to pause">Advised by doctor to pause</option>
                <option value="Felt unwell or nauseous">Felt unwell or nauseous</option>
                <option value="Currently travelling">Currently travelling</option>
                <option value="Forgot before meal">Forgot before meal</option>
                <option value="Medicine out of stock">Medicine out of stock</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                onClick={() => setSkipModalEventId(null)}
                className="py-3 rounded-xl bg-slate-800 text-slate-300 font-semibold text-xs"
              >
                Keep Dose
              </button>
              <button
                onClick={handleConfirmSkip}
                className="py-3 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs hover:bg-amber-400"
              >
                Confirm Skip
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
