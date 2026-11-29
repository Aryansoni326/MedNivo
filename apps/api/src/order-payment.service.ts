import type {
  DeliveryOrder,
  OrderItem,
  PriceBreakdown,
  DeliverySpeed,
  DeliveryStatus,
  PaymentMethod,
  PaymentGatewayStatus,
  RefundStatus,
  ProofOfDelivery,
  PaymentWebhookPayload,
  UserAddress
} from '@mednivo/types';
import { SAMPLE_MEDICINES, AHMEDABAD_PHARMACIES } from '@mednivo/types';
import { hmacSha256 } from './crypto-utils.ts';

export interface IPaymentGatewayAdapter {
  readonly gatewayName: string;
  createGatewayOrder(input: {
    orderId: string;
    amountInr: number;
    idempotencyKey: string;
  }): Promise<{ gatewayOrderId: string; status: PaymentGatewayStatus }>;
  verifyWebhookSignature(payloadString: string, signature: string): boolean;
  initiateGatewayRefund(input: {
    transactionId: string;
    amountInr: number;
    reason: string;
  }): Promise<{ refundId: string; status: RefundStatus; bankRrn: string }>;
}

/**
 * Razorpay / Cashfree PCI-DSS Compliant Sandbox Adapter
 * Handles HMAC-SHA256 signature verification and strict idempotency.
 */
export class RazorpayCashfreeSandboxAdapter implements IPaymentGatewayAdapter {
  public readonly gatewayName = 'Razorpay / Cashfree Unified Sandbox';
  private webhookSecret = 'whsec_mednivo_sandbox_9941_secure';
  private idempotencyStore: Map<string, { orderId: string; amountInr: number; result: any }> = new Map();

  public async createGatewayOrder(input: {
    orderId: string;
    amountInr: number;
    idempotencyKey: string;
  }): Promise<{ gatewayOrderId: string; status: PaymentGatewayStatus }> {
    // Enforce Idempotency Guard
    const existing = this.idempotencyStore.get(input.idempotencyKey);
    if (existing) {
      if (existing.amountInr !== input.amountInr) {
        throw new Error(`Idempotency key reused with mismatched amount: expected ₹${existing.amountInr}, received ₹${input.amountInr}`);
      }
      return existing.result;
    }

    const gatewayOrderId = `order_rzp_${Date.now()}`;
    const result = {
      gatewayOrderId,
      status: 'PENDING' as PaymentGatewayStatus
    };

    this.idempotencyStore.set(input.idempotencyKey, {
      orderId: input.orderId,
      amountInr: input.amountInr,
      result
    });

    return result;
  }

  public verifyWebhookSignature(payloadString: string, signature: string): boolean {
    const computed = hmacSha256(this.webhookSecret, payloadString);
    return computed === signature;
  }

  public async initiateGatewayRefund(input: {
    transactionId: string;
    amountInr: number;
    reason: string;
  }): Promise<{ refundId: string; status: RefundStatus; bankRrn: string }> {
    const refundId = `rfnd_${Date.now()}`;
    const bankRrn = `UTR${Math.floor(100000000000 + Math.random() * 900000000000)}`;

    return {
      refundId,
      status: 'CREDITED_TO_SOURCE',
      bankRrn
    };
  }
}

export class OrderPaymentService {
  private gateway: IPaymentGatewayAdapter;
  private orders: Map<string, DeliveryOrder> = new Map();
  private idempotencyCache: Map<string, DeliveryOrder> = new Map();

  constructor(gateway?: IPaymentGatewayAdapter) {
    this.gateway = gateway || new RazorpayCashfreeSandboxAdapter();
    this.initSeedOrders();
  }

