import test from 'node:test';
import assert from 'node:assert/strict';
import { OrderPaymentService, RazorpayCashfreeSandboxAdapter } from './order-payment.service.ts';
import { hmacSha256 } from './crypto-utils.ts';

test('Zero Dark Patterns: Transparent price calculation with GST Form 20 breakdown', () => {
  const service = new OrderPaymentService();
  const sampleItems = [
    { unitPrice: 128.50, mrp: 145.00, quantity: 2 }, // Subtotal: 257, MRP: 290
    { unitPrice: 30.00, mrp: 34.00, quantity: 1 }    // Subtotal: 30, MRP: 34
  ];

  // ₹99+ for Delivery: FREE delivery + transparent ₹5 platform/cold-chain fee
  const freeDeliveryBreakdown = service.calculatePriceBreakdown(sampleItems, 'EXPRESS_45MIN', 'delivery');
  assert.equal(freeDeliveryBreakdown.itemsTotalMrp, 324);
  assert.equal(freeDeliveryBreakdown.itemsSubtotal, 287);
  assert.equal(freeDeliveryBreakdown.itemsDiscount, 37);
  assert.equal(freeDeliveryBreakdown.deliveryFee, 0, 'Delivery fee must be waived at ₹99+');
  assert.equal(freeDeliveryBreakdown.coldChainPackagingFee, 5, 'Transparent platform fee capped at ₹5');
  assert.equal(freeDeliveryBreakdown.totalPayable, 292); // 287 + 0 + 5
  assert.ok(freeDeliveryBreakdown.gstTaxes > 0, 'GST tax breakdown must be present');

  // Under ₹50 for Delivery: tiered ₹22 delivery fee + ₹2 platform fee
  const smallItems = [{ unitPrice: 40.00, mrp: 45.00, quantity: 1 }];
  const smallDeliveryBreakdown = service.calculatePriceBreakdown(smallItems, 'EXPRESS_45MIN', 'delivery');
  assert.equal(smallDeliveryBreakdown.deliveryFee, 22, 'Delivery fee should be ₹22 when under ₹50');
  assert.equal(smallDeliveryBreakdown.coldChainPackagingFee, 2);
  assert.equal(smallDeliveryBreakdown.totalPayable, 64);

  // ₹50-₹98 for Delivery: tiered ₹15 delivery fee + ₹2 platform fee
  const midItems = [{ unitPrice: 80.00, mrp: 90.00, quantity: 1 }];
  const midDeliveryBreakdown = service.calculatePriceBreakdown(midItems, 'EXPRESS_45MIN', 'delivery');
  assert.equal(midDeliveryBreakdown.deliveryFee, 15, 'Delivery fee should be ₹15 between ₹50 and ₹98');
  assert.equal(midDeliveryBreakdown.totalPayable, 97);

  // Store Pickup is always ₹0 delivery fee for any order value
  const pickupBreakdown = service.calculatePriceBreakdown(smallItems, 'EXPRESS_45MIN', 'pickup');
  assert.equal(pickupBreakdown.deliveryFee, 0, 'Store pickup must always have ₹0 delivery fee');
  assert.equal(pickupBreakdown.totalPayable, 42);
});

test('Compliance Rule: Prescription-required orders cannot accept payment before pharmacist approval', async () => {
  const service = new OrderPaymentService();
  const address = {
    id: 'addr_test',
    type: 'HOME',
    label: 'Home',
    recipientName: 'Aarav Mehta',
    flatBuilding: 'Flat 101',
    streetArea: 'Bodakdev',
    city: 'Ahmedabad',
    pincode: '380015',
    state: 'Gujarat',
    isDefault: true,
    coordinates: { latitude: 23.0372, longitude: 72.5258 }
  };

  const rxItems = [
    {
      productId: 'med_rx_01',
      medicineName: 'Telma 40',
      genericComposition: 'Telmisartan (40mg)',
      strength: '40mg',
      dosageForm: 'TABLET',
      packSize: 'Strip of 15',
      quantity: 1,
      unitPrice: 128.50,
      mrp: 145.00,
      rxRequired: true,
      batchNumber: 'BT-101',
      expiryDate: '10/2028'
    }
  ];

  // 1. Create order containing Rx medication
  const order = service.createOrder({
    userId: 'user_aarav',
    patientAlias: 'Bauji',
    branchId: 'pharma_vastrapur_01',
    items: rxItems,
    deliverySpeed: 'EXPRESS_45MIN',
    deliveryAddress: address,
    deliveryInstructions: 'Senior citizen at home',
    paymentMethod: 'UPI_INTENT',
    idempotencyKey: 'idem_rx_test_101'
  });

  assert.equal(order.hasRxRequiredMedicines, true);
  assert.equal(order.rxVerifiedByPharmacist, false, 'Rx must not be pre-verified');
  assert.equal(order.canAcceptPayment, false, 'Payment must be blocked');
  assert.equal(order.deliveryStatus, 'PHARMACY_VERIFYING_RX');

  // 2. Attempting payment before verification must fail
  await assert.rejects(
    async () => {
      await service.processPayment(order.id, 'pay_idem_001', 'UPI_INTENT');
    },
    /Prescription-required orders cannot be paid before pharmacy approval/
  );

  // 3. Pharmacist clinical review and approval
  const approvedOrder = service.approvePharmacistPrescription(order.id, 'Dharmendra Patel', 'Verified prescription from Dr. K. Vyas.');
  assert.equal(approvedOrder.rxVerifiedByPharmacist, true);
  assert.equal(approvedOrder.canAcceptPayment, true, 'Payment gate unlocked after pharmacist approval');
  assert.equal(approvedOrder.deliveryStatus, 'ORDER_PLACED');

  // 4. Now payment succeeds
  const paymentResult = await service.processPayment(order.id, 'pay_idem_002', 'UPI_INTENT');
  assert.equal(paymentResult.success, true);
  assert.equal(paymentResult.order.paymentStatus, 'SUCCESS');
  assert.ok(paymentResult.transactionId);
  assert.equal(paymentResult.order.deliveryStatus, 'PHARMACIST_PACKAGING');
});

