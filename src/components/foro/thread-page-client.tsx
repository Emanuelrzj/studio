
'use client';

import type { ForumThread, ForumPost } from '@/lib/types';
import { Separator } from '@/components/ui/separator';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import * as React from 'react';
import { Button } from '@/components/ui/button';
import PostCard from '@/components/foro/post-card';
import dynamic from 'next/dynamic';
import { Skeleton } from '@/components/ui/skeleton';
import PostWithReplies from '@/components/foro/post-with-replies';

const CreateReplyForm = dynamic(
    () => import('@/components/foro/forum-components').then(mod => mod.CreateReplyForm),
    { 
        ssr: false,
        loading: () => <div className="p-4"><Skeleton className="w-full h-24" /></div>
    }
);

interface ThreadPageClientProps {
    thread: ForumThread;
    posts: ForumPost[];
    forumSlug: string;
}

const buildPostTree = (posts: ForumPost[]): ForumPost[] => {
    // Sort ascending to ensure parents are processed before children
    const sortedPosts = [...posts].sort((a,b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    const postMap = new Map<string, ForumPost & { replies: ForumPost[] }>();
    const rootPosts: (ForumPost & { replies: ForumPost[] })[] = [];

    sortedPosts.forEach(post => {
        const postWithReplies = { ...post, replies: [] };
        postMap.set(post.id, postWithReplies);

        if (post.parentId && postMap.has(post.parentId)) {
            postMap.get(post.parentId)!.replies.push(postWithReplies);
        } else {
            rootPosts.push(postWithReplies);
        }
    });

    // Now sort root posts and all replies descending (newest first)
    const sortDescending = (a: ForumPost, b: ForumPost) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();

    function sortAllReplies(nodes: (ForumPost & { replies: ForumPost[] })[]) {
        nodes.sort(sortDescending);
        nodes.forEach(node => {
            if (node.replies && node.replies.length > 0) {
                sortAllReplies(node.replies);
            }
        });
    }
    
    sortAllReplies(rootPosts);
    
    return rootPosts;
};


export default function ThreadPageClient({ thread: initialThread, posts: initialPosts, forumSlug }: ThreadPageClientProps) {
    const [thread, setThread] = React.useState(initialThread);
    const [posts, setPosts] = React.useState(initialPosts);

    const threadedPosts = React.useMemo(() => buildPostTree(posts), [posts]);
    
    const handleThreadUpdate = (updatedThread: ForumThread) => {
        setThread(updatedThread);
    };

    const handlePostUpdate = (updatedPost: ForumPost) => {
        setPosts(prevPosts => 
            prevPosts.map(p => p.id === updatedPost.id ? updatedPost : p)
        );
    };


    return (
        <div className="py-10 space-y-6">
            <div>
                <Button variant="ghost" asChild className="mb-4">
                    <Link href={`/foro`}>
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Volver al Feed
                    </Link>
                </Button>
                <div className="border rounded-lg overflow-hidden">
                    <PostCard post={thread} isLink={false} onUpdate={handleThreadUpdate} />
                </div>
            </div>

            <div className="space-y-4">
                <h3 className="text-lg font-bold">Respuestas</h3>
                <div className="border rounded-lg p-4">
                    <CreateReplyForm threadId={thread.id} forumSlug={forumSlug} />
                </div>
            </div>

            <div className="space-y-4 mt-6">
                {threadedPosts.map((post) => (
                    <PostWithReplies 
                        key={post.id} 
                        post={post} 
                        threadId={thread.id} 
                        forumSlug={forumSlug} 
                        level={0}
                        onUpdate={handlePostUpdate}
                    />
                ))}
            </div>
        </div>
    );
}
