
'use client';

import * as React from 'react';
import type { ForumThread, Role } from '@/lib/types';
import Link from 'next/link';
import Image from 'next/image';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { usePathname, useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogClose,
  DialogFooter,
  DialogDescription,
  DialogTrigger
} from "@/components/ui/dialog"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { MessageSquare, Repeat, ThumbsUp, ThumbsDown, MoreHorizontal, Flag, Share2, Pin } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import PostActions from './post-actions';
import { toggleReactionAction, toggleRepostAction, createReportAction } from '@/app/foro/actions';
import { cn } from '@/lib/utils';
import { useFormStatus } from 'react-dom';
import PostContent from './post-content';
import { Badge } from '@/components/ui/badge';
import SocialShare from '@/components/social-share';
import PollDisplay from './poll-display';
import { UserProfilePopover } from './user-profile-popover';
import { getUserProfile } from '@/lib/users';

const REPORT_REASONS = ["Spam", "Contenido Ofensivo", "Acoso", "Información Falsa"];

function ReportSubmitButton() {
    const { pending } = useFormStatus();
    return (
        <Button type="submit" disabled={pending}>
            {pending ? 'Enviando...' : 'Enviar Denuncia'}
        </Button>
    );
}

const TimeAgo = ({ dateString }: { dateString: string }) => {
  const [timeAgo, setTimeAgo] = React.useState('');
  React.useEffect(() => {
    if (dateString) {
      setTimeAgo(formatDistanceToNow(new Date(dateString), { locale: es, addSuffix: true }));
    }
  }, [dateString]);
  return <>{timeAgo}</>;
};

interface PostCardProps {
  post: ForumThread;
  isLink?: boolean;
  onUpdate?: (updatedPost: ForumThread) => void;
}


