
import HomePageClient from '@/components/home-page-client';
import { getEvents } from '@/lib/events';
import { getCategories } from '@/lib/categories';
import { getAds } from '@/lib/ads';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const [allEvents, categoriesData, ads] = await Promise.all([
    getEvents(), 
    getCategories(),
    getAds()
  ]);

  // The filtering for "Today" is now handled client-side in HomePageClient
  // to avoid hydration mismatches between server and client timezones.

  return (
    <div className="w-full">
      <HomePageClient 
        allEvents={allEvents}
        categories={categoriesData.map(c => c.name)}
        ads={ads}
      />
    </div>
  );
}
