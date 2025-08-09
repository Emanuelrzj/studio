
'use client';

import Link from "next/link";
import Image from "next/image";
import type { SportEvent } from "@/lib/types";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowRight, CalendarDays, Clapperboard } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import EventCountdown from "./event-countdown";
import * as React from 'react';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import NotificationBell from "./notification-bell";

interface EventCardProps {
  event: SportEvent;
}

const getEventHint = (category: SportEvent['category']) => {
  switch (category) {
    case 'Fútbol':
      return 'soccer match';
    case 'Fórmula 1':
      return 'formula 1 race';
    case 'Básquet':
      return 'basketball game';
    case 'Peleas':
      return 'mma fight';
    default:
      return 'sports event';
  }
};

export default function EventCard({ event }: EventCardProps) {
  const [formattedDate, setFormattedDate] = React.useState('');

  const thumbnailZoom = event.thumbnailZoom || 100;
  const thumbnailPositionX = event.thumbnailPositionX || 50;
  const thumbnailPositionY = event.thumbnailPositionY || 50;

  React.useEffect(() => {
    try {
      const date = parseISO(event.dateTime);
      setFormattedDate(format(date, "E, d MMM - HH:mm 'hs'", { locale: es }));
    } catch (error) {
      setFormattedDate("Fecha inválida");
    }
  }, [event.dateTime]);
  
  const href = event.isMulticam ? `/multicam/${event.id}` : `/event/${event.id}`;

  return (
    <Card className="w-[320px] flex-shrink-0 overflow-hidden text-left transition-all duration-300 ease-in-out hover:shadow-xl hover:-translate-y-1 flex flex-col">
      <CardHeader className="flex-grow p-4">
        <div className="relative aspect-video w-full mb-4 overflow-hidden rounded-md bg-muted/20">
          <Badge 
            className="absolute top-2 left-2 z-10"
            data-ai-hint="category badge"
          >
            {event.category}
          </Badge>
          
          <div className="absolute top-2 right-2 z-10">
            <NotificationBell event={event} className="h-8 w-8 bg-background/60 backdrop-blur-sm hover:bg-background/80" />
          </div>

          {event.isMulticam && (
            <Badge variant="secondary" className="absolute bottom-2 right-2 z-10 backdrop-blur-sm">
              <Clapperboard className="mr-1.5 h-4 w-4" />
              Multicam
            </Badge>
          )}
          <Image
            src={event.thumbnailUrl}
            alt={`Thumbnail for ${event.title}`}
            fill
            className="transition-transform duration-200"
            style={{
                objectFit: 'cover',
                objectPosition: `${thumbnailPositionX}% ${thumbnailPositionY}%`,
                transform: `scale(${thumbnailZoom / 100})`,
            }}
            data-ai-hint={getEventHint(event.category)}
            unoptimized={true}
          />
        </div>
        <CardTitle className="font-headline">{event.title}</CardTitle>
        <CardDescription>{event.description}</CardDescription>
        
        {event.score && (
          <div className="pt-3 text-center">
            <p className="text-2xl font-bold tracking-tighter text-foreground">{event.score}</p>
          </div>
        )}

        <div className="pt-2 space-y-2">
            <div className="flex items-center text-sm text-muted-foreground">
                <CalendarDays className="mr-1.5 h-4 w-4" />
                <span>{formattedDate}</span>
            </div>
            <div className="flex items-center h-6">
                 <EventCountdown dateTime={event.dateTime} endDateTime={event.endDateTime} isCard={true} />
            </div>
        </div>
      </CardHeader>
      <CardFooter className="p-4 pt-0">
        <Button asChild className="group w-full">
          <Link href={href}>
            Ver Evento <ArrowRight className="ml-2 h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