export default function PostCard({ post, isLink = true, onUpdate }: PostCardProps) {
  const { user, profile } = useAuth();
  const { user: currentUser, profile: currentUserProfile } = useAuth();
  const pathname = usePathname();
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [isReportOpen, setIsReportOpen] = React.useState(false);
  const reportFormRef = React.useRef<HTMLFormElement>(null);
  const router = useRouter();
  const [currentUrl, setCurrentUrl] = React.useState('');
  
  const [authorProfile, setAuthorProfile] = React.useState(post.author);

  React.useEffect(() => {
    const isCurrentUserPost = currentUser && currentUser.uid === post.author.uid;

    if (isCurrentUserPost && currentUserProfile) {
        // If it's the current user's post, use the fresh profile from context.
        // This avoids a flash of the old avatar.
        if (authorProfile.image !== currentUserProfile.photoURL) {
            setAuthorProfile(prev => ({ ...prev, image: currentUserProfile.photoURL || '' }));
        }
    } else if (post.author?.uid) {
        // For other users' posts, fetch their latest profile on mount.
        getUserProfile(post.author.uid).then(freshProfile => {
            if (freshProfile?.photoURL && authorProfile.image !== freshProfile.photoURL) {
                setAuthorProfile(prev => ({ ...prev, image: freshProfile.photoURL || '' }));
            }
        });
    }
  }, [post.author.uid, currentUser, currentUserProfile, authorProfile.image]);
  
  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      setCurrentUrl(window.location.origin);
    }
  }, []);

  const handleAction = (
    action: (formData: FormData) => Promise<{ success: boolean; error?: string; updatedThread?: ForumThread | null }>,
    formData: FormData
  ) => {
    if (!user || !profile?.username) {
        toast({ variant: 'destructive', title: 'Debes iniciar sesión para realizar esta acción.' });
        return;
    }

    startTransition(async () => {
        const result = await action(formData);
        if (result.success && result.updatedThread) {
            if (onUpdate) {
                onUpdate(result.updatedThread as ForumThread);
            }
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
    formData.append('threadId', post.id);
    formData.append('userId', user!.uid);
    formData.append('actorUsername', profile!.username);
    formData.append('reactionType', reactionType);
    formData.append('currentPath', pathname);
    formData.append('forumSlug', post.forumSlug);
    handleAction(toggleReactionAction, formData);
  };

  const handleRepost = () => {
    const formData = new FormData();
    formData.append('threadId', post.id);
    formData.append('userId', user!.uid);
    formData.append('actorUsername', profile!.username);
    formData.append('currentPath', pathname);
    formData.append('forumSlug', post.forumSlug);
    handleAction(toggleRepostAction, formData);
  };

  const handleReportSubmit = async (formData: FormData) => {
    if (!user || !profile) return;
    formData.append('threadId', post.id);
    formData.append('forumSlug', post.forumSlug);
    formData.append('reporterId', user.uid);
    formData.append('reporterUsername', profile.username);

    const result = await createReportAction(formData);
    if (result.success) {
      toast({
        title: 'Denuncia enviada',
        description: 'Gracias por ayudarnos a mantener la comunidad segura.',
      });
      setIsReportOpen(false);
    } else {
      toast({
        variant: 'destructive',
        title: 'Error al denunciar',
        description: result.error || 'Ocurrió un error inesperado.',
      });
    }
  };

  const handleNavigate = (e: React.MouseEvent<HTMLDivElement>) => {
    // Only navigate if the click is directly on the content div and not on an interactive element inside it.
    if (isLink && (e.target as HTMLElement).closest('a, button, [role="menuitem"], [role="menu"], [role="dialog"], [role="radiogroup"]') === null) {
      router.push(`/foro/${post.forumSlug}/${post.id}`);
    }
  };

  const hasLiked = user && post.likes?.includes(user.uid);
  const hasDisliked = user && post.dislikes?.includes(user.uid);
  const hasReposted = user && post.repostedBy?.includes(user.uid);
  const isAuthor = user && user.uid === post.author.uid;
  const isPrivileged = profile?.role === 'admin' || profile?.role === 'mod';
  const canDelete = isAuthor || isPrivileged;

  return (
    <Card onClick={handleNavigate} className={cn("w-full transition-colors border-l-0 border-r-0 border-t-0 rounded-none last:border-b-0", isLink && "hover:bg-secondary/50 cursor-pointer", post.isPinned && 'bg-primary/5 border-primary/20')}>
        <div className="relative p-4">
            {(canDelete || isPrivileged) && (
              <PostActions 
                  post={post}
                  isThreadPost={true}
                  threadId={post.id}
                  forumSlug={post.forumSlug}
                  onUpdate={onUpdate}
              />
            )}

            <div className="flex gap-4">
              <UserProfilePopover user={post.author}>
                <Avatar className="h-10 w-10 flex-shrink-0 cursor-pointer">
                    <AvatarImage src={authorProfile.image || ''} alt={authorProfile.username || 'Avatar de usuario'} />
                    <AvatarFallback>{authorProfile.username ? authorProfile.username.charAt(0).toUpperCase() : 'U'}</AvatarFallback>
                </Avatar>
              </UserProfilePopover>
            
            <div className="flex-grow overflow-hidden">
                {post.isPinned && (
                    <div className="text-xs text-muted-foreground flex items-center gap-1.5 mb-2 font-semibold">
                        <Pin className="h-3 w-3" />
                        <span>Anclado</span>
                    </div>
                )}
                <div className="flex items-baseline gap-2 text-sm flex-wrap">
                    <Link href={`/profile/${post.author.uid}`} onClick={(e) => e.stopPropagation()} className="font-bold text-foreground truncate hover:underline">{post.author.username || 'Usuario Anónimo'}</Link>
                    {post.author.role && post.author.role !== 'user' && (
                        <Badge variant="secondary" className={cn(
                            "capitalize text-xs h-5 px-1.5",
                            post.author.role === 'admin' && 'bg-destructive border-destructive text-destructive-foreground hover:bg-destructive/90',
                            post.author.role === 'mod' && 'bg-blue-500 border-blue-500 text-white hover:bg-blue-500/90',
                            post.author.role === 'vip' && 'bg-yellow-500 border-yellow-500 text-black hover:bg-yellow-500/90'
                        )}>
                            {post.author.role}
                        </Badge>
                    )}
                    <span className="text-muted-foreground flex-shrink-0">
                        &bull; <TimeAgo dateString={post.createdAt} />
                    </span>
                </div>
                
                <div className="mt-1">
                    <PostContent content={post.content} mentions={post.mentions} />
                    {post.imageUrl && (
                        <div className="relative mt-4 aspect-video w-full max-w-sm rounded-lg overflow-hidden border">
                            <Image src={post.imageUrl} alt="Imagen de la publicación" fill className="object-cover" unoptimized={post.imageUrl.startsWith('data:image')} />
                        </div>
                    )}
                    {post.poll && (
                        <div className="mt-4">
                           <PollDisplay thread={post} onUpdate={onUpdate} />
                        </div>
                    )}
                </div>
                
                <div className="flex items-center justify-between text-sm text-muted-foreground mt-4">
                  <div className="flex items-center gap-2 sm:gap-4">
                      <Button variant="ghost" size="sm" className="flex items-center gap-2 hover:text-primary" asChild>
                          <Link href={`/foro/${post.forumSlug}/${post.id}`} onClick={(e) => e.stopPropagation()}>
                              <MessageSquare className="h-5 w-5" />
                              <span>{post.postCount || 0}</span>
                          </Link>
                      </Button>
                    
                      <Button variant="ghost" size="sm" className={cn("flex items-center gap-2 hover:text-green-500", hasReposted && 'text-green-500')} onClick={handleRepost} disabled={isPending}>
                          <Repeat className="h-5 w-5" />
                          <span>{post.repostedBy?.length || 0}</span>
                      </Button>
                      
                      <Button variant="ghost" size="sm" className={cn("flex items-center gap-2 hover:text-sky-500", hasLiked && "text-sky-500")} onClick={() => handleReaction('like')} disabled={isPending}>
                          <ThumbsUp className="h-5 w-5" />
                          <span>{post.likes?.length || 0}</span>
                      </Button>

                      <Button variant="ghost" size="sm" className={cn("flex items-center gap-2 hover:text-red-500", hasDisliked && "text-red-500")} onClick={() => handleReaction('dislike')} disabled={isPending}>
                          <ThumbsDown className="h-5 w-5" />
                          <span>{post.dislikes?.length || 0}</span>
                      </Button>
                  </div>

                  <div className="flex items-center gap-0">
                      <SocialShare
                          shareUrl={`${currentUrl}/foro/redirect/${post.id}`}
                          shareText={post.title}
                      >
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
                            <Share2 className="h-4 w-4" />
                          </Button>
                      </SocialShare>

                    {!isAuthor && user && (
                        <Dialog open={isReportOpen} onOpenChange={setIsReportOpen}>
                        <DialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
                                <MoreHorizontal className="h-4 w-4" />
                            </Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Denunciar Publicación</DialogTitle>
                                <DialogDescription>
                                    Selecciona un motivo. Tu denuncia es anónima para el autor de la publicación.
                                </DialogDescription>
                            </DialogHeader>
                            <form action={handleReportSubmit} ref={reportFormRef} className="space-y-4">
                                <RadioGroup name="reason" required>
                                    <div className="space-y-2">
                                        {REPORT_REASONS.map(reason => (
                                        <div key={reason} className="flex items-center space-x-2">
                                            <RadioGroupItem value={reason} id={`reason-${reason}`} />
                                            <Label htmlFor={`reason-${reason}`}>{reason}</Label>
                                        </div>
                                        ))}
                                    </div>
                                </RadioGroup>
                                <DialogFooter>
                                    <DialogClose asChild>
                                        <Button type="button" variant="secondary">Cancelar</Button>
                                    </DialogClose>
                                    <ReportSubmitButton />
                                </DialogFooter>
                            </form>
                        </DialogContent>
                        </Dialog>
                    )}
                  </div>
                </div>
            </div>
            </div>
        </div>
    </Card>
  );
}
