import { publicApiUrl } from '../../config/publicUrls.mjs';

interface LegalDocument {
  title: string;
  text: string;
}

interface ActivationLegalDocuments {
  version: string;
  terms: LegalDocument;
  privacy: LegalDocument;
}

type ActivationResult =
  | 'activated'
  | 'invalid-link'
  | 'invalid-password'
  | 'legal-required'
  | 'legal-outdated'
  | 'unavailable';

export function readActivationToken(fragment: string): string | null {
  const match = /^#(?:token=)?([a-f0-9]{64})$/.exec(fragment);
  return match?.[0] === fragment ? match[1] ?? null : null;
}

function readLegalDocument(value: unknown) {
  if (!value || typeof value !== 'object') return null;
  const document = value as Record<string, unknown>;
  const { documentCode, version, title, contentMarkdown } = document;
  if (typeof documentCode !== 'string' || typeof version !== 'string' || !version.trim()
      || version.length > 30 || typeof title !== 'string' || !title.trim()
      || typeof contentMarkdown !== 'string' || !contentMarkdown.trim()) return null;
  return { documentCode, version, content: { title, text: contentMarkdown } };
}

export function createCompanyActivationApi(
  apiBase: string,
  allowLocalHttp: boolean,
  fetcher: typeof fetch = fetch,
) {
  return {
    async loadLegal(): Promise<ActivationLegalDocuments | null> {
      try {
        const response = await fetcher(publicApiUrl(apiBase, '/public/legal/documents', allowLocalHttp), {
          credentials: 'omit',
          cache: 'no-store',
          signal: AbortSignal.timeout(12000),
        });
        if (!response.ok) return null;
        const body: unknown = await response.json();
        if (!Array.isArray(body)) return null;
        const documents = body.map(readLegalDocument);
        const terms = documents.find(document => document?.documentCode === 'TERMS_OF_SERVICE');
        const privacy = documents.find(document => document?.documentCode === 'PRIVACY_POLICY');
        return terms && privacy
          ? { version: terms.version, terms: terms.content, privacy: privacy.content }
          : null;
      } catch {
        return null;
      }
    },

    async activate(token: string, password: string, acceptedVersion: string | null): Promise<ActivationResult> {
      try {
        const consent = acceptedVersion ? { legalAccepted: true, legalVersion: acceptedVersion } : {};
        const response = await fetcher(publicApiUrl(apiBase, '/public/company-activation', allowLocalHttp), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token, password, ...consent }),
          credentials: 'omit',
          cache: 'no-store',
          signal: AbortSignal.timeout(15000),
        });
        if (response.status === 204) return 'activated';
        if (response.status === 404) return 'invalid-link';
        const error = await response.json().catch(() => null);
        if (response.status === 409) {
          if (error?.code === 'INVITATION_INVALID_OR_EXPIRED') return 'invalid-link';
          if (error?.code === 'LEGAL_VERSION_OUTDATED') return 'legal-outdated';
        }
        if (response.status === 400) {
          return error?.code === 'LEGAL_ACCEPTANCE_REQUIRED' ? 'legal-required' : 'invalid-password';
        }
      } catch {
        return 'unavailable';
      }
      return 'unavailable';
    },
  };
}
