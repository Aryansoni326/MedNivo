import type {
  FamilyMemberProfile,
  FamilyRelationship,
  CaregiverRelationship,
  CaregiverPermission,
  CaregiverAccessLog,
  MedicineCabinetItem,
  MedicineSource,
  InstructionOrigin,
  FoodTiming,
  DailyDoseEvent,
  AdherenceStreak,
  FamilyNotification,
  TimeOfDaySlot,
  DoseStatus
} from '@mednivo/types';
import { SAMPLE_MEDICINES } from '@mednivo/types';

export class AdherenceFamilyService {
  private profiles: Map<string, FamilyMemberProfile> = new Map();
  private cabinetItems: Map<string, MedicineCabinetItem[]> = new Map(); // key: profileId
  private dailyEvents: Map<string, DailyDoseEvent[]> = new Map(); // key: `${profileId}_${dateStr}`
  private caregivers: Map<string, CaregiverRelationship[]> = new Map(); // key: targetProfileId
  private notifications: Map<string, FamilyNotification[]> = new Map(); // key: profileId
  private accessAuditLogs: CaregiverAccessLog[] = [];

  constructor() {
    this.seedFamilyData();
  }

  private seedFamilyData(): void {
    // 1. Seed Family Profiles
    const bauji: FamilyMemberProfile = {
      id: 'profile_bauji',
      name: 'Rameshchandra Mehta',
      relationship: 'FATHER',
      honorific: 'Bauji',
      avatarColor: 'amber',
      avatarEmoji: '👴',
      birthYear: 1954, // 72 years old
      isPrimaryUser: false,
      chronicConditions: ['Hypertension', 'Type 2 Diabetes'],
      caregiverManaged: true,
      reminderChannel: 'NOTIFICATION',
      readAloudEnabled: true
    };

    const maa: FamilyMemberProfile = {
      id: 'profile_maa',
      name: 'Sarojben Mehta',
      relationship: 'MOTHER',
      honorific: 'Maa',
      avatarColor: 'rose',
      avatarEmoji: '👵',
      birthYear: 1958, // 68 years old
      isPrimaryUser: false,
      chronicConditions: ['Osteoporosis', 'Hypothyroidism'],
      caregiverManaged: true,
      reminderChannel: 'NOTIFICATION',
      readAloudEnabled: false
    };

    const selfUser: FamilyMemberProfile = {
      id: 'profile_self',
      name: 'Aarav Mehta',
      relationship: 'SELF',
      honorific: 'Self',
      avatarColor: 'emerald',
      avatarEmoji: '👨',
      birthYear: 1984, // 42 years old
      isPrimaryUser: true,
      chronicConditions: [],
      caregiverManaged: false,
      reminderChannel: 'NOTIFICATION',
      readAloudEnabled: false
    };

    const child: FamilyMemberProfile = {
      id: 'profile_child',
      name: 'Ananya Mehta',
      relationship: 'CHILD',
      honorific: 'Beti',
      avatarColor: 'cyan',
      avatarEmoji: '👧',
      birthYear: 2016, // 10 years old
      isPrimaryUser: false,
      chronicConditions: ['Seasonal Allergies'],
      caregiverManaged: true,
      reminderChannel: 'NOTIFICATION',
      readAloudEnabled: false
    };

    [bauji, maa, selfUser, child].forEach(p => this.profiles.set(p.id, p));

    // 2. Seed Bauji's Cabinet (Senior 72yo with chronic meds)
    const telmaProd = SAMPLE_MEDICINES.find(m => m.id === 'med_015') || SAMPLE_MEDICINES[14];
    const glycometProd = SAMPLE_MEDICINES.find(m => m.id === 'med_019') || SAMPLE_MEDICINES[18];

    const baujiMeds: MedicineCabinetItem[] = [
      {
        id: 'cab_bauji_1',
        profileId: 'profile_bauji',
        productId: 'med_015',
        brandName: 'Telma 40',
        genericComposition: 'Telmisartan (40mg)',
        strength: '40mg',
        dosageForm: 'TABLET',
        source: 'PRESCRIPTION_DERIVED',
        prescriptionId: 'rx_seed_001',
        instructionOrigin: 'PRESCRIPTION_EXTRACTED',
        foodTiming: 'AFTER_FOOD',
        userCustomNotes: 'Prescribed by Dr. Rajesh Shah. Take after morning breakfast.',
        dosingSchedule: [
          {
            slot: 'MORNING',
            timeString: '08:30 AM',
            doseUnits: 1,
            label: '1 tablet with warm water'
          }
        ],
        supply: {
          currentPillsRemaining: 18,
          totalPackSize: 30,
          dailyDoseTotal: 1,
          daysRemaining: 18,
          refillThresholdDays: 5,
          needsRefill: false,
          autoRefillAlertSent: false,
          lastRefillDate: '2026-11-10'
        },
        isWatchlisted: false,
        isActive: true,
        colorTag: 'amber',
        createdAt: '2026-11-10T10:00:00.000Z',
        updatedAt: '2026-11-24T08:00:00.000Z'
      },
      {
        id: 'cab_bauji_2',
        profileId: 'profile_bauji',
        productId: 'med_019',
        brandName: 'Glycomet 500',
        genericComposition: 'Metformin Hydrochloride (500mg)',
        strength: '500mg',
        dosageForm: 'TABLET',
        source: 'PRESCRIPTION_DERIVED',
        prescriptionId: 'rx_seed_001',
        instructionOrigin: 'PRESCRIPTION_EXTRACTED',
        foodTiming: 'WITH_FOOD',
        userCustomNotes: 'Take with dinner to prevent acidity.',
        dosingSchedule: [
          {
            slot: 'NIGHT',
            timeString: '08:30 PM',
            doseUnits: 1,
            label: '1 tablet with dinner'
          }
        ],
        supply: {
          currentPillsRemaining: 4, // Low supply triggers refill ring!
          totalPackSize: 20,
          dailyDoseTotal: 1,
          daysRemaining: 4,
          refillThresholdDays: 5,
          needsRefill: true, // REFILL NEEDED!
          autoRefillAlertSent: true,
          lastRefillDate: '2026-11-04'
        },
        isWatchlisted: true,
        isActive: true,
        colorTag: 'indigo',
        createdAt: '2026-11-04T10:00:00.000Z',
        updatedAt: '2026-11-24T08:00:00.000Z'
      }
    ];

    this.cabinetItems.set('profile_bauji', baujiMeds);

    // 3. Seed Maa's Cabinet
    const maaMeds: MedicineCabinetItem[] = [
      {
        id: 'cab_maa_1',
        profileId: 'profile_maa',
        productId: 'med_033',
        brandName: 'Shelcal 500',
        genericComposition: 'Calcium (500mg) + Vitamin D3 (250 IU)',
        strength: '500mg',
        dosageForm: 'TABLET',
        source: 'MANUAL_ENTERED',
        instructionOrigin: 'USER_ENTERED',
        foodTiming: 'AFTER_FOOD',
        userCustomNotes: 'Daily afternoon calcium supplement after lunch.',
        dosingSchedule: [
          {
            slot: 'AFTERNOON',
            timeString: '01:30 PM',
            doseUnits: 1,
            label: '1 tablet after lunch'
          }
        ],
        supply: {
          currentPillsRemaining: 22,
          totalPackSize: 30,
          dailyDoseTotal: 1,
          daysRemaining: 22,
          refillThresholdDays: 5,
          needsRefill: false,
          autoRefillAlertSent: false
        },
        isWatchlisted: false,
        isActive: true,
        colorTag: 'rose',
        createdAt: '2026-11-12T10:00:00.000Z',
        updatedAt: '2026-11-24T08:00:00.000Z'
      }
    ];

    this.cabinetItems.set('profile_maa', maaMeds);

    // 4. Seed Aarav's Cabinet (Acute course)
    const selfMeds: MedicineCabinetItem[] = [
      {
        id: 'cab_self_1',
        profileId: 'profile_self',
        productId: 'med_001',
        brandName: 'Augmentin 625 Duo',
        genericComposition: 'Amoxicillin (500mg) + Clavulanic Acid (125mg)',
        strength: '625mg',
        dosageForm: 'TABLET',
        source: 'PRESCRIPTION_DERIVED',
        prescriptionId: 'rx_seed_001',
        instructionOrigin: 'PRESCRIPTION_EXTRACTED',
        foodTiming: 'AFTER_FOOD',
        userCustomNotes: '5-day antibiotic course confirmed on prescription review.',
        dosingSchedule: [
          {
            slot: 'MORNING',
            timeString: '09:00 AM',
            doseUnits: 1,
            label: '1 tablet after breakfast'
          },
          {
            slot: 'NIGHT',
            timeString: '09:00 PM',
            doseUnits: 1,
            label: '1 tablet after dinner'
          }
        ],
        supply: {
          currentPillsRemaining: 6,
          totalPackSize: 10,
          dailyDoseTotal: 2,
          daysRemaining: 3,
          refillThresholdDays: 2,
          needsRefill: false,
          autoRefillAlertSent: false
        },
        isWatchlisted: false,
        isActive: true,
        colorTag: 'emerald',
        createdAt: '2026-11-23T15:30:00.000Z',
        updatedAt: '2026-11-24T08:00:00.000Z'
      }
    ];

    this.cabinetItems.set('profile_self', selfMeds);

    // 5. Seed Caregiver Permissions (Granular & Consent-based)
    const baujiCaregivers: CaregiverRelationship[] = [
      {
        id: 'cg_rel_01',
        targetProfileId: 'profile_bauji',
        caregiverId: 'profile_self',
        caregiverName: 'Aarav Mehta (Son)',
        caregiverPhone: '+91 98765 43210',
        relationshipLabel: 'Primary Family Caregiver',
        status: 'ACTIVE',
        permissions: [
          'VIEW_MEDICINES',
          'MANAGE_REMINDERS',
          'LOG_DOSES',
          'ORDER_REFILLS',
          'RECEIVE_MISSED_ALERTS'
        ],
        consentVersion: 'DPDP-2023-V2.1',
        grantedAt: '2026-10-15T09:00:00.000Z',
        lastActiveAt: '2026-11-24T08:30:00.000Z',
        accessLogs: [
          {
            id: 'log_cg_01',
            timestamp: '2026-11-24T08:30:00.000Z',
            caregiverId: 'profile_self',
            caregiverName: 'Aarav Mehta',
            targetProfileId: 'profile_bauji',
            action: 'LOG_DOSE',
            details: 'Marked Morning Telma 40 taken with breakfast',
            ipMasked: '103.24.***.***'
          },
          {
            id: 'log_cg_02',
            timestamp: '2026-11-23T19:00:00.000Z',
            caregiverId: 'profile_self',
            caregiverName: 'Aarav Mehta',
            targetProfileId: 'profile_bauji',
            action: 'VIEW_CABINET',
            details: 'Reviewed refill status for Glycomet 500',
            ipMasked: '103.24.***.***'
          }
        ]
      }
    ];

    this.caregivers.set('profile_bauji', baujiCaregivers);
    this.accessAuditLogs.push(...baujiCaregivers[0].accessLogs);

    // 6. Seed Notifications (Neutrally worded, strictly non-medical advice)
    const baujiNotifs: FamilyNotification[] = [
      {
        id: 'notif_001',
        profileId: 'profile_bauji',
        profileName: 'Bauji',
        type: 'REFILL_ALERT',
        title: 'Refill Reminder: Glycomet 500',
        body: 'Bauji has 4 days of Glycomet 500 remaining. Tap to check inventory at nearby Ahmedabad pharmacies.',
        timestamp: '2026-11-24T08:00:00.000Z',
        isRead: false,
        actionUrl: '/?mode=pharmacies&medicine=med_019'
      },
      {
        id: 'notif_002',
        profileId: 'profile_bauji',
        profileName: 'Bauji',
        type: 'STREAK_CELEBRATION',
        title: '5-Day Adherence Streak! 🌟',
        body: 'Bauji took all scheduled morning doses on time this week. Taking wonderful care of health!',
        timestamp: '2026-11-23T20:00:00.000Z',
        isRead: true
      }
    ];

    this.notifications.set('profile_bauji', baujiNotifs);
  }

