export interface ISmsProvider {
  sendOtp(phoneNumber: string, otp: string, language?: string): Promise<{ success: boolean; messageId: string }>;
}

export class MockSmsProvider implements ISmsProvider {
  public dispatchedMessages: Array<{
    phoneNumber: string;
    otp: string;
    language: string;
    timestamp: Date;
    messageId: string;
  }> = [];

  async sendOtp(phoneNumber: string, otp: string, language: string = 'en'): Promise<{ success: boolean; messageId: string }> {
    const messageId = `sms_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    
    // Store in history for inspection
    this.dispatchedMessages.push({
      phoneNumber,
      otp,
      language,
      timestamp: new Date(),
      messageId,
    });

    return {
      success: true,
      messageId,
    };
  }

  getLastOtp(phoneNumber: string): string | undefined {
    const matching = this.dispatchedMessages.filter(m => m.phoneNumber === phoneNumber);
    return matching[matching.length - 1]?.otp;
  }
}
