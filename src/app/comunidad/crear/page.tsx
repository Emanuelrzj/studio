
'use client';

import * as React from 'react';
import { useFormState, useFormStatus } from 'react-dom';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { createCommunityEventAction } from './actions';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Loader2, Link as LinkIcon, Twitch, Share2, Type, FileText, Lock } from 'lucide-react';

type FormState = {
    success: boolean;
    eventId?: string;
    error?: string;
};

function SubmitButton() {
    const { pending } = useFormStatus();
    return (
        <Button type="submit" className="w-full" disabled={pending}>
            {pending ? (
                <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creando...
                </>
            ) : (
                <>
                    <Share2 className="mr-2 h-4 w-4" />
                    Crear y Compartir
                </>
            )}
        </Button>
    );
}

export default function CreateCommunityEventPage() {
    const { user, profile, loading: authLoading } = useAuth();
    const router = useRouter();
    const { toast } = useToast();
    const [isPrivate, setIsPrivate] = React.useState(false);
    
    const initialState: FormState = { success: false };
    const [state, formAction] = useFormState(createCommunityEventAction, initialState);

    React.useEffect(() => {
        if (!authLoading && !user) {
            router.replace('/login?redirect=/comunidad/crear');
        }
    }, [user, authLoading, router]);
    
    React.useEffect(() => {
        if (state.success && state.eventId) {
            toast({
                title: '¡Evento creado!',
                description: 'Tu evento ahora es visible para la comunidad.',
            });
            router.push(`/comunidad/${state.eventId}`);
        } else if (state.error) {
            toast({
                variant: 'destructive',
                title: 'Error al crear el evento',
                description: state.error,
            });
        }
    }, [state, router, toast]);

    if (authLoading || !user || !profile) {
        return (
            <div className="flex items-center justify-center min-h-[calc(100vh-16rem)]">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }

    return (
        <div className="flex items-center justify-center min-h-[calc(100vh-16rem)]">
            <Card className="w-full max-w-xl">
                <CardHeader className="text-center">
                    <CardTitle className="text-4xl font-headline font-bold">Crear Evento de la Comunidad</CardTitle>
                    <CardDescription className="text-lg text-muted-foreground pt-2">
                        Comparte un video o transmisión en vivo con todos.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form action={formAction} className="space-y-6">
                        <input type="hidden" name="authorUid" value={user.uid} />
                        <input type="hidden" name="authorUsername" value={profile.username} />
                        
                        <div className="space-y-2">
                            <Label htmlFor="title">Título del Evento</Label>
                            <div className="relative flex-grow">
                                <Type className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input id="title" name="title" type="text" placeholder="Ej: Resumen de la fecha" className="pl-10" required />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="description">Descripción</Label>
                            <div className="relative flex-grow">
                                <FileText className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input id="description" name="description" type="text" placeholder="Un breve resumen de lo que se verá" className="pl-10" required />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="video-url">Enlace del video</Label>
                            <div className="relative flex-grow">
                                <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input id="video-url" name="url" type="url" placeholder="https://player.vimeo.com/video/..." className="pl-10" required />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="twitch-channel">Canal de Twitch (opcional)</Label>
                            <div className="relative flex-grow">
                                <Twitch className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input id="twitch-channel" name="twitchChannel" type="text" placeholder="ej: pokimane" className="pl-10" />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="private-switch" className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm cursor-pointer">
                                <div className="space-y-0.5">
                                    <p className="text-base font-medium">Evento Privado</p>
                                    <p className="text-sm text-muted-foreground">Si está activado, se requerirá una contraseña para ver el evento.</p>
                                </div>
                                <Switch id="private-switch" name="isPrivate" checked={isPrivate} onCheckedChange={setIsPrivate} />
                            </Label>
                        </div>
                        {isPrivate && (
                             <div className="space-y-2">
                                <Label htmlFor="password">Contraseña del Evento</Label>
                                <div className="relative flex-grow">
                                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                    <Input id="password" name="password" type="password" placeholder="Mínimo 4 caracteres" className="pl-10" required />
                                </div>
                            </div>
                        )}
                        <SubmitButton />
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