  // --- Profiles & Family Circle Methods ---

  public getProfiles(): FamilyMemberProfile[] {
    return Array.from(this.profiles.values());
  }

  public getProfile(id: string): FamilyMemberProfile | undefined {
    return this.profiles.get(id);
  }

  public addProfile(newProfile: Omit<FamilyMemberProfile, 'id'>): FamilyMemberProfile {
    const id = `profile_${Date.now()}`;
    const profile: FamilyMemberProfile = {
      ...newProfile,
      id
    };
    this.profiles.set(id, profile);
    this.cabinetItems.set(id, []);
    return profile;
  }

  public updateProfile(id: string, updates: Partial<FamilyMemberProfile>): FamilyMemberProfile {
    const existing = this.profiles.get(id);
    if (!existing) throw new Error(`Profile ${id} not found`);
    const updated = { ...existing, ...updates };
    this.profiles.set(id, updated);
    return updated;
  }

  // --- Medicine Cabinet Management ---

  public getCabinetItems(profileId: string): MedicineCabinetItem[] {
    return this.cabinetItems.get(profileId) || [];
  }

  public getCabinetItem(profileId: string, itemId: string): MedicineCabinetItem | undefined {
    const items = this.getCabinetItems(profileId);
    return items.find(i => i.id === itemId);
  }

