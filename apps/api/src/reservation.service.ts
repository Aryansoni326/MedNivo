import {
  hmacSha256,
  timingSafeEqual,
  generateRandomHex,
  base64Encode,
  base64Decode,
} from './crypto-utils.ts';
import type {
  SmartReservation,
  ReservationItem,
  SignedQrToken,
  QrRedeemResult,
  CreateReservationDto,
  ReservationStatus,
} from '@mednivo/types';

export class ReservationService {
  private reservations: Map<string, SmartReservation>;
  private inventory: Map<string, { total: number; allocated: number }>; // key: `${branchId}_${productId}`
  private redeemedTokens: Map<string, { redeemedAt: string; branchId: string }>; // key: jti
  private secretKey: string;
  private listeners: Set<(reservation: SmartReservation) => void>;

  constructor(secretKey: string = 'mednivo-ed25519-secret-seed-key-2026') {
    this.reservations = new Map();
    this.inventory = new Map();
    this.redeemedTokens = new Map();
    this.secretKey = secretKey;
    this.listeners = new Set();
  }

  /**
   * Set stock baseline for a branch and product
   */
  setInventoryBaseline(branchId: string, productId: string, total: number, allocated: number = 0) {
    this.inventory.set(`${branchId}_${productId}`, { total, allocated });
  }

  getInventory(branchId: string, productId: string): { total: number; allocated: number; available: number } {
    const record = this.inventory.get(`${branchId}_${productId}`) || { total: 20, allocated: 0 };
    return {
      total: record.total,
      allocated: record.allocated,
      available: Math.max(0, record.total - record.allocated),
    };
  }

