import StatsPageClient from '@/components/stats-page-client';
import { getEventById } from '@/lib/events';
import { notFound } from 'next/navigation';

export default async function StatsPage({ params }: { params: { id: string } }) {
  const event = await getEventById(params.id);

  if (!event) {
    notFound();
  }

  return <StatsPageClient event={event} />;
}
