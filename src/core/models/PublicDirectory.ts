export interface PublishedGym {
  id: string;
  name: string;
  href: string;
  locations: string[];
}

/** The public endpoint exposes published profiles, never the private customer roster. */
export function readPublishedDirectory(input: unknown): {
  gyms: PublishedGym[]; branchCount: number; cities: string[];
} {
  if (!Array.isArray(input)) throw new Error('Invalid public directory');
  const gyms = new Map<string, PublishedGym>();
  const branches = new Set<string>();
  const cities = new Set<string>();
  for (const raw of input) {
    if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string' || !raw.id.trim() ||
      typeof raw.name !== 'string' || !raw.name.trim() ||
      (raw.branches !== undefined && !Array.isArray(raw.branches))) {
      throw new Error('Invalid public profile');
    }
    if (gyms.has(raw.id)) continue;
    const locations = new Set<string>();
    for (const branch of raw.branches || []) {
      if (!branch || typeof branch !== 'object' || typeof branch.name !== 'string' || !branch.name.trim()) {
        throw new Error('Invalid public branch');
      }
      const fields = ['name', 'district', 'city', 'address'].map(key =>
        typeof branch[key] === 'string' ? branch[key].trim() : '');
      const key = typeof branch.id === 'string' && branch.id ? branch.id : JSON.stringify(fields);
      branches.add(JSON.stringify([raw.id, key]));
      locations.add([fields[1], fields[2]].filter(Boolean).join(', ') || fields[0]);
      if (fields[2]) cities.add(fields[2]);
    }
    gyms.set(raw.id, {
      id: raw.id, name: raw.name.trim(),
      href: '/gimnasios/ficha?gym=' + encodeURIComponent(typeof raw.slug === 'string' && raw.slug ? raw.slug : raw.id),
      locations: [...locations],
    });
  }
  return { gyms: [...gyms.values()], branchCount: branches.size, cities: [...cities].sort() };
}

export function platformWhatsAppUrl(phone?: string): string | null {
  if (!phone || !/^\+?[\d\s()-]+$/.test(phone)) return null;
  const digits = phone.replace(/\D/g, '');
  if (!/^[1-9]\d{9,14}$/.test(digits)) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent('Hola, quisiera información sobre la plataforma GYM VIP.')}`;
}
