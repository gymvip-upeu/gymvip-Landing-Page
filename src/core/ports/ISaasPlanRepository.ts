import type { SaasPlan } from '../models/SaasPlan';

export interface ISaasPlanRepository {
  listActive(signal: AbortSignal): Promise<SaasPlan[]>;
}
