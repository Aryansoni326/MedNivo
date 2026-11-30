/**
 * MedNivo Universal Domain & Contract Types
 */

export * from './medicine.ts';
export * from './catalogue.ts';
export * from './pharmacy.ts';
export * from './pharmacy-catalogue.ts';
export * from './reservation.ts';
export * from './support.ts';
export * from './scanner-prescription.ts';
export * from './adherence-family.ts';
export * from './orders-payment.ts';
export * from './demand-requests.ts';

// Convenience Aliases for Medical Vision and Fulfilment Engines
export { MEDICINE_CATALOGUE as SAMPLE_MEDICINES } from './catalogue.ts';
export { SEEDED_BRANCHES as AHMEDABAD_PHARMACIES } from './pharmacy-catalogue.ts';

export type SupportedLanguage = 'en' | 'hi' | 'gu';

export type UserRole = 
  | 'PATIENT' 
  | 'CAREGIVER' 
  | 'PHARMACY_STAFF' 
  | 'PHARMACY_OWNER' 
  | 'SUPER_STAFF_ADMIN'
  | 'SUPER_ADMIN'
  | 'SYSTEM_ADMIN' 
  | 'GUEST';

export interface User {
  id: string;
  phoneNumber?: string;
  phoneHash?: string;
  role: UserRole;
  isGuest: boolean;
  createdAt: string;
}

export interface PatientProfile {
  id: string;
  userId: string;
  aliasName: string;
  birthYear?: number;
  gender?: 'MALE' | 'FEMALE' | 'OTHER' | 'PREFER_NOT_TO_SAY';
  emergencyContactMasked?: string;
  isCaregiverManaged: boolean;
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  user: User;
  profile?: PatientProfile;
  expiresAt: number;
}

export interface OtpRequestDto {
  phoneNumber: string; // E.164 e.g. +919876543210
  language: SupportedLanguage;
}

export interface OtpVerifyDto {
  phoneNumber: string;
  otp: string; // 6-digit numeric string
}

export interface OtpResponse {
  success: boolean;
  message: string;
  expiresInSeconds: number;
  session?: AuthSession;
  mockDeliveryCode?: string; // Only present in development/demo mode
}

export type ConsentPurpose = 
  | 'MEDICINE_SEARCH_PROXIMITY'
  | 'PRESCRIPTION_OCR_ANALYSIS'
  | 'SMART_RESERVE_DISPENSING'
  | 'ANONYMIZED_DEMAND_INTELLIGENCE';

export interface ConsentRecord {
  id: string;
  userId: string;
  purpose: ConsentPurpose;
  version: string;
  granted: boolean;
  grantedAt: string;
  ipHash?: string;
}

export type PermissionType = 'location' | 'camera' | 'notifications';

export interface PermissionStatus {
  type: PermissionType;
  granted: boolean;
  denied: boolean;
  requestedAt?: string;
  canAskAgain: boolean;
}

export type AddressType = 'HOME' | 'PARENTS' | 'WORK' | 'OTHER';

export interface UserAddress {
  id: string;
  type: AddressType;
  label: string;
  recipientName: string;
  flatBuilding: string;
  streetArea: string;
  landmark?: string;
  city: string;
  pincode: string;
  state: string;
  coordinates?: {
    latitude: number;
    longitude: number;
  };
  isDefault: boolean;
}

export interface LocationPreset {
  city: string;
  locality: string;
  latitude: number;
  longitude: number;
  pincode: string;
}
