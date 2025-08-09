
'use client';

import * as React from 'react';
import type { ForumPost, Role } from '@/lib/types';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { usePathname } from 'next/navigation';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { MessageSquare, ThumbsUp, ThumbsDown, Repeat } from 'lucide-react';
import PostActions from './post-actions';
import { CreateReplyForm } from './forum-components';
import PostContent from './post-content';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { togglePostReactionAction, togglePostRepostAction } from '@/app/foro/actions';
import { Badge } from '@/components/ui/badge';
import { UserProfilePopover } from './user-profile-popover';
import { getUserProfile } from '@/lib/users';

const TimeAgo = ({ dateString }: { dateString: string }) => {
    const [timeAgo, setTimeAgo] = React.useState('');
    React.useEffect(() => {
        if (dateString) {
            setTimeAgo(formatDistanceToNow(new Date(dateString), { locale: es, addSuffix: true }));
        }
    }, [dateString]);
    return <>{timeAgo}</>;
};


interface PostWithRepliesProps {
  post: ForumPost;
  threadId: string;
  forumSlug: string;
  level: number;
  onUpdate: (updatedPost: ForumPost) => void;
}

export default function PostWithReplies({ post, threadId, forumSlug, level, onUpdate }: PostWithRepliesProps) {
    const [isReplying, setIsReplying] = React.useState(false);
    const { user, profile } = useAuth();
    const { user: currentUser, profile: currentUserProfile } = useAuth();
    const pathname = usePathname();
    const { toast } = useToast();
    const [isPending, startTransition] = React.useTransition();

    const [authorProfile, setAuthorProfile] = React.useState(post.author);
    React.useEffect(() => {
        const isCurrentUserPost = currentUser && currentUser.uid === post.author.uid;

        if (isCurrentUserPost && currentUserProfile) {
            if (authorProfile.image !== currentUserProfile.photoURL) {
                setAuthorProfile(prev => ({ ...prev, image: currentUserProfile.photoURL || '' }));
            }
        } else if (post.author?.uid) {
            getUserProfile(post.author.uid).then(freshProfile => {
                if (freshProfile?.photoURL && authorProfile.image !== freshProfile.photoURL) {
                    setAuthorProfile(prev => ({ ...prev, image: freshProfile.photoURL || '' }));
                }
            });
        }
    }, [post.author.uid, currentUser, currentUserProfile, authorProfile.image]);

    const containerClass = level > 0 ? 'ml-4 sm:ml-6' : '';
    const borderClass = level > 0 ? 'border-l-2 border-primary/20 pl-4' : '';

    const handleAction = (
        action: (formData: FormData) => Promise<{ success: boolean; error?: string; updatedPost?: ForumPost | null }>,
        formData: FormData
      ) => {
        if (!user || !profile?.username) {
            toast({ variant: 'destructive', title: 'Debes iniciar sesión para realizar esta acción.' });
            return;
        }

        startTransition(async () => {
            const result = await action(formData);
            if (result.success && result.updatedPost) {
                onUpdate(result.updatedPost as ForumPost);
            } else if (result.error) {
                toast({
                    variant: 'destructive',
                    title: 'Error',
                    description: result.error || 'No se pudo completar la acción.',
                });
            }
        });
      };
    
      const handleReaction = (reactionType: 'like' | 'dislike') => {
        const formData = new FormData();
        formData.append('postId', post.id);
        formData.append('threadId', threadId);
        formData.append('userId', user!.uid);
        formData.append('actorUsername', profile!.username);
        formData.append('reactionType', reactionType);
        formData.append('currentPath', pathname);
        formData.append('forumSlug', forumSlug);
        handleAction(togglePostReactionAction, formData);
      };

      const handleRepost = () => {
        const formData = new FormData();
        formData.append('postId', post.id);
        formData.append('threadId', threadId);
        formData.append('userId', user!.uid);
        formData.append('actorUsername', profile!.username);
        formData.append('currentPath', pathname);
        formData.append('forumSlug', forumSlug);
        handleAction(togglePostRepostAction, formData);
      };

    const hasLiked = user && post.likes?.includes(user.uid);
    const hasDisliked = user && post.dislikes?.includes(user.uid);
    const hasReposted = user && post.repostedBy?.includes(user.uid);
    const isAuthor = user && user.uid === post.author.uid;
    const canDelete = isAuthor || profile?.role === 'admin' || profile?.role === 'mod';


    return (
        <div className={containerClass}>
            <div className={cn('relative', borderClass)}>
                <Card className="relative bg-card/50">
                    {canDelete && (
                        <PostActions 
                            post={post} 
                            isThreadPost={false}
                            threadId={threadId}
                            forumSlug={forumSlug}
                        />
                    )}
                    <CardHeader className="flex flex-row items-start gap-4 space-y-0 p-4 pb-2">
                        <UserProfilePopover user={post.author}>
                          <Avatar className="h-8 w-8 cursor-pointer">
                              <AvatarImage src={authorProfile?.image || ''} alt={authorProfile?.username || 'Avatar'}/>
                              <AvatarFallback>{authorProfile?.username ? authorProfile.username.charAt(0).toUpperCase() : 'U'}</AvatarFallback>
                          </Avatar>
                        </UserProfilePopover>
                        <div className="flex-grow">
                            <div className="flex items-center gap-2">
                                <p className="font-semibold text-sm">{post.author?.username || 'Anónimo'}</p>
                                {post.author?.role && post.author.role !== 'user' && (
                                    <Badge variant="secondary" className={cn(
                                        "capitalize text-xs h-5 px-1.5",
                                        post.author.role === 'admin' && 'bg-destructive border-destructive text-destructive-foreground hover:bg-destructive/90',
                                        post.author.role === 'mod' && 'bg-blue-500 border-blue-500 text-white hover:bg-blue-500/90',
                                        post.author.role === 'vip' && 'bg-yellow-500 border-yellow-500 text-black hover:bg-yellow-500/90'
                                    )}>
                                        {post.author.role}
                                    </Badge>
                                )}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                <TimeAgo dateString={post.createdAt} />
                            </p>
                        </div>
                    </CardHeader>
                    <CardContent className="p-4 pt-0 pl-16">
                        <div className="text-sm">
                            <PostContent content={post.content} mentions={post.mentions} />
                        </div>
                         <div className="mt-2 flex items-center justify-between text-sm text-muted-foreground">
                            <div className="flex items-center gap-2 sm:gap-4">
                                <Button variant="ghost" size="sm" onClick={() => setIsReplying(!isReplying)} className="flex items-center gap-2">
                                    <MessageSquare className="h-4 w-4" />
                                    Responder
                                </Button>
                                <Button variant="ghost" size="sm" className={cn("flex items-center gap-2 hover:text-green-500", hasReposted && 'text-green-500')} onClick={handleRepost} disabled={isPending}>
                                    <Repeat className="h-4 w-4" />
                                    <span>{post.repostedBy?.length || 0}</span>
                                </Button>
                                <Button variant="ghost" size="sm" className={cn("flex items-center gap-2 hover:text-sky-500", hasLiked && "text-sky-500")} onClick={() => handleReaction('like')} disabled={isPending}>
                                    <ThumbsUp className="h-4 w-4" />
                                    <span>{post.likes?.length || 0}</span>
                                </Button>
                                <Button variant="ghost" size="sm" className={cn("flex items-center gap-2 hover:text-red-500", hasDisliked && "text-red-500")} onClick={() => handleReaction('dislike')} disabled={isPending}>
                                    <ThumbsDown className="h-4 w-4" />
                                    <span>{post.dislikes?.length || 0}</span>
                                </Button>
                            </div>
                        </div>
                        {isReplying && (
                            <div className="mt-4">
                                <CreateReplyForm 
                                    threadId={threadId} 
                                    forumSlug={forumSlug} 
                                    parentId={post.id}
                                    onSuccess={() => setIsReplying(false)}
                                    isNested={true}
                                />
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {post.replies && post.replies.length > 0 && (
                <div className="mt-4 space-y-4">
                    {post.replies.map(reply => (
                        <PostWithReplies 
                            key={reply.id} 
                            post={reply} 
                            threadId={threadId} 
                            forumSlug={forumSlug} 
                            level={level + 1}
                            onUpdate={onUpdate}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
