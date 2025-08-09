import MulticamEventViewer from '@/components/multicam-event-viewer';
import { getEventById } from '@/lib/events';
import { notFound } from 'next/navigation';
import { getAds } from '@/lib/ads';
import type { Ad } from '@/lib/types';

export default async function MulticamEventPage({ params }: { params: { id: string } }) {
  const [event, ads] = await Promise.all([
    getEventById(params.id),
    getAds(),
  ]);

  if (!event || !event.isMulticam) {
    notFound();
  }

  const adToShow: Ad | null = ads.length > 0 ? ads[0] : null;

  return (
    <div className="max-w-7xl mx-auto w-full">
      <MulticamEventViewer event={event} ad={adToShow} />
    </div>
  );
}
