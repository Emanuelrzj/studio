
// This is a server-side redirect component.
// It finds the correct forumSlug for a given threadId and redirects.
import { getThreadById } from '@/lib/forum';
import { redirect } from 'next/navigation';
import { notFound } from 'next/navigation';

export default async function ThreadRedirectPage({ params }: { params: { threadId: string } }) {
  const { threadId } = params;
  const thread = await getThreadById(threadId);

  if (!thread) {
    notFound();
  }

  redirect(`/foro/${thread.forumSlug}/${thread.id}`);
  
  // This return is technically unreachable but required by TypeScript
  return null;
}
