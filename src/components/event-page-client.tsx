
'use client';

import type { SportEvent, Ad } from '@/lib/types';
import * as React from 'react';
import VideoPlayer from '@/components/video-player';
import TwitchChat from '@/components/twitch-chat';
import { cn } from '@/lib/utils';
import { PanelRightClose, PanelRightOpen, Share2, ListVideo } from 'lucide-react';
import { Button } from '@/components/ui/button';
import EventCountdown from './event-countdown';
import { parseISO, format } from 'date-fns';
import { es } from 'date-fns/locale';
import NotificationBell from './notification-bell';
import BannerAd from './banner-ad';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import SocialShare from './social-share';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';


interface EventPageClientProps {
  event: SportEvent;
  ad?: Ad | null;
}

export default function EventPageClient({ event, ad }: EventPageClientProps) {
  const [chatVisible, setChatVisible] = React.useState(true);
  const [formattedDate, setFormattedDate] = React.useState('');
  const [shareUrl, setShareUrl] = React.useState('');
  const [currentVideoUrl, setCurrentVideoUrl] = React.useState(
    (event.cameras && event.cameras.length > 0 ? event.cameras[0].url : event.videoUrl) || ''
  );
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const { toast } = useToast();
  const { user } = useAuth();

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
        setShareUrl(window.location.href);
    }
  }, []);

  React.useEffect(() => {
    try {
      const date = parseISO(event.dateTime);
      setFormattedDate(format(date, "eeee d 'de' MMMM - HH:mm 'hs (ARG)'", { locale: es }));
    } catch(e) {
      setFormattedDate('');
    }
  }, [event.dateTime]);


  React.useEffect(() => {
    const handleToggleChat = () => {
        setChatVisible((prev) => !prev);
    };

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

    window.addEventListener('toggleChat', handleToggleChat);
    window.addEventListener('togglePip', handleTogglePip);

    return () => {
        window.removeEventListener('toggleChat', handleToggleChat);
        window.removeEventListener('togglePip', handleTogglePip);
    };
  }, [toast]);

  return (
    <div className="flex w-full flex-col gap-4">
      {/* Top Info Bar */}
      <div className="w-full flex-shrink-0">
          <div className='flex items-start md:items-center justify-between flex-wrap gap-4'>
              <div className="space-y-1">
                  <div className="flex items-baseline gap-4">
                      <h1 className="text-3xl font-bold font-headline">{event.title}</h1>
                      {event.score && (
                          <p className="text-3xl font-bold text-primary">{event.score}</p>
                      )}
                  </div>
                  <p className="text-muted-foreground">{event.description} &bull; <span>{formattedDate}</span></p>
                  <EventCountdown dateTime={event.dateTime} endDateTime={event.endDateTime} />
              </div>
              <div className="flex items-center gap-2">
                  {event.cameras && event.cameras.length > 1 && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline"><ListVideo className="mr-2 h-4 w-4" /> Opciones</Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent>
                        <DropdownMenuRadioGroup value={currentVideoUrl} onValueChange={setCurrentVideoUrl}>
                          {event.cameras.map((cam) => (
                            <DropdownMenuRadioItem key={cam.name} value={cam.url}>
                              {cam.name}
                            </DropdownMenuRadioItem>
                          ))}
                        </DropdownMenuRadioGroup>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                  <SocialShare shareUrl={shareUrl} shareText={`¡Mira "${event.title}" en vivo en SegundoTiempo!`}>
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

      {/* Main Content: Video and Chat */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1 min-w-0">
            <div className="w-full aspect-video rounded-lg overflow-hidden flex bg-black">
                <VideoPlayer src={currentVideoUrl} ref={videoRef} />
            </div>
        </div>
        <div className={cn(
              "transition-all duration-300",
              chatVisible ? "w-full md:w-1/4 h-96 md:h-auto" : "w-0 hidden"
          )}>
            {chatVisible && <TwitchChat channel={'segundotiempo'} />}
        </div>
      </div>

      {/* Ad Banner */}
      {ad && (
        <div className="my-2">
          <BannerAd ad={ad} />
        </div>
      )}
    </div>
  );
}