test('Idempotency Guard: Order creation and payment calls with duplicate keys return cached result without duplicate charges', async () => {
  const service = new OrderPaymentService();
  const address = {
    id: 'addr_test',
    type: 'HOME',
    label: 'Home',
    recipientName: 'Aarav Mehta',
    flatBuilding: 'Flat 101',
    streetArea: 'Bodakdev',
    city: 'Ahmedabad',
    pincode: '380015',
    state: 'Gujarat',
    isDefault: true,
    coordinates: { latitude: 23.0372, longitude: 72.5258 }
  };

  const otcItems = [
    {
      productId: 'med_otc_01',
      medicineName: 'Volini Gel',
      genericComposition: 'Diclofenac Diethylamine',
      strength: '30g',
      dosageForm: 'GEL',
      packSize: 'Tube of 30g',
      quantity: 1,
      unitPrice: 120.00,
      mrp: 140.00,
      rxRequired: false,
      batchNumber: 'VOL-99',
      expiryDate: '12/2027'
    }
  ];

  // Create order with idempotency key
  const order1 = service.createOrder({
    userId: 'user_aarav',
    patientAlias: 'Bauji',
    branchId: 'pharma_vastrapur_01',
    items: otcItems,
    deliverySpeed: 'STANDARD_SAME_DAY',
    deliveryAddress: address,
    paymentMethod: 'UPI_QR',
    idempotencyKey: 'key_idempotent_order_99'
  });

  const order2 = service.createOrder({
    userId: 'user_aarav',
    patientAlias: 'Bauji',
    branchId: 'pharma_vastrapur_01',
    items: otcItems,
    deliverySpeed: 'STANDARD_SAME_DAY',
    deliveryAddress: address,
    paymentMethod: 'UPI_QR',
    idempotencyKey: 'key_idempotent_order_99'
  });

  assert.equal(order1.id, order2.id, 'Idempotent call should return identical order instance');

  // Process payment
  const res1 = await service.processPayment(order1.id, 'pay_key_idem_77', 'UPI_QR');
  assert.equal(res1.success, true);
  const txn1 = res1.transactionId;

  // Duplicate payment attempt on already SUCCESS order
  const res2 = await service.processPayment(order1.id, 'pay_key_idem_77', 'UPI_QR');
  assert.equal(res2.success, true);
  assert.equal(res2.transactionId, txn1, 'Should return cached transaction ID without duplicate charge');
});

test('HMAC-SHA256 Webhook Signature Verification and Tamper Protection', () => {
  const service = new OrderPaymentService();
  const seedOrder = service.getOrder('ord_seed_001');
  assert.ok(seedOrder);

  const secret = 'whsec_mednivo_sandbox_9941_secure';
  const event = 'payment.captured';
  const orderId = seedOrder.id;
  const gatewayTransactionId = 'txn_webhook_test_8841';
  const amountInr = 287.00;

  const rawPayload = `${event}|${orderId}|${gatewayTransactionId}|${amountInr}`;
  const validSignature = hmacSha256(secret, rawPayload);

  // 1. Valid webhook payload should succeed
  const result = service.handlePaymentWebhook({
    event,
    orderId,
    gatewayTransactionId,
    amountInr,
    signature: validSignature,
    timestamp: new Date().toISOString()
  });
  assert.equal(result.success, true);

  // 2. Tampered payload with modified amount must be rejected
  const tamperedPayload = {
    event,
    orderId,
    gatewayTransactionId,
    amountInr: 10.00, // Tampered amount!
    signature: validSignature,
    timestamp: new Date().toISOString()
  };

  assert.throws(
    () => service.handlePaymentWebhook(tamperedPayload),
    /Invalid payment gateway webhook signature/
  );
});

