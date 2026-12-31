export function getApiBaseUrl(): string {
  const configured = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
  if (configured) return configured.replace(/\/+$/, '');
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      return `${window.location.protocol}//${host}:4000`;
    }
  }
  return 'http://localhost:4000';
}

export interface ApiAuthUser {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  role: 'patient' | 'pharmacy_staff' | 'owner' | 'super_staff' | 'super_admin';
  pharmacyIds: string[];
}

export interface ApiAuthTokens {
  accessToken: string;
  refreshToken: string;
  user: ApiAuthUser;
}

class MedNivoApiClient {
  private accessToken: string | null = null;
  private isServerWarm = false;
  private warmupPromise: Promise<boolean> | null = null;

  setAccessToken(token: string | null) {
    this.accessToken = token;
  }

  getAccessToken(): string | null {
    return this.accessToken;
  }

  async ensureWarm(): Promise<boolean> {
    if (this.isServerWarm) return true;
    if (this.warmupPromise) return this.warmupPromise;
    if (typeof window === 'undefined') return true;
    this.warmupPromise = fetch(`${getApiBaseUrl()}/health`, { method: 'GET' })
      .then(r => {
        if (r.ok) {
          this.isServerWarm = true;
          this.openSaasEventSource();
          return true;
        }
        return false;
      })
      .catch(() => false)
      .finally(() => {
        this.warmupPromise = null;
      });
    return this.warmupPromise;
  }

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(init.headers as Record<string, string> | undefined),
    };
    if (this.accessToken && !headers['Authorization']) {
      headers['Authorization'] = `Bearer ${this.accessToken}`;
    }

    const baseUrl = getApiBaseUrl();
    const isLocalhost = baseUrl.includes('localhost') || baseUrl.includes('127.0.0.1');
    const requestTimeoutMs = isLocalhost ? 15000 : 45000;
    const retryDelays = isLocalhost ? [500, 1200] : [1000, 2500, 4500];
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= retryDelays.length; attempt++) {
      const controller = new AbortController();
      let timedOut = false;
      const timeoutId =
        typeof window !== 'undefined'
          ? window.setTimeout(() => {
              timedOut = true;
              controller.abort();
            }, requestTimeoutMs)
          : null;

      try {
        const res = await fetch(`${baseUrl}${path}`, {
          ...init,
          headers,
          signal: init.signal ?? controller.signal,
        });
        if (timeoutId !== null) window.clearTimeout(timeoutId);

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          const err = new Error(data?.message || data?.error || `HTTP ${res.status}`) as Error & {
            status?: number;
          };
          err.status = res.status;
          // Retry transient gateway/cold-start 502/503/504 responses
          if ((res.status === 502 || res.status === 503 || res.status === 504) && attempt < retryDelays.length) {
            lastError = err;
            await new Promise(r => setTimeout(r, retryDelays[attempt]));
            continue;
          }
          throw err;
        }
        this.isServerWarm = true;
        this.openSaasEventSource();
        return data as T;
      } catch (err: any) {
        if (timeoutId !== null) window.clearTimeout(timeoutId);
        const rawMsg = String(err?.message || '').toLowerCase();
        const isAbort = err?.name === 'AbortError' || rawMsg.includes('aborted');
        const isNetwork =
          err?.name === 'TypeError' ||
          rawMsg.includes('failed to fetch') ||
          rawMsg.includes('networkerror');

        if ((isNetwork || isAbort || timedOut) && attempt < retryDelays.length) {
          lastError = timedOut || isAbort
            ? new Error('Server is waking up from sleep. Please wait a moment and try again.')
            : err instanceof Error
              ? err
              : new Error(String(err));
          await new Promise(r => setTimeout(r, retryDelays[attempt]));
          continue;
        }

        if (timedOut || isAbort) {
          throw new Error('Server is waking up from sleep and timed out. Please try again in a few seconds.');
        }
        if (isNetwork) {
          throw new Error('Unable to reach MedNivo server. Please check your internet connection or try again in a few seconds.');
        }
        throw err;
      }
    }

    throw lastError || new Error('Unable to reach MedNivo server. Please try again.');
  }

  health() {
    return this.request<{ status: string; database: string; version: string }>('/health');
  }

  login(identifier: string, password: string) {
    return this.request<ApiAuthTokens>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    });
  }

  register(payload: {
    fullName: string;
    email?: string;
    phone?: string;
    password: string;
    role?: 'patient' | 'owner';
    pharmacyName?: string;
    city?: string;
    address?: string;
  }) {
    return this.request<ApiAuthTokens>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  sendEmailOtp(email: string, name?: string) {
    return this.request<{
      ok: boolean;
      email: string;
      deliveryMode: 'smtp' | 'preview';
      previewOtp?: string;
      error?: string;
    }>('/auth/send-email-otp', {
      method: 'POST',
      body: JSON.stringify({ email, name }),
    });
  }

  verifyEmailOtp(email: string, otp: string) {
    return this.request<{
      ok: boolean;
      email: string;
      name?: string;
      accessToken?: string;
      refreshToken?: string;
      user?: ApiAuthUser;
      error?: string;
    }>('/auth/verify-email-otp', {
      method: 'POST',
      body: JSON.stringify({ email, otp }),
    });
  }

  getPharmacies(lat?: number, lng?: number) {
    const q = new URLSearchParams();
    if (lat !== undefined) q.set('lat', String(lat));
    if (lng !== undefined) q.set('lng', String(lng));
    const qs = q.toString();
    return this.request<{ pharmacies: any[] }>(`/pharmacies${qs ? `?${qs}` : ''}`);
  }

  getProducts(search?: string, category?: string) {
    const q = new URLSearchParams();
    if (search) q.set('search', search);
    if (category) q.set('category', category);
    const qs = q.toString();
    return this.request<{ products: any[] }>(`/products${qs ? `?${qs}` : ''}`);
  }

  getAvailability(params: { productId?: string; pharmacyId?: string; lat?: number; lng?: number }) {
    const q = new URLSearchParams();
    if (params.productId) q.set('productId', params.productId);
    if (params.pharmacyId) q.set('pharmacyId', params.pharmacyId);
    if (params.lat !== undefined) q.set('lat', String(params.lat));
    if (params.lng !== undefined) q.set('lng', String(params.lng));
    return this.request<{ staleThresholdMinutes: number; results: any[] }>(`/availability?${q.toString()}`);
  }

  createReservation(
    payload: {
      pharmacyId: string;
      planId?: string;
      requestId?: string;
      items: Array<{ productId: string; quantity: number }>;
    },
    idempotencyKey?: string
  ) {
    return this.request<{ reservation: any; idempotentReplay: boolean }>('/reservations', {
      method: 'POST',
      headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
      body: JSON.stringify({ ...payload, idempotencyKey }),
    });
  }

  cancelReservation(id: string) {
    return this.request<{ reservation: any }>(`/reservations/${encodeURIComponent(id)}/cancel`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
  }

  redeemReservationQr(qrToken: string, pharmacyId: string) {
    return this.request<{ reservation: any; order: any }>('/reservations/redeem-qr', {
      method: 'POST',
      body: JSON.stringify({ qrToken, pharmacyId }),
    });
  }

  getSaasState<T>() {
    return this.request<T & { empty?: boolean }>('/api/saas-state');
  }

  saveSaasState(state: unknown) {
    return this.request<{ ok: boolean }>('/api/saas-state', {
      method: 'POST',
      body: JSON.stringify(state),
    });
  }

  private saasListeners = new Set<() => void>();
  private saasEventSource: EventSource | null = null;
  private sseReconnectTimer: number | null = null;

  private openSaasEventSource() {
    if (
      typeof EventSource === 'undefined' ||
      !this.isServerWarm ||
      this.saasEventSource ||
      this.saasListeners.size === 0
    ) {
      return;
    }
    const source = new EventSource(`${getApiBaseUrl()}/events/saas`);
    const notifyAll = () => {
      this.saasListeners.forEach(cb => {
        try {
          cb();
        } catch {
          // ignore listener error
        }
      });
    };
    source.addEventListener('saas_state_updated', notifyAll);
    source.addEventListener('inventory_changed', notifyAll);
    source.addEventListener('reservation_changed', notifyAll);
    source.onerror = () => {
      source.close();
      if (this.saasEventSource === source) {
        this.saasEventSource = null;
      }
      if (this.saasListeners.size > 0 && typeof window !== 'undefined' && this.sseReconnectTimer === null) {
        this.sseReconnectTimer = window.setTimeout(() => {
          this.sseReconnectTimer = null;
          this.openSaasEventSource();
        }, 30000);
      }
    };
    this.saasEventSource = source;
  }

  subscribeSaasEvents(onUpdate: () => void): () => void {
    if (typeof EventSource === 'undefined') return () => {};
    this.saasListeners.add(onUpdate);
    this.openSaasEventSource();
    return () => {
      this.saasListeners.delete(onUpdate);
      if (this.saasListeners.size === 0) {
        if (this.sseReconnectTimer !== null && typeof window !== 'undefined') {
          window.clearTimeout(this.sseReconnectTimer);
          this.sseReconnectTimer = null;
        }
        if (this.saasEventSource) {
          this.saasEventSource.close();
          this.saasEventSource = null;
        }
      }
    };
  }

  sendMobileOtp(phone: string) {
    return this.request<{ ok: boolean; phone: string; provider: string }>('/auth/send-mobile-otp', {
      method: 'POST',
      body: JSON.stringify({ phone }),
    });
  }

  verifyMobileOtp(phone: string, otp: string, fullName?: string) {
    return this.request<{ ok: boolean; accessToken: string; refreshToken: string; user: ApiAuthUser }>(
      '/auth/verify-mobile-otp',
      {
        method: 'POST',
        body: JSON.stringify({ phone, otp, fullName }),
      }
    );
  }

  googleAuth(payload: { idToken?: string; code?: string; redirectUri?: string; accessToken?: string }) {
    return this.request<{
      ok: boolean;
      email: string;
      name: string;
      accessToken: string;
      refreshToken: string;
      user: ApiAuthUser;
    }>('/auth/google', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  extractPrescriptionOcr(payload: { imageBase64: string; mimeType?: string }) {
    return this.request<{
      ok: boolean;
      data: {
        medicines: Array<{
          medicine: string;
          strength: string;
          form: string;
          quantity: number;
          dosageInstructions?: string;
          confidence: number;
          requires_review: boolean;
        }>;
        doctorName?: string;
        patientName?: string;
        notes?: string;
      };
    }>('/prescriptions/ocr', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  getFulfilment(requestId: string) {
    return this.request<any>(`/fulfilment/${encodeURIComponent(requestId)}`);
  }

  initFulfilmentPlan(requestId: string) {
    return this.request<any>(`/fulfilment/${encodeURIComponent(requestId)}/plan`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
  }

  rejectFulfilmentItem(
    requestId: string,
    payload: { pharmacyId: string; productId: string; reason: string }
  ) {
    return this.request<any>(`/fulfilment/${encodeURIComponent(requestId)}/reject-item`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  resetDemo() {
    return this.request<any>('/admin/reset-demo', {
      method: 'POST',
      body: JSON.stringify({}),
    });
  }

  runOrchestrator(payload: { requestId?: string; textFallback?: string; items?: any[] }) {
    return this.request<any>('/orchestrator/run', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  getAgentTrace(requestId: string) {
    return this.request<{ requestId: string; totalSteps: number; trace: any[] }>(
      `/orchestrator/trace/${encodeURIComponent(requestId)}`
    );
  }

  askPharmacyAssistant(pharmacyId: string, question: string) {
    return this.request<{
      ok: boolean;
      pharmacyId: string;
      mode: string;
      toolUsed: string;
      period: string;
      dataSource: string;
      hasData: boolean;
      answer: string;
      rows: unknown[];
    }>(`/pharmacies/${encodeURIComponent(pharmacyId)}/assistant`, {
      method: 'POST',
      body: JSON.stringify({ question }),
    });
  }

  subscribePatientEvents(
    requestId: string,
    onEvent: (
      eventType: 'connected' | 'plan_created' | 'plan_replanned' | 'demo_reset' | 'agent_step',
      data: any
    ) => void
  ): () => void {
    if (typeof EventSource === 'undefined') return () => {};
    const token = this.getAccessToken();
    if (!token) return () => {};
    const url = `${getApiBaseUrl()}/events/patient/${encodeURIComponent(requestId)}?token=${encodeURIComponent(token)}`;
    const source = new EventSource(url);

    const handleConnected = (e: MessageEvent) => {
      try {
        onEvent('connected', JSON.parse(e.data));
      } catch {
        onEvent('connected', {});
      }
    };
    const handleCreated = (e: MessageEvent) => {
      try {
        onEvent('plan_created', JSON.parse(e.data));
      } catch {
        // ignore
      }
    };
    const handleReplanned = (e: MessageEvent) => {
      try {
        onEvent('plan_replanned', JSON.parse(e.data));
      } catch {
        // ignore
      }
    };
    const handleReset = (e: MessageEvent) => {
      try {
        onEvent('demo_reset', JSON.parse(e.data));
      } catch {
        // ignore
      }
    };
    const handleAgentStep = (e: MessageEvent) => {
      try {
        onEvent('agent_step', JSON.parse(e.data));
      } catch {
        // ignore
      }
    };

    source.addEventListener('connected', handleConnected);
    source.addEventListener('plan_created', handleCreated);
    source.addEventListener('plan_replanned', handleReplanned);
    source.addEventListener('demo_reset', handleReset);
    source.addEventListener('agent_step', handleAgentStep);

    return () => {
      source.removeEventListener('connected', handleConnected);
      source.removeEventListener('plan_created', handleCreated);
      source.removeEventListener('plan_replanned', handleReplanned);
      source.removeEventListener('demo_reset', handleReset);
      source.removeEventListener('agent_step', handleAgentStep);
      source.close();
    };
  }

  async registerPharmacy(payload: {
    pharmacyName: string;
    ownerName: string;
    mobileNumber: string;
    email?: string;
    location: string;
    district?: string;
    city: string;
    state: string;
    pincode: string;
    drugLicenseNumber: string;
    gstNumber: string;
    licenseDocumentName?: string;
    licenseDocumentData?: string;
    openingHours?: string;
    deliverySupported?: boolean;
    planTier?: string;
  }): Promise<{
    registration: {
      id: string;
      pharmacyName: string;
      ownerName: string;
      mobileNumber: string;
      district: string;
      city: string;
      state: string;
      status: string;
      validationScore: number;
      createdAt: string;
    };
    message: string;
  }> {
    return this.request('/pharmacies/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async getPharmacyRegistrationStatus(params: { id?: string; mobile?: string }): Promise<{
    registration: RegisteredPharmacyRecord;
  }> {
    const qs = new URLSearchParams();
    if (params.id) qs.set('id', params.id);
    if (params.mobile) qs.set('mobile', params.mobile);
    return this.request(`/pharmacies/registration-status?${qs.toString()}`);
  }

  async resubmitPharmacyDocument(
    id: string,
    payload: {
      licenseDocumentName: string;
      licenseDocumentData: string;
      drugLicenseNumber?: string;
      gstNumber?: string;
    }
  ): Promise<{ registration: { id: string; pharmacyName: string; status: string; validationScore: number } }> {
    return this.request(`/pharmacies/registrations/${encodeURIComponent(id)}/resubmit-document`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async listPharmacyRegistrations(status?: string): Promise<{
    registrations: RegisteredPharmacyRecord[];
  }> {
    const qs = status ? `?status=${encodeURIComponent(status)}` : '';
    return this.request(`/pharmacies/registrations${qs}`);
  }

  async approvePharmacyRegistration(
    id: string,
    payload: { staffName?: string; planTier?: string } = {}
  ): Promise<{ registration: RegisteredPharmacyRecord; pharmacy: { id: string; name: string } }> {
    return this.request(`/pharmacies/registrations/${encodeURIComponent(id)}/approve`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async rejectPharmacyRegistration(
    id: string,
    payload: { reason: string; staffName?: string }
  ): Promise<{ registration: RegisteredPharmacyRecord }> {
    return this.request(`/pharmacies/registrations/${encodeURIComponent(id)}/reject`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async requestPharmacyDocument(
    id: string,
    payload: { documentName: string; note?: string; staffName?: string }
  ): Promise<{ registration: RegisteredPharmacyRecord }> {
    return this.request(`/pharmacies/registrations/${encodeURIComponent(id)}/request-document`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async getApprovedPharmaciesDirectory(): Promise<{
    pharmacies: Array<{
      id: string;
      pharmacyId: string | null;
      pharmacyName: string;
      ownerName: string;
      mobileNumber: string;
      location: string;
      district: string;
      city: string;
      state: string;
      pincode: string;
      drugLicenseNumber: string;
      gstNumber: string;
      openingHours: string | null;
      deliverySupported: boolean;
      planTier: string;
      approvedAt: string | null;
      lat: number;
      lng: number;
    }>;
  }> {
    return this.request('/pharmacies/approved-directory');
  }

  async setupPharmacyOwner(
    id: string,
    payload: {
      ownerName: string;
      employeeCount: number;
      ownerEmail: string;
      ownerPassword: string;
    }
  ): Promise<{
    pharmacyId: string;
    ownerName: string;
    ownerEmail: string;
    employeeCount: number;
  }> {
    return this.request(`/pharmacies/registrations/${encodeURIComponent(id)}/setup-owner`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async verifyPharmacyOwnerLogin(
    id: string,
    payload: { email: string; password: string }
  ): Promise<{
    verified: boolean;
    pharmacyId: string;
    ownerName: string;
    ownerEmail: string;
  }> {
    return this.request(`/pharmacies/registrations/${encodeURIComponent(id)}/verify-owner-login`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async listPharmacyDistributors(pharmacyId: string): Promise<{
    distributors: Array<{ id: string; pharmacyId: string; name: string; createdAt: string }>;
  }> {
    return this.request(`/pharmacies/${encodeURIComponent(pharmacyId)}/distributors`);
  }

  async savePharmacyDistributor(
    pharmacyId: string,
    name: string
  ): Promise<{ distributor: { id: string; pharmacyId: string; name: string } }> {
    return this.request(`/pharmacies/${encodeURIComponent(pharmacyId)}/distributors`, {
      method: 'POST',
      body: JSON.stringify({ name }),
    });
  }

  async ownerLogin(payload: { email: string; password: string }): Promise<{
    verified: boolean;
    pharmacyId: string;
    ownerName: string;
    ownerEmail: string;
  }> {
    return this.request('/pharmacies/owner-login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async publishPharmacyMedicine(
    pharmacyId: string,
    payload: {
      id: string;
      brandName: string;
      genericComposition?: string;
      strength?: string;
      dosageForm?: string;
      packSize?: string;
      mrp: number;
      sellingPrice: number;
      quantity: number;
      batchNumber?: string;
      expiryDate?: string;
      manufacturer?: string;
      categoryName?: string;
    }
  ): Promise<{ ok: boolean }> {
    return this.request(`/pharmacies/${encodeURIComponent(pharmacyId)}/inventory/publish`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }
}

export interface ValidationChecklistItem {
  key: string;
  label: string;
  passed: boolean;
  points: number;
  maxPoints: number;
  detail: string;
}

export interface RegisteredPharmacyRecord {
  id: string;
  pharmacyName: string;
  ownerName: string;
  mobileNumber: string;
  email: string | null;
  location: string;
  district: string;
  city: string;
  state: string;
  pincode: string;
  drugLicenseNumber: string;
  gstNumber: string;
  licenseDocumentName: string | null;
  licenseDocumentData?: string | null;
  openingHours: string | null;
  deliverySupported: boolean;
  planTier: string;
  validationScore: number;
  validationChecklist: ValidationChecklistItem[] | null;
  status: 'PENDING_VERIFICATION' | 'DOCUMENT_REQUESTED' | 'APPROVED' | 'REJECTED' | string;
  rejectionReason: string | null;
  requestedDocument: string | null;
  requestedDocumentMessage: string | null;
  requestedByStaffName: string | null;
  reviewedByStaffName: string | null;
  approvedAt: string | null;
  pharmacyId: string | null;
  ownerConfigured?: boolean;
  createdAt: string;
  ordersCount?: number;
  deliveriesCount?: number;
  activeProductsCount?: number;
}

export const mednivoApi = new MedNivoApiClient();

// Proactively wake up the API server & PostgreSQL pool on page load to eliminate first-login latency
if (typeof window !== 'undefined') {
  void mednivoApi.ensureWarm();
}
