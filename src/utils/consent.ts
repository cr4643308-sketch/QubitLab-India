export type ConsentChoice = 'accepted' | 'essential';

export interface StoredConsentRecord {
  choice: ConsentChoice;
  legalAccepted: boolean;
  acceptedAt: string;
  version: number;
}

const CONSENT_STORAGE_KEY = 'qubitlab_storage_consent_v1';
const LEGAL_CONSENT_KEY = 'qubitlab_legal_consent_v2';
const CONSENT_EVENT_NAME = 'qubitlab:consent-updated';
const CURRENT_POLICY_VERSION = 2;

export function getStoredConsentRecord(): StoredConsentRecord | null {
  try {
    const raw = localStorage.getItem(LEGAL_CONSENT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredConsentRecord>;
      if (
        parsed &&
        parsed.legalAccepted === true &&
        (parsed.choice === 'accepted' || parsed.choice === 'essential')
      ) {
        return {
          choice: parsed.choice,
          legalAccepted: true,
          acceptedAt:
            typeof parsed.acceptedAt === 'string'
              ? parsed.acceptedAt
              : new Date().toISOString(),
          version:
            typeof parsed.version === 'number'
              ? parsed.version
              : CURRENT_POLICY_VERSION,
        };
      }
    }

    // Legacy fallback: honor prior banner choice cleanly if user already decided
    const legacy = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (legacy === 'accepted' || legacy === 'essential') {
      return {
        choice: legacy,
        legalAccepted: true,
        acceptedAt: new Date().toISOString(),
        version: 1,
      };
    }

    return null;
  } catch {
    return null;
  }
}

export function getStoredConsent(): ConsentChoice | null {
  return getStoredConsentRecord()?.choice ?? null;
}

export function hasAcceptedLegalGate(): boolean {
  return getStoredConsentRecord()?.legalAccepted === true;
}

export function setStoredConsent(
  choice: ConsentChoice,
  legalAccepted = true
): StoredConsentRecord {
  const record: StoredConsentRecord = {
    choice,
    legalAccepted,
    acceptedAt: new Date().toISOString(),
    version: CURRENT_POLICY_VERSION,
  };
  try {
    localStorage.setItem(CONSENT_STORAGE_KEY, choice);
    localStorage.setItem(LEGAL_CONSENT_KEY, JSON.stringify(record));
    window.dispatchEvent(
      new CustomEvent<StoredConsentRecord>(CONSENT_EVENT_NAME, {
        detail: record,
      })
    );
  } catch {
    // ignore storage errors in restricted browsing modes
  }
  return record;
}

export function clearStoredConsent(): void {
  try {
    localStorage.removeItem(CONSENT_STORAGE_KEY);
    localStorage.removeItem(LEGAL_CONSENT_KEY);
    window.dispatchEvent(
      new CustomEvent<null>(CONSENT_EVENT_NAME, { detail: null })
    );
  } catch {
    // ignore storage errors
  }
}

export function subscribeToConsentChanges(
  handler: (record: StoredConsentRecord | null) => void
): () => void {
  const onUpdate = (e: Event) => {
    const custom = e as CustomEvent<StoredConsentRecord | null>;
    handler(custom.detail ?? getStoredConsentRecord());
  };
  const onStorage = (e: StorageEvent) => {
    if (e.key === LEGAL_CONSENT_KEY || e.key === CONSENT_STORAGE_KEY) {
      handler(getStoredConsentRecord());
    }
  };
  window.addEventListener(CONSENT_EVENT_NAME, onUpdate);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(CONSENT_EVENT_NAME, onUpdate);
    window.removeEventListener('storage', onStorage);
  };
}

export function canTrackAnalytics(): boolean {
  return getStoredConsent() === 'accepted';
}
