
'use client';

import type { SportEvent } from '@/lib/types';
import Link from 'next/link';
import { Badge } from './ui/badge';
import EventCountdown from './event-countdown';
import { Button } from './ui/button';
import { ArrowRight, Clock, BarChart3 } from 'lucide-react';
import * as React from 'react';
import { format, parseISO, isPast } from 'date-fns';
import { es } from 'date-fns/locale';
import NotificationBell from './notification-bell';

interface AgendaListProps {
  events: SportEvent[];
}

const ClientFormattedTime = ({ dateString }: { dateString: string }) => {
  const [formattedTime, setFormattedTime] = React.useState('');

  React.useEffect(() => {
    if (dateString) {
      try {
        setFormattedTime(format(parseISO(dateString), "HH:mm 'hs'", { locale: es }));
      } catch (e) {
        setFormattedTime('');
      }
    }
  }, [dateString]);

  return <>{formattedTime}</>;
};

const getEventIcon = (category: SportEvent['category']) => {
  switch (category) {
    case 'Fútbol':
      return '⚽';
    case 'Fórmula 1':
      return '🏎️';
    case 'Básquet':
      return '🏀';
    case 'Peleas':
      return '🥊';
    default:
      return <Clock className="h-6 w-6 text-secondary-foreground" />;
  }
};

export default function AgendaList({ events }: AgendaListProps) {
  return (
    <div className="flow-root">
      <ul className="-mb-8">
        {events.map((event, eventIdx) => {
          const eventDate = parseISO(event.dateTime);
          const hasFinished = isPast(eventDate);
          const hasStats = hasFinished && (!!event.score || (!!event.teamStats && event.teamStats.length > 0));

          return (
            <li key={event.id}>
              <div className="relative pb-8">
                {eventIdx !== events.length - 1 ? (
                  <span className="absolute left-6 top-5 -ml-px h-full w-0.5 bg-border" aria-hidden="true" />
                ) : null}
                <div className="relative flex items-start space-x-4">
                  <div className="relative px-1">
                      <div className="h-12 w-12 bg-secondary rounded-full ring-4 ring-background flex items-center justify-center text-xl">
                          {getEventIcon(event.category)}
                      </div>
                  </div>
                  <div className="min-w-0 flex-1 py-1.5">
                    <div className="md:grid md:grid-cols-3 md:gap-4 items-start">
                      <div className="md:col-span-2">
                        <div className="flex justify-between items-start">
                            <div>
                                <div className="flex items-center gap-2 mb-1">
                                    <Badge variant="outline">{event.category}</Badge>
                                    {event.isMulticam && <Badge variant="secondary">Multicam</Badge>}
                                    <p className="text-sm text-muted-foreground">
                                        <ClientFormattedTime dateString={event.dateTime} />
                                    </p>
                                </div>
                                <div className="flex items-baseline gap-4">
                                  <h3 className="text-xl font-bold font-headline text-foreground">{event.title}</h3>
                                  {event.score && <p className="text-lg font-bold text-primary">{event.score}</p>}
                                </div>
                                <p className="text-muted-foreground mt-1">{event.description}</p>
                            </div>
                            {!hasFinished && <NotificationBell event={event} className="hidden md:flex flex-shrink-0 ml-4" />}
                        </div>
                      </div>
                      <div className="flex flex-col items-start md:items-end mt-4 md:mt-0 space-y-2">
                           <EventCountdown dateTime={event.dateTime} endDateTime={event.endDateTime} />
                          <div className="flex items-center gap-2 w-full md:w-auto">
                            {!hasFinished && <NotificationBell event={event} className="md:hidden flex-shrink-0" />}
                            
                            {hasStats ? (
                                <Button asChild className="group flex-grow">
                                    <Link href={`/stats/${event.id}`}>
                                        Ver Estadísticas
                                        <BarChart3 className="ml-2 h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                                    </Link>
                                </Button>
                            ) : !hasFinished ? (
                                <Button asChild className="group flex-grow">
                                    <Link href={event.isMulticam ? `/multicam/${event.id}` : `/event/${event.id}`}>
                                        Ver Evento
                                        <ArrowRight className="ml-2 h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                                    </Link>
                                </Button>
                            ) : null}

                          </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  );
}
