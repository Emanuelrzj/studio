
'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import type { Forum } from '@/lib/teams';
import type { UserDbProfile } from '@/lib/forum';
import { getSearchSuggestions } from '@/app/foro/actions';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Search, Shield, User, Loader2, PlusCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '../ui/button';
import { useToast } from '@/hooks/use-toast';
import { toggleForumSubscriptionAction } from '@/app/profile/setup/actions';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';


export function ForumSearch() {
    const [searchQuery, setSearchQuery] = React.useState('');
    const [suggestions, setSuggestions] = React.useState<{ users: UserDbProfile[], forums: Forum[] }>({ users: [], forums: [] });
    const [isLoading, setIsLoading] = React.useState(false);
    const [isPopoverOpen, setIsPopoverOpen] = React.useState(false);
    const router = useRouter();
    const triggerRef = React.useRef<HTMLDivElement>(null);
    const contentRef = React.useRef<HTMLDivElement>(null);

    const { profile, setProfile, loading: authLoading } = useAuth();
    const [isSubscribing, startTransition] = React.useTransition();
    const { toast } = useToast();

    React.useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
        if (
            triggerRef.current && 
            !triggerRef.current.contains(event.target as Node) &&
            contentRef.current && 
            !contentRef.current.contains(event.target as Node)
        ) {
          setIsPopoverOpen(false);
        }
      };
      document.addEventListener("mousedown", handleClickOutside);
      return () => {
        document.removeEventListener("mousedown", handleClickOutside);
      };
    }, []);

    React.useEffect(() => {
        if (searchQuery.length < 2) {
            setSuggestions({ users: [], forums: [] });
            setIsPopoverOpen(false);
            return;
        }

        setIsLoading(true);
        const debounce = setTimeout(() => {
            getSearchSuggestions(searchQuery).then(res => {
                setSuggestions(res);
                setIsLoading(false);
                setIsPopoverOpen(res.users.length > 0 || res.forums.length > 0);
            });
        }, 300);

        return () => clearTimeout(debounce);
    }, [searchQuery]);

    const handleSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (searchQuery.trim()) {
            setIsPopoverOpen(false);
            router.push(`/foro/search?q=${encodeURIComponent(searchQuery.trim())}`);
        }
    };
    
    const handleSuggestionClick = (path: string) => {
        setIsPopoverOpen(false);
        setSearchQuery('');
        router.push(path);
    };

    const handleToggleSubscription = (slug: string) => {
        if (!profile) {
            toast({
                variant: 'destructive',
                title: 'Necesitas iniciar sesión',
                description: 'Inicia sesión para unirte a un foro.',
            });
            return;
        };

        startTransition(async () => {
            const formData = new FormData();
            formData.append('userId', profile.uid);
            formData.append('forumSlug', slug);
            const result = await toggleForumSubscriptionAction(formData);

            if (result.success && result.profile) {
                setProfile(result.profile);
            } else {
                toast({
                    variant: 'destructive',
                    title: 'Error',
                    description: result.error?.formErrors?.[0] || 'No se pudo completar la acción.',
                });
            }
        });
    };
    
    const ForumList = ({ forums }: { forums: Forum[] }) => (
        <ul className='space-y-1'>
            {forums.map(forum => {
                const isFollowing = profile?.favoriteForumSlugs?.includes(forum.slug);
                return (
                <li key={forum.slug} onClick={() => handleSuggestionClick(`/foro/${forum.slug}`)} className="flex items-center justify-between gap-3 p-2 text-sm hover:bg-accent rounded-md cursor-pointer">
                    <div className='flex items-center gap-3'>
                        <Shield className="h-4 w-4 text-muted-foreground" />
                        <span>{forum.name}</span>
                    </div>
                    <Button
                        variant={isFollowing ? 'ghost' : 'outline'}
                        size="sm"
                        className="h-7"
                        disabled={isSubscribing || authLoading}
                        onClick={(e) => { e.stopPropagation(); handleToggleSubscription(forum.slug); }}
                    >
                        {isFollowing ? <CheckCircle2 className="h-4 w-4 text-green-500" /> : <PlusCircle className="h-4 w-4 mr-1" />}
                        {!isFollowing && 'Unirse'}
                    </Button>
                </li>
                )
            })}
        </ul>
    );

    const UserList = ({ users }: { users: UserDbProfile[] }) => (
         <ul className='space-y-1'>
            {users.map(user => (
                <li key={user.uid} onClick={() => handleSuggestionClick(`/profile/${user.uid}`)} className="flex items-center gap-3 p-2 text-sm hover:bg-accent rounded-md cursor-pointer">
                    <Avatar className="h-6 w-6">
                        <AvatarImage src={user.photoURL || ''} alt={user.username} />
                        <AvatarFallback>{user.username ? user.username.charAt(0).toUpperCase() : 'U'}</AvatarFallback>
                    </Avatar>
                    <div className='flex flex-col'>
                        <span className='font-medium'>{user.displayName}</span>
                        <span className='text-xs text-muted-foreground'>@{user.username}</span>
                    </div>
                </li>
            ))}
        </ul>
    );


    return (
        <div className="relative w-full mb-6">
            <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
                <div ref={triggerRef}>
                    <PopoverTrigger asChild>
                        <form onSubmit={handleSearchSubmit}>
                             <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input
                                    type="search"
                                    placeholder="Buscar foros o usuarios..."
                                    className="pl-10"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    onFocus={() => { if (searchQuery.length > 1) setIsPopoverOpen(true); }}
                                    autoComplete="off"
                                />
                                {isLoading && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />}
                            </div>
                        </form>
                    </PopoverTrigger>
                </div>
                <PopoverContent ref={contentRef} className="w-[var(--radix-popover-trigger-width)] p-0" onOpenAutoFocus={(e) => e.preventDefault()}>
                     <Tabs defaultValue="all" className="w-full">
                        <TabsList className="grid w-full grid-cols-3">
                            <TabsTrigger value="all">Todos ({suggestions.forums.length + suggestions.users.length})</TabsTrigger>
                            <TabsTrigger value="forums">Foros ({suggestions.forums.length})</TabsTrigger>
                            <TabsTrigger value="users">Usuarios ({suggestions.users.length})</TabsTrigger>
                        </TabsList>
                        <div className="max-h-80 overflow-y-auto">
                            <TabsContent value="all" className="m-0 p-2 space-y-4">
                                {suggestions.forums.length > 0 && (
                                    <div>
                                        <p className="px-2 pb-1 text-xs font-semibold text-muted-foreground">Foros</p>
                                        <ForumList forums={suggestions.forums} />
                                    </div>
                                )}
                                {suggestions.users.length > 0 && (
                                     <div>
                                        <p className="px-2 pb-1 text-xs font-semibold text-muted-foreground">Usuarios</p>
                                        <UserList users={suggestions.users} />
                                    </div>
                                )}
                            </TabsContent>
                             <TabsContent value="forums" className="m-0 p-2">
                                {suggestions.forums.length > 0 ? (
                                    <ForumList forums={suggestions.forums} />
                                ) : <p className="text-center text-sm text-muted-foreground py-4">No se encontraron foros.</p>}
                            </TabsContent>
                             <TabsContent value="users" className="m-0 p-2">
                                {suggestions.users.length > 0 ? (
                                    <UserList users={suggestions.users} />
                                ) : <p className="text-center text-sm text-muted-foreground py-4">No se encontraron usuarios.</p>}
                            </TabsContent>
                        </div>
                    </Tabs>
                </PopoverContent>
            </Popover>
        </div>
    );
}
