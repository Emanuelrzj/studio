import { getUserProfile } from '@/lib/users';
import { getThreadsByAuthor, getRepostsByAuthor, getRepliesByAuthor } from '@/lib/forum';
import { notFound } from 'next/navigation';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import PostCard from '@/components/foro/post-card';
import { User, MessageSquare, Repeat, Shield, Reply } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import ProfileActions from '@/components/profile/profile-actions';
import { getForums } from '@/lib/teams';
import Link from 'next/link';
import Image from 'next/image';
import { Badge } from '@/components/ui/badge';
import FollowListDialog from '@/components/profile/follow-list-dialog';
import ScrollToTopButton from '@/components/scroll-to-top-button';
import { cn } from '@/lib/utils';
import * as React from 'react';
import ReplyCard from '@/components/profile/reply-card';

export default async function UserProfilePage({ params }: { params: { uid: string } }) {
    const profile = await getUserProfile(params.uid);
    if (!profile) {
        notFound();
    }
    
    const [posts, reposts, replies] = await Promise.all([
        getThreadsByAuthor(params.uid),
        getRepostsByAuthor(params.uid),
        getRepliesByAuthor(params.uid),
    ]);
    
    const allForums = await getForums();
    const followedForums = profile.favoriteForumSlugs
        ? allForums.filter(forum => profile.favoriteForumSlugs!.includes(forum.slug))
        : [];


    return (
        <div className="max-w-4xl mx-auto py-10 space-y-8">
            <Card>
                <div className="relative h-32 md:h-48 bg-muted overflow-hidden">
                    {profile.coverPhotoURL ? (
                        <Image
                            src={profile.coverPhotoURL}
                            alt="Foto de portada"
                            fill
                            className="object-cover"
                            data-ai-hint="profile banner"
                            unoptimized={profile.coverPhotoURL?.startsWith('data:image')}
                        />
                    ) : (
                        <div className="bg-gradient-to-tr from-muted to-secondary h-full w-full"></div>
                    )}
                </div>
                <div className="p-4 pt-0">
                    <div className="flex items-end justify-between -mt-12 sm:-mt-16">
                        <Avatar className="h-24 w-24 sm:h-32 sm:w-32 border-4 border-background bg-background">
                            <AvatarImage src={profile.photoURL || ''} alt={profile.username || 'Avatar'} />
                            <AvatarFallback className="text-4xl">
                                {profile.username ? profile.username.charAt(0).toUpperCase() : <User />}
                            </AvatarFallback>
                        </Avatar>
                        <div className="pb-2">
                           <ProfileActions profile={profile} />
                        </div>
                    </div>

                    <div className="pt-4 space-y-1">
                        <CardTitle className="text-2xl flex items-center gap-2">
                            {profile.username || 'Usuario Anónimo'}
                            {profile.role && profile.role !== 'user' && (
                                <Badge variant="secondary" className={cn(
                                    "capitalize",
                                    profile.role === 'admin' && 'bg-destructive border-destructive text-destructive-foreground hover:bg-destructive/90',
                                    profile.role === 'mod' && 'bg-blue-500 border-blue-500 text-white hover:bg-blue-500/90',
                                    profile.role === 'vip' && 'bg-yellow-500 border-yellow-500 text-black hover:bg-yellow-500/90'
                                )}>
                                    {profile.role}
                                </Badge>
                            )}
                        </CardTitle>
                        <CardDescription>
                            @{profile.username}
                        </CardDescription>
                        {profile.bio && (
                            <p className="text-sm text-foreground/90 pt-2 max-w-full whitespace-pre-wrap">{profile.bio}</p>
                        )}
                        <div className="flex items-center gap-4 text-sm pt-2 text-muted-foreground">
                            <FollowListDialog
                                title="Siguiendo"
                                userIds={profile.following || []}
                            >
                                <button className="text-left hover:underline focus:outline-none">
                                    <span className="font-bold text-foreground">{profile.following?.length || 0}</span> Siguiendo
                                </button>
                            </FollowListDialog>
                            <FollowListDialog
                                title="Seguidores"
                                userIds={profile.followers || []}
                            >
                                <button className="text-left hover:underline focus:outline-none">
                                    <span className="font-bold text-foreground">{profile.followers?.length || 0}</span> Seguidores
                                </button>
                            </FollowListDialog>
                        </div>
                    </div>
                </div>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="text-xl flex items-center gap-2"><Shield className="h-5 w-5"/> Foros Seguidos</CardTitle>
                </CardHeader>
                <CardContent>
                    {followedForums.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                            {followedForums.map(forum => (
                                <Link key={forum.slug} href={`/foro/${forum.slug}`}>
                                    <Badge variant="secondary" className="hover:bg-primary/10 transition-colors text-sm py-1 px-3 cursor-pointer">{forum.name}</Badge>
                                </Link>
                            ))}
                        </div>
                    ) : (
                        <p className="text-muted-foreground text-sm">Este usuario no sigue ningún foro todavía.</p>
                    )}
                </CardContent>
            </Card>

            <Tabs defaultValue="posts" className="w-full">
                <TabsList className="w-full grid grid-cols-3">
                    <TabsTrigger value="posts"><MessageSquare className="mr-2 h-4 w-4"/>Publicaciones</TabsTrigger>
                    <TabsTrigger value="replies"><Reply className="mr-2 h-4 w-4"/>Respuestas</TabsTrigger>
                    <TabsTrigger value="reposts"><Repeat className="mr-2 h-4 w-4"/>Compartidos</TabsTrigger>
                </TabsList>
                <TabsContent value="posts">
                    <div className="border rounded-lg overflow-hidden mt-4">
                        {posts.length > 0 ? (
                            posts.map(post => <PostCard key={post.id} post={post} />)
                        ) : (
                            <div className="text-center p-8 text-muted-foreground">
                                <MessageSquare className="h-8 w-8 mx-auto mb-2"/>
                                <p>Este usuario todavía no ha publicado nada.</p>
                            </div>
                        )}
                    </div>
                </TabsContent>
                <TabsContent value="replies">
                     <div className="border rounded-lg overflow-hidden mt-4">
                        {replies.length > 0 ? (
                            replies.map(reply => <ReplyCard key={reply.id} reply={reply} />)
                        ) : (
                            <div className="text-center p-8 text-muted-foreground">
                                <Reply className="h-8 w-8 mx-auto mb-2"/>
                                <p>Este usuario todavía no ha respondido a ninguna publicación.</p>
                            </div>
                        )}
                    </div>
                </TabsContent>
                <TabsContent value="reposts">
                    <div className="border rounded-lg overflow-hidden mt-4">
                        {reposts.length > 0 ? (
                            reposts.map(post => (
                                <div key={`repost-${post.id}`} className="relative">
                                    <div className="text-xs text-muted-foreground p-4 pb-2 flex items-center gap-2">
                                        <Repeat className="w-3 h-3" />
                                        <span>Compartido por {profile.username}</span>
                                    </div>
                                    <PostCard post={post} />
                                </div>
                            ))
                        ) : (
                            <div className="text-center p-8 text-muted-foreground">
                                <Repeat className="h-8 w-8 mx-auto mb-2"/>
                                <p>Este usuario todavía no ha compartido nada.</p>
                            </div>
                        )}
                    </div>
                </TabsContent>
            </Tabs>
            <ScrollToTopButton />
        </div>
    );
}