  private initSeedOrders(): void {
    const defaultAddress: UserAddress = {
      id: 'addr_01',
      type: 'HOME',
      label: 'Home (Mehta Residence)',
      recipientName: 'Aarav Mehta / Rameshchandra Mehta (Bauji)',
      flatBuilding: 'B-402, Shivalik Platinum',
      streetArea: 'Near Vastrapur Lake, Bodakdev',
      landmark: 'Opposite Alpha One Mall',
      city: 'Ahmedabad',
      pincode: '380015',
      state: 'Gujarat',
      isDefault: true,
      coordinates: { latitude: 23.0372, longitude: 72.5258 }
    };

    const initialOrder: DeliveryOrder = {
      id: 'ord_seed_001',
      orderCode: 'MN-DEL-8841',
      userId: 'user_patient_01',
      patientAlias: 'Bauji & Aarav',
      branchId: 'branch_01',
      pharmacyName: 'Apollo Pharmacy - Vastrapur',
      pharmacyAddress: 'Near Commerce Six Roads, Vastrapur, Ahmedabad',
      pharmacyDrugLicense: 'GJ-AH1-28192 (Form 20B/21B)',
      items: [
        {
          productId: 'med_015',
          medicineName: 'Telma 40',
          genericComposition: 'Telmisartan (40mg)',
          strength: '40mg',
          dosageForm: 'TABLET',
          packSize: 'Strip of 15 Tablets',
          quantity: 2,
          unitPrice: 128.50,
          mrp: 145.00,
          rxRequired: true,
          batchNumber: 'TL-9941',
          expiryDate: '10/2028'
        },
        {
          productId: 'med_009',
          medicineName: 'Dolo 650',
          genericComposition: 'Paracetamol (650mg)',
          strength: '650mg',
          dosageForm: 'TABLET',
          packSize: 'Strip of 15 Tablets',
          quantity: 1,
          unitPrice: 30.00,
          mrp: 34.00,
          rxRequired: false,
          batchNumber: 'DL-8821',
          expiryDate: '11/2028'
        }
      ],
      hasRxRequiredMedicines: true,
      rxVerifiedByPharmacist: true, // Seeded as verified for demo review
      pharmacistVerificationNotes: 'Prescription verified by Reg. Pharmacist Dharmendra Patel (Reg #55910). Dispensing approved.',
      canAcceptPayment: true,
      paymentStatus: 'SUCCESS',
      paymentMethod: 'UPI_INTENT',
      idempotencyKey: 'idem_seed_8841',
      gatewayTransactionId: 'txn_rzp_99410021',
      paidAt: '2026-11-24T14:40:00.000Z',
      deliverySpeed: 'EXPRESS_45MIN',
      deliveryAddress: defaultAddress,
      deliveryInstructions: 'Ring bell twice for senior citizen. Hand over to Bauji or Aarav.',
      deliveryStatus: 'OUT_FOR_DELIVERY',
      riderLocation: {
        latitude: 23.0395,
        longitude: 72.5305,
        heading: 145,
        speedKmH: 28,
        distanceRemainingKm: 0.9,
        etaMinutes: 6
      },
      proofOfDelivery: {
        deliveryOtp: '8841',
        isOtpVerified: false,
        digitalSealCode: 'SEAL-AH-9021',
        riderName: 'Vikram Patel',
        riderPhoneMasked: '+91 98250 •••••',
        riderVehicleNumber: 'GJ-01-EV-4491 (Hero Electric)'
      },
      priceBreakdown: {
        itemsTotalMrp: 324.00,
        itemsDiscount: 35.50,
        itemsSubtotal: 287.00,
        deliveryFee: 0, // Free above ₹250
        coldChainPackagingFee: 0,
        gstTaxes: 14.35,
        totalPayable: 287.00,
        savingsTotal: 35.50
      },
      refundDetails: {
        status: 'NOT_APPLICABLE',
        amount: 0,
        reason: ''
      },
      createdAt: '2026-11-24T14:30:00.000Z',
      updatedAt: '2026-11-24T15:00:00.000Z'
    };

    this.orders.set(initialOrder.id, initialOrder);
    this.idempotencyCache.set(initialOrder.idempotencyKey, initialOrder);
  }