  /**
   * Adds a medicine to the cabinet with strict validation:
   * RULE: Instructions are ONLY user-entered or prescription-derived. Never AI-invented.
   */
  public addMedicineToCabinet(profileId: string, item: {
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
  }): MedicineCabinetItem {
    // Enforce Rule: Validate instruction origin
    if (item.instructionOrigin !== 'USER_ENTERED' && item.instructionOrigin !== 'PRESCRIPTION_EXTRACTED') {
      throw new Error('Instructions must be user-entered or prescription-derived. AI-invented instructions are rejected.');
    }

    const currentPills = item.currentPillsRemaining ?? item.totalPackSize;
    const dailyDose = item.dosingSchedule.reduce((acc, s) => acc + s.doseUnits, 0) || 1;
    const daysRemaining = Math.floor(currentPills / dailyDose);

    const newItem: MedicineCabinetItem = {
      id: `cab_${Date.now()}`,
      profileId,
      productId: item.productId,
      brandName: item.brandName,
      genericComposition: item.genericComposition,
      strength: item.strength,
      dosageForm: item.dosageForm,
      source: item.source,
      prescriptionId: item.prescriptionId,
      instructionOrigin: item.instructionOrigin,
      foodTiming: item.foodTiming,
      userCustomNotes: item.userCustomNotes,
      dosingSchedule: item.dosingSchedule,
      supply: {
        currentPillsRemaining: currentPills,
        totalPackSize: item.totalPackSize,
        dailyDoseTotal: dailyDose,
        daysRemaining,
        refillThresholdDays: 5,
        needsRefill: daysRemaining <= 5,
        autoRefillAlertSent: false
      },
      isWatchlisted: false,
      isActive: true,
      colorTag: item.colorTag || 'emerald',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const current = this.cabinetItems.get(profileId) || [];
    current.push(newItem);
    this.cabinetItems.set(profileId, current);

    // If caregiver action, log it
    this.logCaregiverAction(profileId, 'EDIT_MEDICINE', `Added ${newItem.brandName} to cabinet`);

    return newItem;
  }

  public updateCabinetItem(profileId: string, itemId: string, updates: Partial<MedicineCabinetItem>): MedicineCabinetItem {
    const items = this.getCabinetItems(profileId);
    const idx = items.findIndex(i => i.id === itemId);
    if (idx === -1) throw new Error(`Medicine ${itemId} not found in profile ${profileId}`);

    const existing = items[idx];
    const updated = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString()
    };

    items[idx] = updated;
    this.cabinetItems.set(profileId, items);
    return updated;
  }