test('Delivery Tracking and Doorstep 4-digit OTP Proof of Delivery Verification', () => {
  const service = new OrderPaymentService();
  const seedOrder = service.getOrder('ord_seed_001');
  assert.ok(seedOrder);

  const correctOtp = seedOrder.proofOfDelivery.deliveryOtp;
  assert.ok(correctOtp);
  assert.equal(correctOtp.length, 4);

  // Advance delivery states
  service.advanceDeliveryState(seedOrder.id, 'RIDER_ASSIGNED');
  assert.equal(service.getOrder(seedOrder.id)?.deliveryStatus, 'RIDER_ASSIGNED');

  service.advanceDeliveryState(seedOrder.id, 'OUT_FOR_DELIVERY');
  const outOrder = service.getOrder(seedOrder.id);
  assert.equal(outOrder?.deliveryStatus, 'OUT_FOR_DELIVERY');
  assert.ok(outOrder?.riderLocation);
  assert.equal(outOrder?.riderLocation?.distanceRemainingKm, 0.6);

  // 1. Incorrect OTP attempt fails
  const wrongOtpResult = service.verifyProofOfDelivery(seedOrder.id, '0000');
  assert.equal(wrongOtpResult, false);
  assert.equal(service.getOrder(seedOrder.id)?.deliveryStatus, 'OUT_FOR_DELIVERY');
  assert.equal(service.getOrder(seedOrder.id)?.proofOfDelivery.isOtpVerified, false);

  // 2. Correct OTP succeeds and marks DELIVERED
  const correctOtpResult = service.verifyProofOfDelivery(seedOrder.id, correctOtp);
  assert.equal(correctOtpResult, true);
  const deliveredOrder = service.getOrder(seedOrder.id);
  assert.equal(deliveredOrder?.deliveryStatus, 'DELIVERED');
  assert.equal(deliveredOrder?.proofOfDelivery.isOtpVerified, true);
  assert.ok(deliveredOrder?.proofOfDelivery.deliveredAt);
  assert.equal(deliveredOrder?.riderLocation?.distanceRemainingKm, 0);
});

test('Deterministic Refund State Machine: REQUESTED -> INITIATED -> CREDITED_TO_SOURCE', async () => {
  const service = new OrderPaymentService();
  const seedOrder = service.getOrder('ord_seed_001');
  assert.ok(seedOrder);

  // Cancel order while OUT_FOR_DELIVERY
  const cancelledOrder = await service.cancelOrderAndInitiateRefund(seedOrder.id, 'Prescription revised by cardiologist');

  assert.equal(cancelledOrder.deliveryStatus, 'CANCELLED');
  assert.equal(cancelledOrder.refundDetails.status, 'CREDITED_TO_SOURCE');
  assert.equal(cancelledOrder.refundDetails.amount, seedOrder.priceBreakdown.totalPayable);
  assert.ok(cancelledOrder.refundDetails.refundId?.startsWith('rfnd_'));
  assert.ok(cancelledOrder.refundDetails.bankReferenceNumber?.startsWith('UTR'));
  assert.ok(cancelledOrder.refundDetails.creditedAt);

  // Delivered order cannot be cancelled directly via standard cancellation
  const testOrder = service.createOrder({
    userId: 'user_02',
    patientAlias: 'Bauji',
    branchId: 'pharma_vastrapur_01',
    items: [{
      productId: 'med_test',
      medicineName: 'Paracetamol',
      genericComposition: 'Paracetamol',
      strength: '500mg',
      dosageForm: 'TABLET',
      packSize: 'Strip of 10',
      quantity: 1,
      unitPrice: 20,
      mrp: 25,
      rxRequired: false,
      batchNumber: 'P-1',
      expiryDate: '12/2028'
    }],
    deliverySpeed: 'STANDARD_SAME_DAY',
    deliveryAddress: seedOrder.deliveryAddress,
    paymentMethod: 'CASH_ON_DELIVERY',
    idempotencyKey: 'idem_del_test'
  });

  service.advanceDeliveryState(testOrder.id, 'DELIVERED');

  await assert.rejects(
    async () => {
      await service.cancelOrderAndInitiateRefund(testOrder.id, 'Want to cancel');
    },
    /Delivered orders cannot be cancelled via standard checkout flow/
  );
});