  /**
   * Transparent Price Calculator (Zero Dark Patterns)
   */
  public calculatePriceBreakdown(
    items: { unitPrice: number; mrp: number; quantity: number }[],
    _speed: DeliverySpeed,
    fulfillmentMode: 'delivery' | 'pickup' = 'delivery'
  ): PriceBreakdown {
    const itemsTotalMrp = Number(items.reduce((acc, i) => acc + (i.mrp * i.quantity), 0).toFixed(2));
    const itemsSubtotal = Number(items.reduce((acc, i) => acc + (i.unitPrice * i.quantity), 0).toFixed(2));
    const itemsDiscount = Math.max(0, Number((itemsTotalMrp - itemsSubtotal).toFixed(2)));

    // Store Pickup is always free (Rs 0) for any order value.
    // Home Delivery is FREE at Rs 99+; orders under Rs 99 carry a modest tiered fee (Rs 22 under Rs 50, Rs 15 for Rs 50-98) so pharmacies stay profitable.
    let deliveryFee = 0;
    if (fulfillmentMode === 'delivery' && itemsSubtotal > 0 && itemsSubtotal < 99) {
      deliveryFee = itemsSubtotal < 50 ? 22 : 15;
    }

    // Transparent MedNivo Care & Cold-Chain Verification Fee (Rs 2 - Rs 5)
    const coldChainPackagingFee =
      itemsSubtotal > 0 ? Math.min(5, Math.max(2, Math.round(itemsSubtotal * 0.02))) : 0;
    const gstTaxes = parseFloat(((itemsSubtotal * 0.05) / 1.05).toFixed(2));
    const totalPayable = Number((itemsSubtotal + deliveryFee + coldChainPackagingFee).toFixed(2));
    const savingsTotal = Number((itemsDiscount + (deliveryFee === 0 ? 22 : 0)).toFixed(2));

    return {
      itemsTotalMrp,
      itemsDiscount,
      itemsSubtotal,
      deliveryFee,
      coldChainPackagingFee,
      gstTaxes,
      totalPayable,
      savingsTotal
    };
  }

