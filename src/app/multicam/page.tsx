
import { getEvents } from '@/lib/events';
import MulticamPageClient from '@/components/multicam-page-client';
import { getAds } from '@/lib/ads';
import type { Ad } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function MulticamPage() {
  const [allEvents, ads] = await Promise.all([
    getEvents(),
    getAds(),
  ]);

  const adToShow: Ad | null = ads.length > 0 ? ads[0] : null;

  return (
    <MulticamPageClient events={allEvents} ad={adToShow} />
  );
}
