/**
 * MedNivo Adherence, Medicine Cabinet, Family Caregiver & Notifications Domain Models
 * Modules 8 & 9: My Medicines, Reminders, Refill Ring, Granular Caregiver Consent,
 * Family Profiles & Senior-Accessible Timeline.
 */

import type { MedicineProduct } from './medicine.ts';

export type FamilyRelationship = 
  | 'SELF'
  | 'FATHER'
  | 'MOTHER'
  | 'SPOUSE'
  | 'CHILD'
  | 'GRANDPARENT'
  | 'OTHER';

export interface FamilyMemberProfile {
  id: string;
  name: string;
  relationship: FamilyRelationship;
  honorific?: string; // e.g. "Bauji", "Maa", "Bapu"
  avatarColor: string; // e.g. "amber", "emerald", "indigo", "rose", "cyan"
  avatarEmoji: string; // e.g. "👴", "👵", "👨", "👩", "👶"
  birthYear: number;
  isPrimaryUser: boolean;
  chronicConditions: string[];
  caregiverManaged: boolean;
  reminderChannel: 'NOTIFICATION' | 'SMS' | 'WHATSAPP' | 'VOICE_CALL';
  readAloudEnabled: boolean;
}

export type CaregiverPermission = 
  | 'VIEW_MEDICINES'
  | 'MANAGE_REMINDERS'
  | 'LOG_DOSES'
  | 'ORDER_REFILLS'
  | 'RECEIVE_MISSED_ALERTS';

export interface CaregiverAccessLog {
  id: string;
  timestamp: string;
  caregiverId: string;
  caregiverName: string;
  targetProfileId: string;
  action: 'VIEW_CABINET' | 'EDIT_MEDICINE' | 'LOG_DOSE' | 'TRIGGER_REFILL' | 'EXPORT_DATA';
  details: string;
  ipMasked?: string;
}

export interface CaregiverRelationship {
  id: string;
  targetProfileId: string;
  caregiverId: string;
  caregiverName: string;
  caregiverPhone: string;
  relationshipLabel: string; // e.g. "Elder Son", "Daughter-in-law", "Family Nurse"
  status: 'PENDING_INVITE' | 'ACTIVE' | 'REVOKED';
  permissions: CaregiverPermission[];
  consentVersion: string;
  grantedAt: string;
  revokedAt?: string;
  lastActiveAt?: string;
  accessLogs: CaregiverAccessLog[];
}

export type MedicineSource = 
  | 'PRESCRIPTION_DERIVED'
  | 'SEARCH_ADDED'
  | 'SCAN_ADDED'
  | 'MANUAL_ENTERED';

export type InstructionOrigin = 
  | 'USER_ENTERED'
  | 'PRESCRIPTION_EXTRACTED';

export type FoodTiming = 
  | 'BEFORE_FOOD' 
  | 'AFTER_FOOD' 
  | 'WITH_FOOD' 
  | 'EMPTY_STOMACH' 
  | 'NO_RESTRICTION';

export type TimeOfDaySlot = 
  | 'MORNING'
  | 'AFTERNOON'
  | 'EVENING'
  | 'NIGHT';

export interface DoseTimeSetting {
  slot: TimeOfDaySlot;
  timeString: string; // e.g. "08:30 AM"
  doseUnits: number; // e.g. 1
  label: string;
}

export interface SupplyTracking {
  currentPillsRemaining: number;
  totalPackSize: number;
  dailyDoseTotal: number;
  daysRemaining: number;
  refillThresholdDays: number; // e.g. 5 days
  needsRefill: boolean;
  autoRefillAlertSent: boolean;
  lastRefillDate?: string;
}

export interface MedicineCabinetItem {
  id: string;
  profileId: string;
  productId?: string;
  brandName: string;
  genericComposition: string;
  strength: string;
  dosageForm: string;
  source: MedicineSource;
  prescriptionId?: string;
  // STRICT RULE: Instructions are only user-entered or prescription-derived. Never AI-invented.
  instructionOrigin: InstructionOrigin;
  foodTiming: FoodTiming;
  userCustomNotes?: string;
  dosingSchedule: DoseTimeSetting[];
  supply: SupplyTracking;
  isWatchlisted: boolean;
  isActive: boolean;
  colorTag: string;
  createdAt: string;
  updatedAt: string;
}

export type DoseStatus = 
  | 'SCHEDULED'
  | 'TAKEN'
  | 'SKIPPED'
  | 'SNOOZED';

export interface DailyDoseEvent {
  id: string;
  cabinetItemId: string;
  profileId: string;
  medicineName: string;
  dosageForm: string;
  strength: string;
  doseUnits: number;
  scheduledTime: string;
  slot: TimeOfDaySlot;
  foodTiming: FoodTiming;
  status: DoseStatus;
  loggedAt?: string;
  loggedBy?: string; // e.g. "Bauji (Self)" or "Dev (Caregiver)"
  snoozedUntil?: string;
  skippedReason?: string;
  userNotes?: string;
}

export interface AdherenceStreak {
  profileId: string;
  currentStreakDays: number;
  longestStreakDays: number;
  dosesTakenThisWeek: number;
  totalDosesScheduledThisWeek: number;
  weeklyAdherencePercent: number;
  celebrationMessage: string; // Warm, encouraging, zero guilt-tripping
}

export type NotificationType = 
  | 'DOSE_REMINDER'
  | 'REFILL_ALERT'
  | 'CAREGIVER_ACCESS'
  | 'STREAK_CELEBRATION'
  | 'MISSED_DOSE_COURTESY';

export interface FamilyNotification {
  id: string;
  profileId: string;
  profileName: string;
  type: NotificationType;
  title: string;
  // STRICT RULE: Reminder text must not imply medical advice.
  body: string;
  timestamp: string;
  isRead: boolean;
  actionUrl?: string;
}
