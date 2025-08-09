'use client';

import * as React from 'react';
import VideoPlayer from '@/components/video-player';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { SportEvent, Ad } from '@/lib/types';
import { PlusCircle, PanelRightClose, PanelRightOpen, Replace, ListVideo } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import TwitchChat from '@/components/twitch-chat';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import { isToday, parseISO } from 'date-fns';
import BannerAd from './banner-ad';

interface MulticamPageClientProps {
  events: SportEvent[];
  ad: Ad | null;
}

// Define the shape of a video slot
type VideoSlot = {
  id: number;
  event: SportEvent | null;
  selectedCameraUrl: string | null;
};

export default function MulticamPageClient({ events: allEvents, ad }: MulticamPageClientProps) {
  // Fixed 4 slots. Initialized with an id and null event.
  const [slots, setSlots] = React.useState<VideoSlot[]>(
    Array.from({ length: 4 }, (_, i) => ({ id: i, event: null, selectedCameraUrl: null }))
  );
  const [chatVisible, setChatVisible] = React.useState(true);

  // Filter events to only show those scheduled for today and that are not multicam events themselves.
  const todaysEvents = React.useMemo(() => {
    return allEvents.filter(event => {
      try {
        return isToday(parseISO(event.dateTime)) && !event.isMulticam;
      } catch (e) {
        return false;
      }
    });
  }, [allEvents]);

  // Handle selecting an event for a specific slot.
  const handleSelectStream = (event: SportEvent, slotId: number) => {
    const defaultUrl = (event.cameras && event.cameras.length > 0) ? event.cameras[0].url : (event.videoUrl || null);
    setSlots(currentSlots =>
      currentSlots.map(slot =>
        slot.id === slotId ? { ...slot, event: event, selectedCameraUrl: defaultUrl } : slot
      )
    );
  };
  
  // Handle selecting a camera/option for a specific slot
  const handleSelectCamera = (cameraUrl: string, slotId: number) => {
    setSlots(currentSlots =>
        currentSlots.map(slot =>
            slot.id === slotId ? { ...slot, selectedCameraUrl: cameraUrl } : slot
        )
    );
  };

  return (
    <div className="flex flex-col w-full gap-4">
        {/* Header */}
        <div className="w-full flex-shrink-0">
            <div className='flex items-center justify-between flex-wrap gap-4'>
                <div className="space-y-1">
                    <h1 className="text-3xl font-bold font-headline">Multicam</h1>
                </div>
                <div className="flex items-center gap-2">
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
        <div className="h-[80vh] flex flex-col md:flex-row gap-4">
            <div className="w-full md:w-3/4 flex-grow flex flex-col min-w-0">
                <div className="grid flex-grow gap-2 grid-cols-2 grid-rows-2">
                    {slots.map((slot, index) => (
                    <div key={`video-slot-${slot.id}`} className="w-full bg-muted/20 rounded-lg flex relative group">
                        {slot.event ? (
                            <VideoPlayer src={slot.selectedCameraUrl || undefined} />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                                <div className="text-center">
                                    <PlusCircle className="h-10 w-10 mx-auto mb-2" />
                                    <p>Añadir Evento</p>
                                </div>
                            </div>
                        )}
                        
                        <div className="absolute top-2 left-2 z-10 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Dialog>
                                <DialogTrigger asChild>
                                    <Button
                                        variant="secondary"
                                        size="sm"
                                        aria-label={`Cambiar evento para la pantalla ${index + 1}`}
                                    >
                                        {slot.event ? <Replace className="mr-2 h-4 w-4" /> : <PlusCircle className="mr-2 h-4 w-4" />}
                                        {slot.event ? "Cambiar" : "Añadir"}
                                    </Button>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>Selecciona un evento para la pantalla {index + 1}</DialogTitle>
                                    </DialogHeader>
                                    <div className="grid grid-cols-1 gap-2 max-h-96 overflow-y-auto">
                                        {todaysEvents.length > 0 ? todaysEvents.map((event) => {
                                            return (
                                                <DialogClose key={event.id} asChild>
                                                    <Button
                                                        variant={slot.event?.id === event.id ? "default" : "outline"}
                                                        className="justify-start"
                                                        onClick={() => handleSelectStream(event, slot.id)}
                                                    >
                                                        {event.title}
                                                    </Button>
                                                </DialogClose>
                                            )
                                        }) : (
                                        <p className="text-muted-foreground text-center py-4">No hay eventos programados para hoy.</p>
                                        )}
                                    </div>
                                </DialogContent>
                            </Dialog>

                            {slot.event && slot.event.cameras && slot.event.cameras.length > 1 && (
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button
                                            variant="secondary"
                                            size="sm"
                                            aria-label={`Cambiar opción de video para la pantalla ${index + 1}`}
                                        >
                                            <ListVideo className="mr-2 h-4 w-4" />
                                            Opciones
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent>
                                        <DropdownMenuRadioGroup value={slot.selectedCameraUrl || ''} onValueChange={(value) => handleSelectCamera(value, slot.id)}>
                                        {slot.event.cameras.map((cam) => (
                                            <DropdownMenuRadioItem key={cam.name} value={cam.url}>
                                            {cam.name}
                                            </DropdownMenuRadioItem>
                                        ))}
                                        </DropdownMenuRadioGroup>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            )}
                        </div>
                    </div>
                    ))}
                </div>
            </div>

            <div
                className={cn(
                'transition-all duration-300 ease-in-out h-full',
                chatVisible ? 'w-full md:w-1/4' : 'w-0 hidden'
                )}
            >
                {chatVisible && <TwitchChat channel="segundotiempo" />}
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