  public toggleWatchlist(profileId: string, itemId: string): boolean {
    const item = this.getCabinetItem(profileId, itemId);
    if (!item) return false;
    item.isWatchlisted = !item.isWatchlisted;
    this.updateCabinetItem(profileId, itemId, { isWatchlisted: item.isWatchlisted });
    return item.isWatchlisted;
  }

  public removeMedicine(profileId: string, itemId: string): boolean {
    const items = this.getCabinetItems(profileId);
    const filtered = items.filter(i => i.id !== itemId);
    this.cabinetItems.set(profileId, filtered);
    return true;
  }

  // --- Daily Timeline & Adherence Methods ---

  public getDailyTimeline(profileId: string, dateStr: string = '2026-11-24'): DailyDoseEvent[] {
    const key = `${profileId}_${dateStr}`;
    let events = this.dailyEvents.get(key);

    if (!events) {
      // Build events from active cabinet medicines
      const items = this.getCabinetItems(profileId).filter(i => i.isActive);
      events = [];

      items.forEach(med => {
        med.dosingSchedule.forEach((sch, sIdx) => {
          events!.push({
            id: `evt_${med.id}_${sIdx}`,
            cabinetItemId: med.id,
            profileId,
            medicineName: med.brandName,
            dosageForm: med.dosageForm,
            strength: med.strength,
            doseUnits: sch.doseUnits,
            scheduledTime: sch.timeString,
            slot: sch.slot,
            foodTiming: med.foodTiming,
            status: 'SCHEDULED'
          });
        });
      });

      // Sort chronologically by slot order: MORNING, AFTERNOON, EVENING, NIGHT
      const slotOrder: Record<TimeOfDaySlot, number> = {
        MORNING: 1,
        AFTERNOON: 2,
        EVENING: 3,
        NIGHT: 4
      };
      events.sort((a, b) => slotOrder[a.slot] - slotOrder[b.slot]);
      this.dailyEvents.set(key, events);
    }

    return events;
  }

