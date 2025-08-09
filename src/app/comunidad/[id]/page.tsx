
import CommunityEventViewer from '@/components/community-event-viewer';
import { getCommunityEventById } from '@/lib/community';
import { notFound } from 'next/navigation';
import PasswordProtectedEvent from '@/components/password-protected-event';
import { cleanupExpiredCommunityEventsAction } from '../actions';

export default async function CommunityEventPage({ params }: { params: { id:string } }) {
  // Trigger cleanup just in case, doesn't hurt.
  cleanupExpiredCommunityEventsAction();
  
  const event = await getCommunityEventById(params.id);

  if (!event) {
    notFound();
  }

  if (event.isPrivate && event.password) {
    return (
        <div className="max-w-7xl mx-auto w-full">
            <PasswordProtectedEvent event={event} />
        </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto w-full">
        <CommunityEventViewer event={event} />
    </div>
  );
}
