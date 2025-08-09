'use client';

import * as React from 'react';
import type { Ad, Forum, ForumThread } from '@/lib/types';
import { useAuth } from '@/hooks/use-auth';
import { getForums } from '@/lib/teams';
import { getThreadsByForum } from '@/lib/forum';
import { getAds } from '@/lib/ads';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import PostCard from '@/components/foro/post-card';
import { MessageSquare, Compass, Loader2, LogIn, ArrowUp } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { ForumSearch } from '@/components/foro/forum-search';
import { FeedSkeleton } from '@/components/foro/feed-skeleton';
import { CreatePostBox } from '@/components/foro/forum-components';
import BannerAd from '@/components/banner-ad';
import Link from 'next/link';
import { cn } from '@/lib/utils';

const DISCOVERY_FEED_SLUG = 'general';

interface ForumHubClientProps {
}

export default function ForumHubClient({}: ForumHubClientProps) {
    const { profile, loading: authLoading } = useAuth();
    const [activeSlug, setActiveSlug] = React.useState<string | null>(null);

    const [allForums, setAllForums] = React.useState<Forum[]>([]);
    const [feedsCache, setFeedsCache] = React.useState<Record<string, ForumThread[]>>({});
    const [loadingSlugs, setLoadingSlugs] = React.useState<Set<string>>(new Set());
    const [showScrollButton, setShowScrollButton] = React.useState(false);
    const [ads, setAds] = React.useState<Ad[]>([]);

    React.useEffect(() => {
        getAds().then(fetchedAds => setAds(fetchedAds));
        getForums().then(forums => setAllForums(forums));
    }, []);

    const favoriteForums = React.useMemo(() => {
        if (!profile || allForums.length === 0) return [];

        const generalForum = allForums.find(f => f.slug === 'general');
        if (!generalForum) return [];

        const otherFavs = (profile.favoriteForumSlugs || [])
            .filter(slug => slug !== 'general')
            .map(slug => allForums.find(f => f.slug === slug))
            .filter((f): f is Forum => !!f);

        otherFavs.sort((a, b) => a.name.localeCompare(b.name));
        
        return [generalForum, ...otherFavs];
    }, [profile, allForums]);
    
    const isDiscoveryFeed = !profile || favoriteForums.length === 0;

    React.useEffect(() => {
        if (authLoading) return;
        
        if (activeSlug === null) {
            if (isDiscoveryFeed) {
                setActiveSlug(DISCOVERY_FEED_SLUG);
            } else if (favoriteForums.length > 0) {
                setActiveSlug(favoriteForums[0].slug);
            }
        }
    }, [authLoading, isDiscoveryFeed, favoriteForums, activeSlug]);
    
    const activeForum = React.useMemo(() => 
        allForums.find(f => f.slug === activeSlug) || null,
        [activeSlug, allForums]
    );

    const activeFeed = activeSlug ? feedsCache[activeSlug] || [] : [];
    const isLoadingCurrentFeed = activeSlug ? loadingSlugs.has(activeSlug) : true;


    React.useEffect(() => {
        if (!activeSlug || feedsCache[activeSlug] || loadingSlugs.has(activeSlug)) {
            return;
        }

        const fetchFeed = async (slug: string) => {
            setLoadingSlugs(prev => new Set(prev).add(slug));
            try {
                const threads = await getThreadsByForum(slug);
                setFeedsCache(prev => ({ ...prev, [slug]: threads }));
            } catch (error) {
                console.error(`Failed to fetch feed for ${slug}`, error);
                setFeedsCache(prev => ({ ...prev, [slug]: [] }));
            } finally {
                setLoadingSlugs(prev => {
                    const newSet = new Set(prev);
                    newSet.delete(slug);
                    return newSet;
                });
            }
        };

        fetchFeed(activeSlug);
    }, [activeSlug, feedsCache, loadingSlugs]);
    
    React.useEffect(() => {
        const handleScroll = () => {
            setShowScrollButton(window.scrollY > 400);
        };
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const handleNewPost = (newPost: ForumThread) => {
        setFeedsCache(prevCache => ({
            ...prevCache,
            [newPost.forumSlug]: [newPost, ...(prevCache[newPost.forumSlug] || [])],
        }));

        if (newPost.forumSlug !== activeSlug) {
            setActiveSlug(newPost.forumSlug);
        }
    };

    const handlePostUpdate = (updatedPost: ForumThread) => {
        setFeedsCache(prevCache => ({
            ...prevCache,
            [updatedPost.forumSlug]: (prevCache[updatedPost.forumSlug] || []).map(p =>
                p.id === updatedPost.id ? updatedPost : p
            )
        }));
    };

    const handleTabChange = (slug: string) => {
        setActiveSlug(slug);
    };

    const scrollToTop = () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    if (authLoading || allForums.length === 0) {
        return (
            <div className="py-10">
                 <Skeleton className="h-10 w-full mb-6" />
                 <FeedSkeleton />
            </div>
        )
    }
    
    const adToShow = ads.length > 0 ? ads[0] : null;

    return (
        <div className="py-6 md:pt-10 space-y-6 container mx-auto max-w-4xl">
            <ForumSearch />
            {isDiscoveryFeed && (
                 <div className={cn(
                    "p-4 border-2 border-dashed rounded-lg bg-card flex flex-col md:flex-row items-center gap-4 text-center md:text-left",
                )}>
                    <div className="flex-shrink-0">
                        <Compass className="h-10 w-10 text-primary" />
                    </div>
                    <div className="flex-grow">
                        <h2 className="text-lg font-semibold">Feed de Descubrimiento</h2>
                        <p className="text-muted-foreground text-sm">
                            {profile 
                                ? "Estas son las publicaciones de los foros más populares. ¡Sigue a tus favoritos para personalizar tu feed!"
                                : "Estas son las publicaciones de los foros más populares. ¡Inicia sesión para participar!"
                            }
                        </p>
                    </div>
                    <div className="flex-shrink-0">
                        <Button asChild variant="link" className="mt-2 md:mt-0">
                            {profile ? (
                                <Link href="/profile/setup">Configurar mis foros</Link>
                            ) : (
                                <Link href="/login"><LogIn className="mr-2 h-4 w-4" />Iniciar Sesión</Link>
                            )}
                        </Button>
                    </div>
                </div>
            )}
            
            {!isDiscoveryFeed && favoriteForums.length > 0 && activeForum ? (
                <div className="space-y-6">
                    <div className="flex items-center gap-2">
                        <ScrollArea className="flex-grow whitespace-nowrap rounded-md">
                            <Tabs value={activeSlug || ''} onValueChange={handleTabChange} className="w-max">
                                <TabsList>
                                    {favoriteForums.map(forum => (
                                        <TabsTrigger key={forum.slug} value={forum.slug}>{forum.name}</TabsTrigger>
                                    ))}
                                </TabsList>
                            </Tabs>
                            <ScrollBar orientation="horizontal" />
                        </ScrollArea>
                    </div>
                    <CreatePostBox activeForum={activeForum} onSuccess={handleNewPost} />
                </div>
            ) : !isDiscoveryFeed && (
                <div className="text-center py-10 border-2 border-dashed rounded-lg">
                    <p className="text-lg font-medium">Aún no sigues ningún foro.</p>
                    <p className="text-muted-foreground">Elige tus equipos y temas favoritos para empezar a ver publicaciones.</p>
                    <Button asChild variant="link" className="mt-2">
                        <Link href="/profile/setup">Configurar mis foros</Link>
                    </Button>
                </div>
            )}
            
            {isLoadingCurrentFeed ? (
                <FeedSkeleton />
            ) : (
                <div className="border rounded-lg overflow-hidden">
                    {activeFeed.length > 0 ? (
                        activeFeed.map((post, index) => (
                            <React.Fragment key={post.id}>
                            <PostCard post={post} onUpdate={handlePostUpdate} />
                            {index === 2 && adToShow && (
                                <div className="p-4 border-t">
                                <BannerAd ad={adToShow} />
                                </div>
                            )}
                            </React.Fragment>
                        ))
                    ) : (
                        <div className="text-center py-16 text-muted-foreground">
                            <MessageSquare className="h-12 w-12 mx-auto mb-4" />
                            <p className="text-lg font-medium">No hay publicaciones para mostrar.</p>
                            <p>Parece que este foro está tranquilo ahora mismo.</p>
                        </div>
                    )}
                </div>
            )}

            {showScrollButton && (
                <Button
                    onClick={scrollToTop}
                    className="fixed bottom-8 right-8 z-50 h-12 w-12 rounded-full shadow-lg"
                    size="icon"
                >
                    <ArrowUp className="h-6 w-6" />
                </Button>
            )}
        </div>
    );
}
