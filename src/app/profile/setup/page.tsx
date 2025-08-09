
'use client';

import * as React from 'react';
import { useFormStatus } from 'react-dom';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { getForums, type Forum } from '@/lib/teams';
import { setupProfileAction, toggleForumSubscriptionAction, updateNotificationPreferencesAction } from './actions';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Search, User, Info, Camera, Plus, Minus, ImageIcon } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import type { UserDbProfile } from '@/lib/types';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import NextImage from 'next/image';
import { updateProfile as updateFirebaseAuthProfile } from 'firebase/auth';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';

function ProfileSubmitButton() {
    const { pending } = useFormStatus();
    return (
        <Button type="submit" disabled={pending}>
            {pending ? (
                <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Guardando...
                </>
            ) : (
                'Guardar Perfil'
            )}
        </Button>
    )
}

function PreferencesSubmitButton() {
    const { pending } = useFormStatus();
    return (
        <Button type="submit" disabled={pending}>
            {pending ? 'Guardando...' : 'Guardar Preferencias'}
        </Button>
    );
}

export default function SetupProfilePage() {
    const { user, profile, loading: authLoading, setProfile } = useAuth();
    const [allForums, setAllForums] = React.useState<Forum[]>([]);
    const [selectedForums, setSelectedForums] = React.useState<string[]>([]);
    const [username, setUsername] = React.useState('');
    const [bio, setBio] = React.useState('');
    const [searchTerm, setSearchTerm] = React.useState('');
    const [newAvatarUrl, setNewAvatarUrl] = React.useState<string | null>(null);
    const [newCoverPhotoUrl, setNewCoverPhotoUrl] = React.useState<string | null>(null);
    const fileInputRef = React.useRef<HTMLInputElement>(null);
    const coverFileInputRef = React.useRef<HTMLInputElement>(null);
    const [isSubscribing, startSubscribingTransition] = React.useTransition();
    const [subscribingSlug, setSubscribingSlug] = React.useState<string | null>(null);
    const router = useRouter();
    const { toast } = useToast();

    React.useEffect(() => {
        if (!authLoading && !user) {
            router.replace('/login');
        }
        if (profile) {
            setUsername(profile.username || '');
            setBio(profile.bio || '');
            setSelectedForums(profile.favoriteForumSlugs || []);
            setNewAvatarUrl(profile.photoURL || null);
            setNewCoverPhotoUrl(profile.coverPhotoURL || null);
        } else if (user) {
            setUsername(user.displayName || '');
            setNewAvatarUrl(user.photoURL);
        }
        getForums().then(setAllForums);
    }, [user, profile, authLoading, router]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, type: 'avatar' | 'cover') => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (file.size > 2 * 1024 * 1024) { // 2MB limit
            toast({
                variant: 'destructive',
                title: 'Imagen demasiado grande',
                description: 'Por favor, elige una imagen de menos de 2MB.',
            });
            return;
        }

        const reader = new FileReader();
        reader.onloadend = () => {
            if (type === 'avatar') {
                setNewAvatarUrl(reader.result as string);
            } else {
                setNewCoverPhotoUrl(reader.result as string);
            }
        };
        reader.readAsDataURL(file);
    };

    const handleProfileSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!user) return;
        
        const formData = new FormData();
        formData.append('uid', user.uid);
        formData.append('username', username);
        formData.append('bio', bio);
        if (newAvatarUrl) {
            formData.append('photoURL', newAvatarUrl);
        }
        if (newCoverPhotoUrl) {
            formData.append('coverPhotoURL', newCoverPhotoUrl);
        }

        const result = await setupProfileAction(formData);

        if (result?.success && result.profile) {
            // Only update displayName in Firebase Auth, not photoURL, to avoid the size limit error.
            // The photoURL is correctly saved in the Firestore profile document.
            if (user && result.profile.username !== user.displayName) {
                 await updateFirebaseAuthProfile(user, { displayName: result.profile.username });
            }
            setProfile(result.profile as UserDbProfile);
            
            toast({ title: 'Perfil actualizado', description: 'Tus cambios han sido guardados.' });
            router.push(`/profile/${user.uid}`);
        } else if (result?.error) {
            const fieldErrors = (result.error as any)?.fieldErrors;
            const formErrors = (result.error as any)?.formErrors;
            const errorMsg = fieldErrors?.username?.[0] || fieldErrors?.bio?.[0] || formErrors?.[0] || 'Ocurrió un error.';
            toast({ variant: 'destructive', title: 'Error al guardar', description: errorMsg });
        }
    };
    
    const handleToggleSubscription = (slug: string) => {
        if (!user) return;
        setSubscribingSlug(slug);
        startSubscribingTransition(async () => {
            const formData = new FormData();
            formData.append('userId', user.uid);
            formData.append('forumSlug', slug);
            const result = await toggleForumSubscriptionAction(formData);

            if (result.success && result.profile) {
                setProfile(result.profile); // Update global state
                setSelectedForums(result.profile.favoriteForumSlugs || []); // Update local state
                const isJoining = result.profile.favoriteForumSlugs?.includes(slug);
                toast({ title: isJoining ? 'Te has unido al foro' : 'Has dejado el foro' });
            } else {
                toast({
                    variant: 'destructive',
                    title: 'Error',
                    description: result.error?.formErrors?.[0] || 'No se pudo completar la acción.',
                });
            }
            setSubscribingSlug(null);
        });
    };
    
    const handlePreferencesSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!user) return;

        const formData = new FormData(event.currentTarget);
        formData.append('uid', user.uid);

        const result = await updateNotificationPreferencesAction(formData);
        if (result.success) {
            toast({ title: "Preferencias guardadas." });
        } else {
            toast({ variant: "destructive", title: "Error", description: result.error });
        }
    };

    const followedForums = React.useMemo(() => {
        return allForums.filter(f => selectedForums.includes(f.slug));
    }, [selectedForums, allForums]);

    const discoverForums = React.useMemo(() => {
        const lowerCaseSearch = searchTerm.toLowerCase();
        return allForums.filter(f => 
            !selectedForums.includes(f.slug) &&
            (searchTerm === '' ||
             f.name.toLowerCase().includes(lowerCaseSearch) || 
             f.category.toLowerCase().includes(lowerCaseSearch))
        );
    }, [selectedForums, searchTerm, allForums]);
    
    if (authLoading || !user || !profile || allForums.length === 0) {
        return (
            <div className="flex items-center justify-center min-h-[calc(100vh-16rem)]">
                <Card className="w-full max-w-2xl"><CardContent className='p-6'><Loader2 className="mx-auto h-8 w-8 animate-spin" /></CardContent></Card>
            </div>
        )
    }

    const canChangeUsername = !profile?.usernameLastChanged;
    const currentAvatar = newAvatarUrl || user?.photoURL || '';
    const currentCoverPhoto = newCoverPhotoUrl || '';

    return (
        <div className="max-w-2xl mx-auto py-10 space-y-8">
            <Card>
                <CardHeader>
                    <CardTitle className="text-2xl font-bold">Tu Perfil</CardTitle>
                    <CardDescription>Edita tu nombre de usuario y tus fotos de perfil y portada.</CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleProfileSubmit} className="space-y-6">
                        {/* Avatar and Username */}
                        <div className="flex flex-col sm:flex-row items-center gap-6">
                            <div className="relative">
                                <input type="file" ref={fileInputRef} onChange={(e) => handleFileChange(e, 'avatar')} accept="image/*" className="hidden"/>
                                <Avatar className="h-24 w-24 border-4 border-background cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                                    <AvatarImage src={currentAvatar} alt={username} />
                                    <AvatarFallback className="text-4xl">{username ? username.charAt(0) : <User />}</AvatarFallback>
                                </Avatar>
                                <div className="absolute bottom-0 right-0 bg-primary text-primary-foreground rounded-full p-1.5 cursor-pointer hover:bg-primary/90" onClick={() => fileInputRef.current?.click()} title="Cambiar foto de perfil">
                                    <Camera className="h-4 w-4" />
                                </div>
                            </div>
                            <div className="space-y-2 flex-grow w-full">
                                <Label htmlFor="username">Nombre de Usuario</Label>
                                <div className="relative">
                                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                    <Input id="username" name="username" value={username} onChange={(e) => setUsername(e.target.value)} className="pl-10" disabled={!canChangeUsername} />
                                </div>
                                {!canChangeUsername && (
                                <Alert variant="destructive" className="mt-2 text-sm p-2">
                                    <Info className="h-4 w-4" />
                                    <AlertDescription>Ya has cambiado tu nombre de usuario una vez.</AlertDescription>
                                </Alert>
                                )}
                            </div>
                        </div>

                        {/* Bio */}
                        <div className="space-y-2">
                            <Label htmlFor="bio">Biografía</Label>
                            <Textarea
                                id="bio"
                                name="bio"
                                placeholder="Cuéntale a la comunidad un poco sobre ti..."
                                value={bio}
                                onChange={(e) => setBio(e.target.value)}
                                className="resize-none"
                                maxLength={160}
                            />
                            <p className="text-xs text-muted-foreground text-right">{bio.length} / 160</p>
                        </div>


                        {/* Cover Photo */}
                        <div className="space-y-2">
                            <Label htmlFor="cover-photo-url">Foto de Portada</Label>
                            <div className="relative aspect-[16/5] w-full rounded-md overflow-hidden border bg-muted flex items-center justify-center">
                                {currentCoverPhoto ? (
                                    <NextImage src={currentCoverPhoto} alt="Vista previa de portada" fill className="object-cover" unoptimized={currentCoverPhoto.startsWith('data:image')} />
                                ) : (
                                    <p className="text-muted-foreground text-sm">Sin portada</p>
                                )}
                            </div>
                            <div className="flex gap-2">
                                <div className="relative flex-grow">
                                    <ImageIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                    <Input id="cover-photo-url" name="coverPhotoURL" value={newCoverPhotoUrl || ''} onChange={(e) => setNewCoverPhotoUrl(e.target.value)} placeholder="https://..." className="pl-10" />
                                </div>
                                <input type="file" ref={coverFileInputRef} onChange={(e) => handleFileChange(e, 'cover')} accept="image/*" className="hidden"/>
                                <Button type="button" variant="outline" onClick={() => coverFileInputRef.current?.click()}>
                                    <Camera className="mr-2 h-4 w-4" />
                                    Subir
                                </Button>
                            </div>
                        </div>

                        <div className="flex justify-end">
                            <ProfileSubmitButton />
                        </div>
                    </form>
                </CardContent>
            </Card>

            <Separator />
            
            <Card>
                <CardHeader>
                    <CardTitle>Preferencias de Notificaciones</CardTitle>
                    <CardDescription>Elige qué notificaciones quieres recibir en la plataforma.</CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handlePreferencesSubmit} className="space-y-4">
                        <div className="space-y-4">
                            <div className="flex items-center justify-between rounded-lg border p-3">
                                <div>
                                    <Label htmlFor="likes-notif">"Me Gusta" en tus publicaciones</Label>
                                    <p className="text-xs text-muted-foreground">Recibe una alerta cuando a alguien le guste tu publicación.</p>
                                </div>
                                <Switch id="likes-notif" name="likes" defaultChecked={profile.notificationPreferences?.likes} />
                            </div>
                             <div className="flex items-center justify-between rounded-lg border p-3">
                                <div>
                                    <Label htmlFor="reposts-notif">Compartidos de tus publicaciones</Label>
                                    <p className="text-xs text-muted-foreground">Recibe una alerta cuando alguien comparta tu publicación.</p>
                                </div>
                                <Switch id="reposts-notif" name="reposts" defaultChecked={profile.notificationPreferences?.reposts} />
                            </div>
                             <div className="flex items-center justify-between rounded-lg border p-3">
                                <div>
                                    <Label htmlFor="follows-notif">Nuevos seguidores</Label>
                                    <p className="text-xs text-muted-foreground">Recibe una alerta cuando alguien empiece a seguirte.</p>
                                </div>
                                <Switch id="follows-notif" name="follows" defaultChecked={profile.notificationPreferences?.follows} />
                            </div>
                             <div className="flex items-center justify-between rounded-lg border p-3">
                                <div>
                                    <Label htmlFor="mentions-notif">Menciones</Label>
                                    <p className="text-xs text-muted-foreground">Recibe una alerta cuando alguien te mencione en una publicación.</p>
                                </div>
                                <Switch id="mentions-notif" name="mentions" defaultChecked={profile.notificationPreferences?.mentions} />
                            </div>
                        </div>
                        <div className="flex justify-end pt-2">
                            <PreferencesSubmitButton />
                        </div>
                    </form>
                </CardContent>
            </Card>

            <Separator />

            <Card>
                <CardHeader>
                    <CardTitle>Tus Foros</CardTitle>
                    <CardDescription>Estos son los foros que sigues. Tu feed se basa en estas selecciones.</CardDescription>
                </CardHeader>
                <CardContent>
                    {followedForums.length > 0 ? (
                        <div className="space-y-2">
                            {followedForums.map(forum => (
                                <div key={forum.slug} className="flex items-center justify-between p-2 rounded-md bg-secondary/50">
                                    <div>
                                        <p className="font-medium text-secondary-foreground">{forum.name}</p>
                                        <p className="text-xs text-muted-foreground">{forum.category}</p>
                                    </div>
                                    <Button size="sm" variant="outline" onClick={() => handleToggleSubscription(forum.slug)} disabled={isSubscribing}>
                                        {isSubscribing && subscribingSlug === forum.slug ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Minus className="h-4 w-4 mr-1" /> Dejar</>}
                                    </Button>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-center text-muted-foreground py-4">Aún no sigues ningún foro.</p>
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Descubrir Foros</CardTitle>
                    <CardDescription>Encuentra y únete a nuevas comunidades.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input type="text" placeholder="Buscar foros..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10" />
                    </div>
                    <div className="space-y-2 max-h-96 overflow-y-auto pr-2">
                        {discoverForums.map(forum => (
                            <div key={forum.slug} className="flex items-center justify-between p-2 rounded-md">
                                <div>
                                    <p className="font-medium">{forum.name}</p>
                                    <p className="text-xs text-muted-foreground">{forum.category}</p>
                                </div>
                                <Button size="sm" variant="default" onClick={() => handleToggleSubscription(forum.slug)} disabled={isSubscribing}>
                                    {isSubscribing && subscribingSlug === forum.slug ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Plus className="h-4 w-4 mr-1" /> Unirse</>}
                                </Button>
                            </div>
                        ))}
                         {discoverForums.length === 0 && searchTerm && (
                            <p className="text-center text-muted-foreground py-4">No se encontraron foros para "{searchTerm}".</p>
                        )}
                    </div>
                </CardContent>
            </Card>

        </div>
    );
}
