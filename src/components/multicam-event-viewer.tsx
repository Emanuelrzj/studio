
'use client';

import * as React from 'react';
import type { SportEvent, Ad, Camera } from '@/lib/types';
import VideoPlayer from '@/components/video-player';
import { cn } from '@/lib/utils';
import EventCountdown from './event-countdown';
import { parseISO, format } from 'date-fns';
import { es } from 'date-fns/locale';
import TwitchChat from './twitch-chat';
import BannerAd from './banner-ad';
import { Button } from './ui/button';
import { PanelRightClose, PanelRightOpen, Replace, PlusCircle, Share2 } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from './ui/tooltip';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogClose,
} from "@/components/ui/dialog";
import NotificationBell from './notification-bell';
import SocialShare from './social-share';
import { useAuth } from '@/hooks/use-auth';

interface MulticamEventViewerProps {
  event: SportEvent;
  ad: Ad | null;
}

export default function MulticamEventViewer({ event, ad }: MulticamEventViewerProps) {
  const [chatVisible, setChatVisible] = React.useState(true);
  const [displayedStreams, setDisplayedStreams] = React.useState<(Camera | null)[]>(Array(4).fill(null));
  const [formattedDate, setFormattedDate] = React.useState('');
  const [shareUrl, setShareUrl] = React.useState('');
  const { user } = useAuth();

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
        setShareUrl(window.location.href);
    }
  }, []);

  React.useEffect(() => {
    try {
      setFormattedDate(format(parseISO(event.dateTime), "eeee d 'de' MMMM - HH:mm 'hs (ARG)'", { locale: es }));
    } catch(e) {
      setFormattedDate('');
    }
  }, [event.dateTime]);

  React.useEffect(() => {
    const handleToggleChat = () => {
      setChatVisible((prev) => !prev);
    };
    window.addEventListener('toggleChat', handleToggleChat);
    return () => {
      window.removeEventListener('toggleChat', handleToggleChat);
    };
  }, []);

  React.useEffect(() => {
    const initialStreams: (Camera | null)[] = Array(4).fill(null);
    if (event.cameras) {
        for (let i = 0; i < Math.min(event.cameras.length, 4); i++) {
            initialStreams[i] = event.cameras[i];
        }
    }
    setDisplayedStreams(initialStreams);
  }, [event.cameras]);


  const handleSelectCamera = (slotIndex: number, camera: Camera) => {
    setDisplayedStreams(prevStreams => {
      const newStreams = [...prevStreams];
      // Simple assignment instead of complex swapping logic
      newStreams[slotIndex] = camera;
      return newStreams;
    });
  };

  return (
    <div className="flex w-full flex-col gap-4">
      {/* Top Info Bar */}
      <div className="w-full flex-shrink-0">
          <div className='flex items-start md:items-center justify-between flex-wrap gap-4'>
              <div className="space-y-1">
                  <h1 className="text-3xl font-bold font-headline">{event.title}</h1>
                  <p className="text-muted-foreground">{event.description} &bull; <span>{formattedDate}</span></p>
                  <EventCountdown dateTime={event.dateTime} endDateTime={event.endDateTime} />
              </div>
              <div className="flex items-center gap-2">
                  <SocialShare shareUrl={shareUrl} shareText={`¡Mira "${event.title}" en multicámara en SegundoTiempo!`}>
                    <Button variant="ghost" size="icon">
                        <Share2 className="h-5 w-5" />
                    </Button>
                  </SocialShare>
                  <NotificationBell event={event} />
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
              </div>
          </div>
      </div>

      {/* Main content with video grid and chat */}
      <div className="flex flex-col md:flex-row gap-4">
        {/* Video grid container */}
        <div className="flex-1 min-w-0">
          <div className="w-full aspect-video grid gap-2 grid-cols-2 grid-rows-2">
            {Array.from({ length: 4 }).map((_, index) => (
                <div key={`video-slot-${index}`} className="w-full bg-muted/20 rounded-lg flex relative group">
                    {displayedStreams[index] ? (
                        <VideoPlayer src={displayedStreams[index]?.url} />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                            <div className="text-center">
                                <PlusCircle className="h-10 w-10 mx-auto mb-2" />
                                <p>Seleccionar cámara</p>
                            </div>
                        </div>
                    )}
                    
                    <Dialog>
                        <DialogTrigger asChild>
                             <Button
                                variant="secondary"
                                size="sm"
                                className="absolute top-2 left-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity"
                                aria-label={`Cambiar cámara para la pantalla ${index + 1}`}
                            >
                                {displayedStreams[index] ? <Replace className="mr-2 h-4 w-4" /> : <PlusCircle className="mr-2 h-4 w-4" />}
                                {displayedStreams[index] ? "Cambiar" : "Añadir"}
                            </Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Seleccionar cámara para Pantalla {index + 1}</DialogTitle>
                            </DialogHeader>
                            <div className="grid grid-cols-1 gap-2 max-h-96 overflow-y-auto">
                                {(event.cameras && event.cameras.length > 0) ? event.cameras.map((cam) => {
                                    return (
                                        <DialogClose key={cam.name} asChild>
                                            <Button
                                                variant={displayedStreams[index]?.name === cam.name ? "default" : "outline"}
                                                className="justify-start"
                                                onClick={() => handleSelectCamera(index, cam)}
                                            >
                                                {cam.name}
                                            </Button>
                                        </DialogClose>
                                    );
                                }) : (
                                  <p className="text-muted-foreground text-center py-4">No hay cámaras configuradas para este evento.</p>
                                )}
                            </div>
                        </DialogContent>
                    </Dialog>
                </div>
            ))}
          </div>
        </div>

        {/* Chat container */}
        <div
          className={cn(
            'transition-all duration-300',
            chatVisible ? 'w-full md:w-1/4 h-96 md:h-auto' : 'w-0 hidden'
          )}
        >
            {chatVisible && <TwitchChat channel={'segundotiempo'} />}
        </div>
      </div>

      {/* Ad Banner */}
      {ad && (
        <div className="flex-shrink-0 my-2">
          <BannerAd ad={ad} />
        </div>
      )}
    </div>
  );
}
