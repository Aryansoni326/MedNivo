export interface StoredConsent {
  id: string;
  userId: string;
  purpose: string;
  granted: boolean;
  version: string;
  grantedAt: Date;
  seq: number;
  ipHash?: string;
}

export interface ConsentGrantDto {
  userId: string;
  purposes: Array<{
    purpose: string;
    granted: boolean;
  }>;
  version: string;
  ipHash?: string;
}

export class ConsentService {
  private consentLedger: StoredConsent[] = [];
  private seqCounter: number = 0;

  recordConsents(dto: ConsentGrantDto): { success: boolean; recordedCount: number; timestamp: Date } {
    const now = new Date();
    
    dto.purposes.forEach(p => {
      this.seqCounter += 1;
      this.consentLedger.push({
        id: `cst_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        userId: dto.userId,
        purpose: p.purpose,
        granted: p.granted,
        version: dto.version,
        grantedAt: now,
        seq: this.seqCounter,
        ipHash: dto.ipHash || 'hash_local_001',
      });
    });

    return {
      success: true,
      recordedCount: dto.purposes.length,
      timestamp: now,
    };
  }

  getUserConsent(userId: string, purpose: string): StoredConsent | undefined {
    const userRecords = this.consentLedger
      .filter(c => c.userId === userId && c.purpose === purpose)
      .sort((a, b) => b.seq - a.seq);

    return userRecords[0];
  }

  isPurposePermitted(userId: string, purpose: string): boolean {
    const latest = this.getUserConsent(userId, purpose);
    return latest ? latest.granted : false;
  }
}