  /**
   * Creates an order with strict checks:
   * RULE: Prescription-required orders cannot be paid before pharmacy approval.
   */
  public createOrder(input: {
    userId: string;
    patientAlias: string;
    branchId: string;
    items: OrderItem[];
    deliverySpeed: DeliverySpeed;
    deliveryAddress: UserAddress;
    deliveryInstructions?: string;
    paymentMethod: PaymentMethod;
    idempotencyKey: string;
  }): DeliveryOrder {
    // Idempotency check
    const cached = this.idempotencyCache.get(input.idempotencyKey);
    if (cached) {
      return cached;
    }

    const branch = AHMEDABAD_PHARMACIES.find(b => b.id === input.branchId) || AHMEDABAD_PHARMACIES[0];
    const hasRx = input.items.some(i => i.rxRequired);
    const priceBreakdown = this.calculatePriceBreakdown(input.items, input.deliverySpeed);

    const orderId = `ord_${Date.now()}`;
    const orderCode = `MN-DEL-${Math.floor(1000 + Math.random() * 9000)}`;
    const otp = `${Math.floor(1000 + Math.random() * 9000)}`;

    const newOrder: DeliveryOrder = {
      id: orderId,
      orderCode,
      userId: input.userId,
      patientAlias: input.patientAlias,
      branchId: branch.id,
      pharmacyName: branch.name,
      pharmacyAddress: branch.address,
      pharmacyDrugLicense: 'GJ-AH1-28192 (Form 20B/21B)',
      items: input.items,
      hasRxRequiredMedicines: hasRx,
      // If order contains Rx drugs, pharmacist approval is required before payment can be accepted!
      rxVerifiedByPharmacist: !hasRx,
      pharmacistVerificationNotes: hasRx ? 'Awaiting dispensing pharmacist clinical prescription check.' : undefined,
      canAcceptPayment: !hasRx, // Locked until pharmacist approves!
      paymentStatus: 'CREATED',
      paymentMethod: input.paymentMethod,
      idempotencyKey: input.idempotencyKey,
      deliverySpeed: input.deliverySpeed,
      deliveryAddress: input.deliveryAddress,
      deliveryInstructions: input.deliveryInstructions,
      deliveryStatus: hasRx ? 'PHARMACY_VERIFYING_RX' : 'ORDER_PLACED',
      proofOfDelivery: {
        deliveryOtp: otp,
        isOtpVerified: false,
        digitalSealCode: `SEAL-${orderCode}`,
        riderName: 'Vikram Patel',
        riderPhoneMasked: '+91 98250 •••••',
        riderVehicleNumber: 'GJ-01-EV-4491'
      },
      priceBreakdown,
      refundDetails: {
        status: 'NOT_APPLICABLE',
        amount: 0,
        reason: ''
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.orders.set(orderId, newOrder);
    this.idempotencyCache.set(input.idempotencyKey, newOrder);
    return newOrder;
  }

  /**
   * Pharmacist reviews and approves clinical prescription for the order
   */
  public approvePharmacistPrescription(orderId: string, pharmacistName: string, notes?: string): DeliveryOrder {
    const order = this.orders.get(orderId);
    if (!order) throw new Error(`Order ${orderId} not found`);

    order.rxVerifiedByPharmacist = true;
    order.canAcceptPayment = true; // Payment gate unlocked!
    order.pharmacistVerificationNotes = notes || `Approved by Reg. Pharmacist ${pharmacistName}. Safe to dispense.`;
    order.deliveryStatus = 'ORDER_PLACED';
    order.updatedAt = new Date().toISOString();

    this.orders.set(orderId, order);
    return order;
  }

  /**
   * Process payment via sandbox gateway
   * RULE: Prescription-required orders cannot be paid before pharmacy approval.
   * RULE: Idempotent payments.
   * RULE: No card/UPI data stored by us.
   */
  public async processPayment(orderId: string, idempotencyKey: string, paymentMethod: PaymentMethod): Promise<{
    order: DeliveryOrder;
    success: boolean;
    transactionId?: string;
    errorMessage?: string;
  }> {
    const order = this.orders.get(orderId);
    if (!order) throw new Error(`Order ${orderId} not found`);

    // Strict Rule: Check if payment is blocked due to unapproved prescription
    if (!order.canAcceptPayment || (order.hasRxRequiredMedicines && !order.rxVerifiedByPharmacist)) {
      throw new Error('Prescription-required orders cannot be paid before pharmacy approval. Dispensing pharmacist review pending.');
    }

    // Idempotency check: If already paid with this idempotency key, return existing result without re-charging
    if (order.paymentStatus === 'SUCCESS') {
      return {
        order,
        success: true,
        transactionId: order.gatewayTransactionId
      };
    }

    // Call Gateway Sandbox
    await this.gateway.createGatewayOrder({
      orderId,
      amountInr: order.priceBreakdown.totalPayable,
      idempotencyKey
    });

    const txnId = `txn_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

    order.paymentStatus = 'SUCCESS';
    order.paymentMethod = paymentMethod;
    order.gatewayTransactionId = txnId;
    order.paidAt = new Date().toISOString();
    order.deliveryStatus = 'PHARMACIST_PACKAGING';
    order.updatedAt = new Date().toISOString();

    this.orders.set(orderId, order);

    return {
      order,
      success: true,
      transactionId: txnId
    };
  }

  /**
   * Simulates webhook reception from payment gateway with HMAC-SHA256 signature check
   */
  public handlePaymentWebhook(payload: PaymentWebhookPayload): { success: boolean; message: string } {
    const rawPayload = `${payload.event}|${payload.orderId}|${payload.gatewayTransactionId}|${payload.amountInr}`;
    const isValid = this.gateway.verifyWebhookSignature(rawPayload, payload.signature);

    if (!isValid) {
      throw new Error('Invalid payment gateway webhook signature. Replay attack or payload tampering rejected.');
    }

    const order = this.orders.get(payload.orderId);
    if (order) {
      if (payload.event === 'payment.captured') {
        order.paymentStatus = 'SUCCESS';
        order.gatewayTransactionId = payload.gatewayTransactionId;
      } else if (payload.event === 'payment.failed') {
        order.paymentStatus = 'FAILED';
      }
      order.updatedAt = new Date().toISOString();
      this.orders.set(order.id, order);
    }

    return { success: true, message: 'Webhook signature verified and processed successfully' };
  }

  /**
   * Advance delivery live tracking state
   */
  public advanceDeliveryState(orderId: string, nextStatus: DeliveryStatus): DeliveryOrder {
    const order = this.orders.get(orderId);
    if (!order) throw new Error(`Order ${orderId} not found`);

    order.deliveryStatus = nextStatus;

    if (nextStatus === 'OUT_FOR_DELIVERY') {
      order.riderLocation = {
        latitude: 23.0385,
        longitude: 72.5280,
        heading: 180,
        speedKmH: 26,
        distanceRemainingKm: 0.6,
        etaMinutes: 4
      };
    } else if (nextStatus === 'DELIVERED') {
      order.proofOfDelivery.isOtpVerified = true;
      order.proofOfDelivery.deliveredAt = new Date().toISOString();
      if (order.riderLocation) {
        order.riderLocation.distanceRemainingKm = 0;
        order.riderLocation.etaMinutes = 0;
      }
    }

    order.updatedAt = new Date().toISOString();
    this.orders.set(orderId, order);
    return order;
  }

  /**
   * Verify 4-digit Proof of Delivery OTP at doorstep
   */
  public verifyProofOfDelivery(orderId: string, otpInput: string): boolean {
    const order = this.orders.get(orderId);
    if (!order) throw new Error(`Order ${orderId} not found`);

    if (order.proofOfDelivery.deliveryOtp === otpInput.trim()) {
      this.advanceDeliveryState(orderId, 'DELIVERED');
      return true;
    }
    return false;
  }

  /**
   * Deterministic Refund State Machine
   * Transitions: REQUESTED -> INITIATED -> GATEWAY_PROCESSING -> CREDITED_TO_SOURCE
   */
  public async cancelOrderAndInitiateRefund(orderId: string, reason: string): Promise<DeliveryOrder> {
    const order = this.orders.get(orderId);
    if (!order) throw new Error(`Order ${orderId} not found`);

    if (order.deliveryStatus === 'DELIVERED') {
      throw new Error('Delivered orders cannot be cancelled via standard checkout flow. Please open a return request.');
    }

    // Step 1: Request Cancel
    order.deliveryStatus = 'CANCELLED';
    order.refundDetails.status = 'REQUESTED';
    order.refundDetails.amount = order.priceBreakdown.totalPayable;
    order.refundDetails.reason = reason;
    order.refundDetails.initiatedAt = new Date().toISOString();

    // Step 2: Gateway Refund Dispatch if order was prepaid
    if (order.paymentStatus === 'SUCCESS' && order.gatewayTransactionId) {
      order.refundDetails.status = 'INITIATED';
      
      const refundResult = await this.gateway.initiateGatewayRefund({
        transactionId: order.gatewayTransactionId,
        amountInr: order.refundDetails.amount,
        reason
      });

      order.refundDetails.refundId = refundResult.refundId;
      order.refundDetails.status = refundResult.status; // CREDITED_TO_SOURCE
      order.refundDetails.bankReferenceNumber = refundResult.bankRrn;
      order.refundDetails.creditedAt = new Date().toISOString();
    } else {
      order.refundDetails.status = 'NOT_APPLICABLE'; // COD or unpaid
    }

    order.updatedAt = new Date().toISOString();
    this.orders.set(orderId, order);
    return order;
  }

  public getOrder(orderId: string): DeliveryOrder | undefined {
    return this.orders.get(orderId);
  }

  public getAllOrders(): DeliveryOrder[] {
    return Array.from(this.orders.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }
}

export const orderPaymentService = new OrderPaymentService();