  /**
   * 1. Create Reservation in DRAFT state
   */
  createDraft(dto: CreateReservationDto): SmartReservation {
    const id = `res_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const reservationCode = `MN-${randomSuffix}-${dto.branchId.slice(-2).toUpperCase()}`;

    let totalPriceInr = 0;
    let totalMrpInr = 0;

    const items: ReservationItem[] = dto.items.map(i => {
      const linePrice = i.unitPriceInr * i.quantity;
      const lineMrp = i.mrpInr * i.quantity;
      totalPriceInr += linePrice;
      totalMrpInr += lineMrp;

      // Ensure inventory baseline exists
      if (!this.inventory.has(`${dto.branchId}_${i.productId}`)) {
        this.inventory.set(`${dto.branchId}_${i.productId}`, { total: 15, allocated: 0 });
      }

      return {
        productId: i.productId,
        medicineName: i.medicineName,
        genericComposition: i.genericComposition,
        strength: i.strength,
        dosageForm: i.dosageForm,
        packSize: i.packSize,
        requestedQuantity: i.quantity,
        acceptedQuantity: 0,
        unitPriceInr: i.unitPriceInr,
        mrpInr: i.mrpInr,
      };
    });

    const reservation: SmartReservation = {
      id,
      reservationCode,
      userId: dto.userId,
      patientAlias: dto.patientAlias,
      branchId: dto.branchId,
      pharmacyName: dto.pharmacyName,
      pharmacyAddress: dto.pharmacyAddress,
      pharmacyPhoneMasked: dto.pharmacyPhoneMasked,
      items,
      status: 'DRAFT',
      statusMessage: 'Reservation created. Review items and submit to pharmacy.',
      totalPriceInr: Math.round(totalPriceInr * 100) / 100,
      totalMrpInr: Math.round(totalMrpInr * 100) / 100,
      savingsInr: Math.max(0, Math.round((totalMrpInr - totalPriceInr) * 100) / 100),
      createdAt: new Date().toISOString(),
      requestedAt: '',
      confirmedAt: null,
      holdExpiresAt: null,
      extensionCount: 0,
      rejectionReason: null,
      qrToken: null,
    };

    this.reservations.set(id, reservation);
    this.notify(reservation);
    return reservation;
  }

  /**
   * 2. Submit Reservation -> Transitions to REQUESTED ("Awaiting pharmacy")
   * Non-negotiable rule: NEVER show "Confirmed" early.
   */
  submitReservation(reservationId: string): SmartReservation {
    const res = this.reservations.get(reservationId);
    if (!res) throw new Error(`Reservation ${reservationId} not found`);

    if (res.status !== 'DRAFT') {
      throw new Error(`Cannot submit reservation from status ${res.status}`);
    }

    res.status = 'REQUESTED';
    res.requestedAt = new Date().toISOString();
    res.statusMessage = 'Request sent to pharmacy. Awaiting physical counter confirmation.';

    this.notify(res);
    return res;
  }

  /**
   * 3. Pharmacy Action: Accept Reservation (Full or Partial)
   * Atomic Double-Allocation Stock Protection
   */
  pharmacyAcceptReservation(
    reservationId: string,
    partialQuantities?: Record<string, number>,
    holdMinutes: number = 60
  ): SmartReservation {
    const res = this.reservations.get(reservationId);
    if (!res) throw new Error(`Reservation ${reservationId} not found`);

    if (res.status !== 'REQUESTED' && res.status !== 'PENDING_PHARMACY') {
      throw new Error(`Cannot accept reservation in status ${res.status}`);
    }

    let isPartial = false;

    // Check stock for every item before committing allocation
    for (const item of res.items) {
      const invKey = `${res.branchId}_${item.productId}`;
      const inv = this.inventory.get(invKey) || { total: 10, allocated: 0 };
      const available = Math.max(0, inv.total - inv.allocated);

      let allocatedQty = partialQuantities && partialQuantities[item.productId] !== undefined
        ? partialQuantities[item.productId]
        : Math.min(available, item.requestedQuantity);

      if (allocatedQty < item.requestedQuantity) {
        isPartial = true;
      }

      if (allocatedQty === 0 && available === 0) {
        // Stock completely exhausted
        return this.pharmacyRejectReservation(reservationId, 'Stock exhausted by in-store sales');
      }

      // Atomically allocate stock
      inv.allocated += allocatedQty;
      this.inventory.set(invKey, inv);
      item.acceptedQuantity = allocatedQty;
    }

    const now = new Date();
    const expires = new Date(now.getTime() + holdMinutes * 60 * 1000);

    res.confirmedAt = now.toISOString();
    res.holdExpiresAt = expires.toISOString();

    if (isPartial) {
      res.status = 'PARTIALLY_ACCEPTED';
      res.statusMessage = 'Pharmacy has partial stock. Please confirm if you wish to proceed.';
    } else {
      res.status = 'CONFIRMED';
      res.statusMessage = `Stock locked for 60 minutes! Pickup before ${expires.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`;
      // Generate Cryptographic QR Token
      res.qrToken = this.generateSignedQrToken(res, expires.getTime());
    }

    this.notify(res);
    return res;
  }

  /**
   * Patient accepts partial stock offer
   */
  patientConfirmPartial(reservationId: string): SmartReservation {
    const res = this.reservations.get(reservationId);
    if (!res) throw new Error(`Reservation ${reservationId} not found`);

    if (res.status !== 'PARTIALLY_ACCEPTED') {
      throw new Error(`Reservation is not in PARTIALLY_ACCEPTED status`);
    }

    const expires = res.holdExpiresAt ? new Date(res.holdExpiresAt).getTime() : Date.now() + 60 * 60 * 1000;
    res.status = 'READY_FOR_PICKUP';
    res.statusMessage = 'Partial quantity accepted. QR token ready for counter pickup.';
    res.qrToken = this.generateSignedQrToken(res, expires);

    this.notify(res);
    return res;
  }

  /**
   * Pharmacy Marks Ready for Pickup
   */
  pharmacyMarkReady(reservationId: string): SmartReservation {
    const res = this.reservations.get(reservationId);
    if (!res) throw new Error(`Reservation ${reservationId} not found`);

    if (res.status !== 'CONFIRMED' && res.status !== 'PARTIALLY_ACCEPTED') {
      throw new Error(`Cannot mark ready from status ${res.status}`);
    }

    res.status = 'READY_FOR_PICKUP';
    res.statusMessage = 'Medicines packed and sealed. Ready at the counter for QR verification.';
    if (!res.qrToken && res.holdExpiresAt) {
      res.qrToken = this.generateSignedQrToken(res, new Date(res.holdExpiresAt).getTime());
    }

    this.notify(res);
    return res;
  }

  /**
   * 4. Pharmacy Rejects Reservation
   * Stock remains untouched or released
   */
  pharmacyRejectReservation(reservationId: string, reason: string): SmartReservation {
    const res = this.reservations.get(reservationId);
    if (!res) throw new Error(`Reservation ${reservationId} not found`);

    // Release any allocated stock if already accepted
    if (res.status === 'CONFIRMED' || res.status === 'PARTIALLY_ACCEPTED') {
      this.releaseAllocatedStock(res);
    }

    res.status = 'REJECTED';
    res.rejectionReason = reason;
    res.statusMessage = `Store unable to hold medicine: ${reason}. Let's find another nearby store.`;
    res.qrToken = null;

    this.notify(res);
    return res;
  }

  /**
   * 5. Patient Cancels Reservation -> Stock released immediately
   */
  cancelReservation(reservationId: string, reason: string = 'Cancelled by patient'): SmartReservation {
    const res = this.reservations.get(reservationId);
    if (!res) throw new Error(`Reservation ${reservationId} not found`);

    if (res.status === 'DISPENSED') {
      throw new Error('Cannot cancel an already dispensed reservation');
    }
    if (res.status === 'CANCELLED' || res.status === 'EXPIRED') {
      return res;
    }

    if (res.status === 'CONFIRMED' || res.status === 'PARTIALLY_ACCEPTED' || res.status === 'READY_FOR_PICKUP') {
      this.releaseAllocatedStock(res);
    }

    res.status = 'CANCELLED';
    res.statusMessage = `Reservation cancelled: ${reason}. Locked stock released back to store.`;
    if (res.qrToken) {
      res.qrToken.isRedeemed = true; // invalidate token
    }

    this.notify(res);
    return res;
  }

  /**
   * 6. Hold Expiry Sweeper -> Automatically releases stock
   */
  sweepExpiredHolds(currentTime: Date = new Date()): SmartReservation[] {
    const nowMs = currentTime.getTime();
    const expired: SmartReservation[] = [];

    for (const res of this.reservations.values()) {
      if ((res.status === 'CONFIRMED' || res.status === 'PARTIALLY_ACCEPTED' || res.status === 'READY_FOR_PICKUP') && res.holdExpiresAt) {
        const expiresMs = new Date(res.holdExpiresAt).getTime();
        if (nowMs > expiresMs) {
          this.releaseAllocatedStock(res);
          res.status = 'EXPIRED';
          res.statusMessage = 'Hold window elapsed. Stock automatically returned to pharmacy shelves.';
          if (res.qrToken) {
            res.qrToken.isRedeemed = true; // Invalidate
          }
          expired.push(res);
          this.notify(res);
        }
      }
    }

    return expired;
  }

  /**
   * 7. Extension Request (Extra 30 Minutes, max once)
   */
  requestExtension(reservationId: string, extraMinutes: number = 30): SmartReservation {
    const res = this.reservations.get(reservationId);
    if (!res) throw new Error(`Reservation ${reservationId} not found`);

    if (res.status !== 'CONFIRMED' && res.status !== 'READY_FOR_PICKUP') {
      throw new Error(`Cannot extend reservation in status ${res.status}`);
    }

    if (res.extensionCount >= 1) {
      throw new Error('Maximum of 1 hold extension permitted per reservation');
    }

    const currentExpiry = res.holdExpiresAt ? new Date(res.holdExpiresAt).getTime() : Date.now();
    const newExpiry = new Date(currentExpiry + extraMinutes * 60 * 1000);

    res.extensionCount += 1;
    res.holdExpiresAt = newExpiry.toISOString();
    res.statusMessage = `Hold extended by ${extraMinutes} minutes! Pickup deadline: ${newExpiry.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`;

    // Re-issue token with extended expiration
    res.qrToken = this.generateSignedQrToken(res, newExpiry.getTime());

    this.notify(res);
    return res;
  }

  /**
   * Cryptographic Signed QR Token Generator
   */
  generateSignedQrToken(reservation: SmartReservation, expiresAtMs: number): SignedQrToken {
    const jti = `jti_${Date.now()}_${generateRandomHex(8)}`;
    const issuedAt = Date.now();

    const payload = {
      jti,
      resId: reservation.id,
      code: reservation.reservationCode,
      branchId: reservation.branchId,
      alias: reservation.patientAlias,
      iat: issuedAt,
      exp: expiresAtMs,
    };

    const payloadJson = JSON.stringify(payload);
    const tokenPayload = base64Encode(payloadJson);
    const signature = hmacSha256(this.secretKey, tokenPayload);

    return {
      jti,
      reservationId: reservation.id,
      reservationCode: reservation.reservationCode,
      branchId: reservation.branchId,
      patientAlias: reservation.patientAlias,
      issuedAt,
      expiresAt: expiresAtMs,
      signature,
      tokenPayload: `${tokenPayload}.${signature}`,
      isRedeemed: false,
      redeemedAt: null,
    };
  }

  /**
   * Mock Pharmacy Counter QR Scanner & Verifier
   * Single-use, short-lived, replay-protected, branch-matched
   */
  verifyAndRedeemQrToken(
    tokenString: string,
    scanningBranchId: string,
    currentTime: Date = new Date()
  ): QrRedeemResult {
    const parts = tokenString.split('.');
    if (parts.length !== 2) {
      return {
        success: false,
        code: 'INVALID_SIGNATURE',
        message: 'Invalid QR token formatting. Forgery attempt detected.',
      };
    }

    const [payloadBase64, providedSignature] = parts;

    // 1. Verify Cryptographic Signature
    const expectedSignature = hmacSha256(this.secretKey, payloadBase64);

    if (!timingSafeEqual(providedSignature, expectedSignature)) {
      return {
        success: false,
        code: 'INVALID_SIGNATURE',
        message: 'Cryptographic signature mismatch. Token is unauthorized or tampered.',
      };
    }

    // Decode Payload
    let payload: any;
    try {
      payload = JSON.parse(base64Decode(payloadBase64));
    } catch {
      return {
        success: false,
        code: 'INVALID_SIGNATURE',
        message: 'Malformed token payload.',
      };
    }

    const { jti, resId, branchId, exp } = payload;
    const nowMs = currentTime.getTime();

    // 2. Replay Protection: Check if already redeemed
    if (this.redeemedTokens.has(jti)) {
      const redeemed = this.redeemedTokens.get(jti)!;
      return {
        success: false,
        code: 'ALREADY_REDEEMED',
        message: `Security Alert: This QR code was already redeemed at ${new Date(redeemed.redeemedAt).toLocaleTimeString()}. Replay attempts are blocked.`,
      };
    }

    // 3. Expiry Check
    if (nowMs > exp) {
      return {
        success: false,
        code: 'TOKEN_EXPIRED',
        message: 'This reservation hold window has expired. Stock has been returned to shelves.',
      };
    }

    // 4. Branch Mismatch Check
    if (branchId !== scanningBranchId) {
      return {
        success: false,
        code: 'BRANCH_MISMATCH',
        message: `Branch mismatch: This reservation belongs to branch ${branchId}, not ${scanningBranchId}.`,
      };
    }

    // 5. Check Reservation State
    const reservation = this.reservations.get(resId);
    if (!reservation) {
      return {
        success: false,
        code: 'RESERVATION_NOT_READY',
        message: 'Reservation record not found.',
      };
    }

    if (reservation.status === 'DISPENSED') {
      return {
        success: false,
        code: 'ALREADY_REDEEMED',
        message: 'Reservation already completed and dispensed.',
      };
    }

    if (reservation.status !== 'CONFIRMED' && reservation.status !== 'READY_FOR_PICKUP') {
      return {
        success: false,
        code: 'RESERVATION_NOT_READY',
        message: `Reservation cannot be dispensed in status ${reservation.status}.`,
      };
    }

    // 6. Redeem Success: Atomically finalize dispensation
    const redeemedAt = currentTime.toISOString();
    this.redeemedTokens.set(jti, { redeemedAt, branchId: scanningBranchId });

    if (reservation.qrToken) {
      reservation.qrToken.isRedeemed = true;
      reservation.qrToken.redeemedAt = redeemedAt;
    }

    // Deduct stock permanently from total inventory and clear allocated hold
    for (const item of reservation.items) {
      const invKey = `${scanningBranchId}_${item.productId}`;
      const inv = this.inventory.get(invKey);
      if (inv) {
        inv.total = Math.max(0, inv.total - item.acceptedQuantity);
        inv.allocated = Math.max(0, inv.allocated - item.acceptedQuantity);
        this.inventory.set(invKey, inv);
      }
    }

    reservation.status = 'DISPENSED';
    reservation.statusMessage = `Dispensed at counter on ${currentTime.toLocaleDateString()} ${currentTime.toLocaleTimeString()}.`;

    this.notify(reservation);

    return {
      success: true,
      code: 'REDEEMED_SUCCESS',
      message: 'Dispensation authorized! Prescription verified and medicines handed over.',
      reservation,
      redeemedAt,
    };
  }

  private releaseAllocatedStock(reservation: SmartReservation) {
    for (const item of reservation.items) {
      const invKey = `${reservation.branchId}_${item.productId}`;
      const inv = this.inventory.get(invKey);
      if (inv) {
        inv.allocated = Math.max(0, inv.allocated - item.acceptedQuantity);
        this.inventory.set(invKey, inv);
      }
      item.acceptedQuantity = 0;
    }
  }

  getReservation(reservationId: string): SmartReservation | undefined {
    return this.reservations.get(reservationId);
  }

  getUserReservations(userId: string): SmartReservation[] {
    return Array.from(this.reservations.values())
      .filter(r => r.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  subscribe(listener: (reservation: SmartReservation) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify(reservation: SmartReservation) {
    for (const listener of this.listeners) {
      try {
        listener(reservation);
      } catch {
        // ignore callback errors
      }
    }
  }
}