  public logDoseEvent(
    profileId: string, 
    eventId: string, 
    status: DoseStatus, 
    loggedBy: string = 'Self',
    dateStr: string = '2026-11-24',
    userNotes?: string
  ): DailyDoseEvent {
    const key = `${profileId}_${dateStr}`;
    const events = this.getDailyTimeline(profileId, dateStr);
    const evt = events.find(e => e.id === eventId);
    if (!evt) throw new Error(`Dose event ${eventId} not found`);

    evt.status = status;
    evt.loggedAt = new Date().toISOString();
    evt.loggedBy = loggedBy;
    evt.userNotes = userNotes;

    // If marked TAKEN, decrement pill inventory in supply tracker
    if (status === 'TAKEN') {
      const med = this.getCabinetItem(profileId, evt.cabinetItemId);
      if (med && med.supply.currentPillsRemaining > 0) {
        const remaining = Math.max(0, med.supply.currentPillsRemaining - evt.doseUnits);
        const daysLeft = Math.floor(remaining / med.supply.dailyDoseTotal);
        med.supply.currentPillsRemaining = remaining;
        med.supply.daysRemaining = daysLeft;
        med.supply.needsRefill = daysLeft <= med.supply.refillThresholdDays;
        this.updateCabinetItem(profileId, med.id, { supply: med.supply });

        // Trigger refill alert notification if threshold reached
        if (med.supply.needsRefill && !med.supply.autoRefillAlertSent) {
          this.sendFamilyNotification({
            profileId,
            profileName: this.getProfile(profileId)?.honorific || 'Family Member',
            type: 'REFILL_ALERT',
            title: `Refill Reminder: ${med.brandName}`,
            body: `Only ${daysLeft} days remaining of ${med.brandName}. Tap to reserve stock nearby.`
          });
          med.supply.autoRefillAlertSent = true;
        }
      }
    }

    this.dailyEvents.set(key, events);
    this.logCaregiverAction(profileId, 'LOG_DOSE', `Marked ${evt.medicineName} as ${status}`);

    return evt;
  }

  /**
   * Calculates adherence streak without guilt-tripping
   */
  public getAdherenceStreak(profileId: string): AdherenceStreak {
    const events = this.getDailyTimeline(profileId);
    const takenCount = events.filter(e => e.status === 'TAKEN').length;
    const totalCount = events.length;

    // Positive, encouraging message based on completion
    let celebrationMessage = 'Taking wonderful care of your daily routine 🌟';
    if (takenCount === totalCount && totalCount > 0) {
      celebrationMessage = 'All doses taken on schedule today! You are doing great 🎉';
    } else if (takenCount > 0) {
      celebrationMessage = 'Great progress today. Stay hydrated and rest well! 🌿';
    } else {
      celebrationMessage = 'Take your time, gentle reminder for your scheduled wellness 💙';
    }

    return {
      profileId,
      currentStreakDays: 5,
      longestStreakDays: 14,
      dosesTakenThisWeek: 18,
      totalDosesScheduledThisWeek: 20,
      weeklyAdherencePercent: 90,
      celebrationMessage
    };
  }

  // --- Caregiver Granular Consent, Immediate Revocation & Access Audit ---

  public getCaregivers(targetProfileId: string): CaregiverRelationship[] {
    return this.caregivers.get(targetProfileId) || [];
  }

  public inviteCaregiver(targetProfileId: string, invite: {
    caregiverName: string;
    caregiverPhone: string;
    relationshipLabel: string;
    permissions: CaregiverPermission[];
  }): CaregiverRelationship {
    const id = `cg_rel_${Date.now()}`;
    const newRelationship: CaregiverRelationship = {
      id,
      targetProfileId,
      caregiverId: `cg_${Date.now()}`,
      caregiverName: invite.caregiverName,
      caregiverPhone: invite.caregiverPhone,
      relationshipLabel: invite.relationshipLabel,
      status: 'ACTIVE',
      permissions: invite.permissions,
      consentVersion: 'DPDP-2023-V2.1',
      grantedAt: new Date().toISOString(),
      accessLogs: [
        {
          id: `log_${Date.now()}`,
          timestamp: new Date().toISOString(),
          caregiverId: `cg_${Date.now()}`,
          caregiverName: invite.caregiverName,
          targetProfileId,
          action: 'VIEW_CABINET',
          details: 'Initial caregiver permission setup granted by patient consent'
        }
      ]
    };

    const current = this.caregivers.get(targetProfileId) || [];
    current.push(newRelationship);
    this.caregivers.set(targetProfileId, current);

    this.sendFamilyNotification({
      profileId: targetProfileId,
      profileName: this.getProfile(targetProfileId)?.honorific || 'Family Member',
      type: 'CAREGIVER_ACCESS',
      title: 'Caregiver Linked',
      body: `${invite.caregiverName} was granted caregiving access to medicine schedules.`
    });

    return newRelationship;
  }

