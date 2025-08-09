import { getThreadById, getPostsByThread } from '@/lib/forum';
import { notFound } from 'next/navigation';
import ThreadPageClient from '@/components/foro/thread-page-client';

export default async function ThreadPage({ params }: { params: { 'team-slug': string, threadId: string } }) {
    const { 'team-slug': forumSlug, threadId } = params;

    const [thread, posts] = await Promise.all([
        getThreadById(threadId, forumSlug),
        getPostsByThread(threadId, forumSlug),
    ]);

    if (!thread) {
        notFound();
    }
    
    return (
        <div className="container mx-auto max-w-4xl">
            <ThreadPageClient thread={thread} posts={posts} forumSlug={forumSlug} />
        </div>
    );
}
