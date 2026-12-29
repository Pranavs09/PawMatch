import type { CaregiverListItem, ServiceType } from '@/types/domain';
import { getSupabase } from '@/services/supabase/client';

export interface CaregiverSearchFilters {
  serviceType?: ServiceType;
  maxPriceCents?: number;
  minRating?: number;
}

export async function searchCaregivers(filters: CaregiverSearchFilters = {}): Promise<CaregiverListItem[]> {
  const supabase = getSupabase();

  let cgQuery = supabase.from('caregiver_profiles').select('user_id, headline, rating_avg, rating_count').order('rating_avg', {
    ascending: false,
  });

  if (filters.minRating != null) {
    cgQuery = cgQuery.gte('rating_avg', filters.minRating);
  }

  const { data: caregivers, error: cgError } = await cgQuery;
  if (cgError) throw cgError;
  if (!caregivers?.length) return [];

  const ids = caregivers.map((c) => c.user_id);

  const { data: profiles, error: pError } = await supabase
    .from('profiles')
    .select('id, display_name, avatar_url, city, latitude, longitude')
    .in('id', ids);
  if (pError) throw pError;

  const { data: serviceRows, error: sError } = await supabase
    .from('caregiver_services')
    .select('id, caregiver_id, service_type, base_price_cents, title, active')
    .in('caregiver_id', ids)
    .eq('active', true);
  if (sError) throw sError;

  type SvcRow = NonNullable<typeof serviceRows>[number];
  const profileById = new Map((profiles ?? []).map((p) => [p.id, p]));
  const servicesByCaregiver = new Map<string, SvcRow[]>();

  for (const s of serviceRows ?? []) {
    const list = servicesByCaregiver.get(s.caregiver_id) ?? [];
    list.push(s);
    servicesByCaregiver.set(s.caregiver_id, list);
  }

  const items: CaregiverListItem[] = [];

  for (const cg of caregivers) {
    const p = profileById.get(cg.user_id);
    if (!p) continue;

    let svc = servicesByCaregiver.get(cg.user_id) ?? [];
    if (filters.serviceType) {
      svc = svc.filter((x) => x.service_type === filters.serviceType);
    }
    if (filters.maxPriceCents != null) {
      svc = svc.filter((x) => x.base_price_cents <= filters.maxPriceCents!);
    }
    if ((filters.serviceType || filters.maxPriceCents != null) && svc.length === 0) {
      continue;
    }

    items.push({
      user_id: cg.user_id,
      display_name: p.display_name,
      avatar_url: p.avatar_url,
      city: p.city,
      headline: cg.headline,
      rating_avg: Number(cg.rating_avg),
      rating_count: cg.rating_count,
      latitude: p.latitude,
      longitude: p.longitude,
      services: svc.map((x) => ({
        id: x.id,
        service_type: x.service_type as CaregiverListItem['services'][number]['service_type'],
        base_price_cents: x.base_price_cents,
        title: x.title,
      })),
    });
  }

  return items;
}

export async function fetchCaregiverDetail(userId: string) {
  const supabase = getSupabase();

  const [{ data: profile, error: pe }, { data: cg, error: cge }, { data: svc, error: se }, { data: gal, error: ge }] =
    await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
      supabase.from('caregiver_profiles').select('*').eq('user_id', userId).maybeSingle(),
      supabase.from('caregiver_services').select('*').eq('caregiver_id', userId).eq('active', true),
      supabase.from('caregiver_gallery').select('*').eq('caregiver_id', userId).order('sort_order'),
    ]);

  if (pe) throw pe;
  if (cge) throw cge;
  if (se) throw se;
  if (ge) throw ge;

  return { profile, caregiver: cg, services: svc ?? [], gallery: gal ?? [] };
}