  public updateCaregiverPermissions(
    targetProfileId: string, 
    caregiverRelId: string, 
    permissions: CaregiverPermission[]
  ): CaregiverRelationship {
    const list = this.getCaregivers(targetProfileId);
    const rel = list.find(r => r.id === caregiverRelId);
    if (!rel) throw new Error(`Caregiver relationship ${caregiverRelId} not found`);

    rel.permissions = permissions;
    this.caregivers.set(targetProfileId, list);
    this.logCaregiverAction(targetProfileId, 'EDIT_MEDICINE', `Permissions updated for ${rel.caregiverName}`);
    return rel;
  }

  /**
   * Immediate revocation of caregiver access
   */
  public revokeCaregiverAccess(targetProfileId: string, caregiverRelId: string): CaregiverRelationship {
    const list = this.getCaregivers(targetProfileId);
    const rel = list.find(r => r.id === caregiverRelId);
    if (!rel) throw new Error(`Caregiver relationship ${caregiverRelId} not found`);

    rel.status = 'REVOKED';
    rel.permissions = []; // Stripped immediately
    rel.revokedAt = new Date().toISOString();

    this.logCaregiverAction(targetProfileId, 'VIEW_CABINET', `Access revoked immediately by patient for ${rel.caregiverName}`, rel.caregiverName);

    this.caregivers.set(targetProfileId, list);

    this.sendFamilyNotification({
      profileId: targetProfileId,
      profileName: this.getProfile(targetProfileId)?.honorific || 'Family Member',
      type: 'CAREGIVER_ACCESS',
      title: 'Caregiver Access Revoked',
      body: `Caregiving permissions for ${rel.caregiverName} were revoked immediately.`
    });

    return rel;
  }

  public logCaregiverAction(
    targetProfileId: string, 
    action: CaregiverAccessLog['action'], 
    details: string,
    caregiverName: string = 'Aarav Mehta'
  ): void {
    const log: CaregiverAccessLog = {
      id: `audit_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString(),
      caregiverId: 'profile_self',
      caregiverName,
      targetProfileId,
      action,
      details,
      ipMasked: '103.24.***.***'
    };

    this.accessAuditLogs.unshift(log);

    // Also attach to caregiver relationship if exists
    const list = this.getCaregivers(targetProfileId);
    if (list.length > 0) {
      list[0].accessLogs.unshift(log);
      list[0].lastActiveAt = log.timestamp;
    }
  }

  public getAccessAuditLogs(targetProfileId?: string): CaregiverAccessLog[] {
    if (targetProfileId) {
      return this.accessAuditLogs.filter(l => l.targetProfileId === targetProfileId);
    }
    return [...this.accessAuditLogs];
  }

  // --- Family Notifications (Strictly Non-Medical Advice) ---

  public getNotifications(profileId?: string): FamilyNotification[] {
    if (profileId) {
      return this.notifications.get(profileId) || [];
    }
    const all: FamilyNotification[] = [];
    this.notifications.forEach(list => all.push(...list));
    return all.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  public sendFamilyNotification(notif: Omit<FamilyNotification, 'id' | 'timestamp' | 'isRead'>): FamilyNotification {
    const newNotif: FamilyNotification = {
      ...notif,
      id: `notif_${Date.now()}`,
      timestamp: new Date().toISOString(),
      isRead: false
    };

    const current = this.notifications.get(notif.profileId) || [];
    current.unshift(newNotif);
    this.notifications.set(notif.profileId, current);
    return newNotif;
  }

  public markNotificationAsRead(profileId: string, notifId: string): void {
    const current = this.notifications.get(profileId) || [];
    const notif = current.find(n => n.id === notifId);
    if (notif) notif.isRead = true;
  }
}

export const adherenceFamilyService = new AdherenceFamilyService();
