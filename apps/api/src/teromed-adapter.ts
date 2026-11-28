import type { TeroMedConfirmationResponse, AvailabilityStatus } from '@mednivo/types';

export interface ITeroMedAdapter {
  requestPharmacistConfirmation(
    branchId: string, 
    productId: string
  ): Promise<TeroMedConfirmationResponse>;
}

export class MockTeroMedAdapter implements ITeroMedAdapter {
  private simulatedLatencyMs: number;

  constructor(simulatedLatencyMs: number = 200) {
    this.simulatedLatencyMs = simulatedLatencyMs;
  }

  async requestPharmacistConfirmation(
    branchId: string, 
    productId: string
  ): Promise<TeroMedConfirmationResponse> {
    if (this.simulatedLatencyMs > 0) {
      await new Promise(resolve => setTimeout(resolve, this.simulatedLatencyMs));
    }

    const now = new Date().toISOString();
    return {
      success: true,
      branchId,
      productId,
      confirmedQuantity: 6, // Simulated physical count verified at POS
      pharmacistName: 'Verified by Pharmacist on Duty',
      confirmedAt: now,
      freshnessStatus: 'RECENTLY_CONFIRMED' as AvailabilityStatus,
      message: 'Stock physically verified at pharmacy counter via TeroMed POS terminal.',
    };
  }
}
