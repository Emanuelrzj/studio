
'use client';

import * as React from 'react';
import type { CommunityEvent } from '@/lib/types';
import { cn } from '@/lib/utils';
import { PanelRightClose, PanelRightOpen, Copy, Check, User, Edit, Loader2, Share2, Tv2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { db } from '@/lib/firebase';
import { doc, onSnapshot } from 'firebase/firestore';
import { updatePlaybackAction, changeVideoUrlAction } from '@/app/comunidad/[id]/actions';
import TwitchChat from './twitch-chat';
import { Input } from '@/components/ui/input';
import SocialShare from './social-share';
import VideoPlayer from './video-player';

// Creator controls component
function CreatorControls({ eventId, authorId }: { eventId: string, authorId: string }) {
    const [newUrl, setNewUrl] = React.useState('');
    const [isChanging, setIsChanging] = React.useState(false);
    const { toast } = useToast();

    const handleChangeUrl = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsChanging(true);
        const result = await changeVideoUrlAction({ eventId, userId: authorId, newUrl });
        if (result.success) {
            toast({ title: 'Video cambiado con éxito.' });
            setNewUrl('');
        } else {
            toast({ variant: 'destructive', title: 'Error', description: result.error });
        }
        setIsChanging(false);
    };

    return (
        <div className="p-4 border rounded-lg bg-card mt-4">
            <h3 className="font-bold mb-2 text-lg">Controles del Creador</h3>
            <form onSubmit={handleChangeUrl} className="flex items-center gap-2">
                <Input
                    type="url"
                    placeholder="Pegar nueva URL de video (.mp4, .webm)"
                    value={newUrl}
                    onChange={(e) => setNewUrl(e.target.value)}
                    required
                />
                <Button type="submit" disabled={isChanging}>
                    {isChanging ? <Loader2 className="animate-spin" /> : <Edit />}
                    Cambiar Video
                </Button>
            </form>
        </div>
    );
}

// Main Component
export default function CommunityEventViewer({ event: initialEvent }: { event: CommunityEvent }) {
    const { user } = useAuth();
    const videoRef = React.useRef<HTMLVideoElement>(null);
    const { toast } = useToast();
    
    const [event, setEvent] = React.useState(initialEvent);
    const [chatVisible, setChatVisible] = React.useState(true);
    const [shareUrl, setShareUrl] = React.useState('');
    
    const isCreator = user?.uid === event.author.uid;

    React.useEffect(() => {
        if (typeof window !== 'undefined') {
            setShareUrl(window.location.href);
        }
    }, []);

    // Real-time listener for event state
    React.useEffect(() => {
        if (!event.id || !db) return;
        const unsub = onSnapshot(doc(db, "communityEvents", event.id), (doc) => {
            const data = doc.data();
            if (data) {
                const updatedEvent = {
                    ...data,
                    id: doc.id,
                    createdAt: (data.createdAt as any)?.toDate ? (data.createdAt as any).toDate().toISOString() : data.createdAt,
                    lastUpdateTimestamp: (data.lastUpdateTimestamp as any)?.toDate ? (data.lastUpdateTimestamp as any).toDate().toISOString() : data.lastUpdateTimestamp,
                } as CommunityEvent;
                
                setEvent(updatedEvent);

                const video = videoRef.current;
                if (video && !isCreator) {
                    // Viewer logic: force video state to match database
                    if (video.src !== updatedEvent.url) {
                        video.src = updatedEvent.url;
                        video.load();
                    }
                    
                    if (Math.abs(video.currentTime - updatedEvent.currentTime) > 1.5) {
                        video.currentTime = updatedEvent.currentTime;
                    }
                    
                    if (updatedEvent.playbackStatus === 'playing' && video.paused) {
                        video.play().catch(e => console.error("Viewer playback failed", e));
                    } else if (updatedEvent.playbackStatus === 'paused' && !video.paused) {
                        video.pause();
                    }
                }
            }
        });
        return () => unsub();
    }, [event.id, isCreator]);
    
    // Creator's event handlers to update the database
    const handlePlaybackChange = React.useCallback(async (status: 'playing' | 'paused') => {
        if (!isCreator || !videoRef.current || !user) return;
        await updatePlaybackAction({
            eventId: event.id,
            userId: user.uid,
            playbackStatus: status,
            currentTime: videoRef.current.currentTime,
        });
    }, [isCreator, event.id, user]);

    const handleSeek = React.useCallback(async () => {
        if (!isCreator || !videoRef.current || !user) return;
        await updatePlaybackAction({
            eventId: event.id,
            userId: user.uid,
            playbackStatus: videoRef.current.paused ? 'paused' : 'playing',
            currentTime: videoRef.current.currentTime,
        });
    }, [isCreator, event.id, user]);

    const handleTogglePip = async () => {
        const videoElement = videoRef.current;
        if (!videoElement) {
            toast({ variant: "destructive", title: "Función no disponible", description: "El modo PiP solo está disponible para videos directos." });
            return;
        }
        try {
            if (document.pictureInPictureElement) {
                await document.exitPictureInPicture();
            } else if (document.pictureInPictureEnabled) {
                await videoElement.requestPictureInPicture();
            }
        } catch(error) {
            console.error("PiP Error:", error);
            toast({ variant: "destructive", title: "Error", description: "No se pudo activar el modo PiP." });
        }
    };
    
    return (
        <div className="flex w-full flex-col gap-4">
            <div className="w-full flex-shrink-0">
                <div className='flex items-start md:items-center justify-between flex-wrap gap-4'>
                     <div className="space-y-1">
                        <h1 className="text-3xl font-bold font-headline">{event.title}</h1>
                        <p className="text-muted-foreground">{event.description}</p>
                        <div className="flex items-center text-sm text-muted-foreground pt-1">
                            <User className="mr-1.5 h-4 w-4" />
                            Creado por <strong>{event.author?.username || 'Anónimo'}</strong>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button variant="ghost" size="icon" onClick={handleTogglePip}>
                            <Tv2 className="h-5 w-5" />
                        </Button>
                        <SocialShare
                            shareUrl={shareUrl}
                            shareText={`¡Mira "${event.title}" conmigo en SegundoTiempo!`}
                        >
                            <Button variant="outline">
                                <Share2 className="mr-2 h-4 w-4" />
                                Compartir
                            </Button>
                        </SocialShare>

                        {event.twitchChannel && (
                            <TooltipProvider>
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                    <Button variant="ghost" size="icon" onClick={() => setChatVisible(!chatVisible)} className="hidden md:flex flex-shrink-0">
                                        {chatVisible ? <PanelRightClose /> : <PanelRightOpen />}
                                    </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                    <p>{chatVisible ? 'Ocultar chat' : 'Mostrar chat'}</p>
                                    </TooltipContent>
                                </Tooltip>
                            </TooltipProvider>
                        )}
                    </div>
                </div>
            </div>

            <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1 min-w-0">
                    <div className="w-full aspect-video rounded-lg overflow-hidden flex bg-black">
                        <VideoPlayer src={event.url} ref={videoRef} />
                    </div>
                </div>
                {event.twitchChannel && (
                    <div className={cn(
                          "transition-all duration-300",
                          chatVisible ? "w-full md:w-1/4 h-96 md:h-auto" : "w-0 hidden"
                      )}>
                        {chatVisible && <TwitchChat channel={event.twitchChannel} />}
                    </div>
                )}
            </div>

            {isCreator && (
                <CreatorControls eventId={event.id} authorId={user!.uid} />
            )}
        </div>
    );
}
