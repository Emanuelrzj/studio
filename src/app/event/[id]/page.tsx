import EventPageClient from '@/components/event-page-client';
import { getEventById } from '@/lib/events';
import { getAds } from '@/lib/ads';
import type { Ad } from '@/lib/types';
import { notFound, redirect } from 'next/navigation';

export default async function EventPage({ params }: { params: { id:string } }) {
  const [event, ads] = await Promise.all([
    getEventById(params.id),
    getAds(),
  ]);

  if (!event) {
    notFound();
  }
  
  // If the event is multicam, redirect to the new multicam viewer page.
  if (event.isMulticam) {
    redirect(`/multicam/${event.id}`);
  }

  const adToShow: Ad | null = ads.length > 0 ? ads[0] : null;

  return (
    <div className="max-w-7xl mx-auto w-full">
        <EventPageClient event={event} ad={adToShow} />
    </div>
  );
}
