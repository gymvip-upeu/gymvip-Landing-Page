import { publicApiUrl } from '../../config/publicUrls.mjs';
export function publicImageUrl(value: unknown, apiBase: string): string | null {
  if (typeof value !== 'string' || !value) return null;
  try {
    const managed = /^\/api\/v1\/public\/media\/[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(value);
    const url = managed ? new URL(publicApiUrl(apiBase, value)) : new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}
export type PublicService = { title: string; description: string; imageUrl: string; videoUrl: string };
export function readPublicServices(value: unknown, legacy: unknown): PublicService[] {
  const parse = (input: unknown): unknown => { try { return typeof input === 'string' ? JSON.parse(input) : input; } catch { return []; } };
  const structured = parse(value);
  if (Array.isArray(structured) && structured.length) return structured.filter(item => item && typeof item.title === 'string').map(item => ({
    title: item.title, description: typeof item.description === 'string' ? item.description : '',
    imageUrl: typeof item.imageUrl === 'string' ? item.imageUrl : '', videoUrl: typeof item.videoUrl === 'string' ? item.videoUrl : '',
  }));
  const amenities = parse(legacy);
  return Array.isArray(amenities) ? amenities.filter(item => typeof item === 'string').map(title => ({ title, description: '', imageUrl: '', videoUrl: '' })) : [];
}
