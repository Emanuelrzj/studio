
'use client';

import * as React from 'react';
import type { ForumPost } from '@/lib/types';
import { Card } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Reply } from 'lucide-react';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import PostContent from '@/components/foro/post-content';
import { getUserProfile } from '@/lib/users';
import { useAuth } from '@/hooks/use-auth';

const TimeAgo = ({ dateString }: { dateString: string }) => {
    const [timeAgo, setTimeAgo] = React.useState('');
    React.useEffect(() => {
        if (dateString) {
        setTimeAgo(formatDistanceToNow(new Date(dateString), { locale: es, addSuffix: true }));
        }
    }, [dateString]);
    return <>{timeAgo}</>;
};

export default function ReplyCard({ reply }: { reply: ForumPost }) {
    const { user: currentUser, profile: currentUserProfile } = useAuth();
    const [authorProfile, setAuthorProfile] = React.useState(reply.author);

    React.useEffect(() => {
        const isCurrentUserPost = currentUser && currentUser.uid === reply.author.uid;

        if (isCurrentUserPost && currentUserProfile) {
            // If it's the current user's post, use the fresh profile from context.
            if (authorProfile.image !== currentUserProfile.photoURL) {
                setAuthorProfile(prev => ({ ...prev, image: currentUserProfile.photoURL || '' }));
            }
        } else if (reply.author?.uid) {
            // For other users' posts, fetch their latest profile on mount.
            getUserProfile(reply.author.uid).then(freshProfile => {
                if (freshProfile?.photoURL && authorProfile.image !== freshProfile.photoURL) {
                    setAuthorProfile(prev => ({ ...prev, image: freshProfile.photoURL || '' }));
                }
            });
        }
    }, [reply.author.uid, currentUser, currentUserProfile, authorProfile.image]);
    
    return (
        <Card className="rounded-none border-b border-l-0 border-r-0 border-t-0 last:border-b-0">
            <div className="p-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                    <Reply className="h-4 w-4" />
                    Respondió en
                    <Link href={`/foro/${reply.forumSlug}/${reply.threadId}`} className="hover:underline text-primary">
                        una publicación
                    </Link>
                </div>
                <div className="flex gap-4">
                    <Avatar className="h-10 w-10 flex-shrink-0">
                        <AvatarImage src={authorProfile.image || ''} alt={authorProfile.username || 'Avatar'} />
                        <AvatarFallback>{authorProfile.username ? authorProfile.username.charAt(0).toUpperCase() : 'U'}</AvatarFallback>
                    </Avatar>
                    <div className="flex-grow overflow-hidden">
                        <div className="flex items-baseline gap-2 text-sm">
                            <span className="font-bold text-foreground truncate">{reply.author.username || 'Anónimo'}</span>
                            <span className="text-muted-foreground flex-shrink-0">
                                &bull; <TimeAgo dateString={reply.createdAt} />
                            </span>
                        </div>
                        <div className="mt-1">
                            <PostContent content={reply.content} mentions={reply.mentions} />
                        </div>
                    </div>
                </div>
            </div>
        </Card>
    );
};
