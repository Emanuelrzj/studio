'use client';

import * as React from 'react';
import type { SportEvent } from '@/lib/types';
import AgendaList from '@/components/agenda-list';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react';
import { format, parseISO, isSameDay, addDays, subDays, isToday, isBefore, isAfter, startOfDay } from 'date-fns';
import { es } from 'date-fns/locale';

interface AgendaViewProps {
  allEvents: SportEvent[];
}

export default function AgendaView({ allEvents }: AgendaViewProps) {
  const [currentDate, setCurrentDate] = React.useState(new Date());

  const handlePrevDay = () => {
    setCurrentDate(subDays(currentDate, 1));
  };

  const handleNextDay = () => {
    setCurrentDate(addDays(currentDate, 1));
  };

  const handleGoToToday = () => {
    setCurrentDate(new Date());
  };

  const filteredEvents = allEvents.filter(event => {
    try {
      const eventDate = parseISO(event.dateTime);
      return isSameDay(eventDate, currentDate);
    } catch (e) {
      return false;
    }
  });

  const formattedDate = format(currentDate, "EEEE, d 'de' MMMM 'de' yyyy", { locale: es });
  const isCurrentDayToday = isToday(currentDate);

  // Define date limits relative to today
  const today = startOfDay(new Date());
  const pastLimit = subDays(today, 3);
  const futureLimit = addDays(today, 3);
  
  // Normalize currentDate for comparison to avoid time-of-day issues
  const currentDay = startOfDay(currentDate);

  const disablePrev = isSameDay(currentDay, pastLimit) || isBefore(currentDay, pastLimit);
  const disableNext = isSameDay(currentDay, futureLimit) || isAfter(currentDay, futureLimit);


  return (
    <div>
      <div className="flex flex-col sm:flex-row items-center justify-center sm:justify-between gap-4 mb-8 p-4 border rounded-lg bg-card shadow-sm">
        <Button variant="outline" onClick={handlePrevDay} disabled={disablePrev}>
          <ChevronLeft className="mr-2 h-4 w-4" />
          Anterior
        </Button>
        <div className="text-center">
            <h2 className="text-xl md:text-2xl font-bold font-headline capitalize">{formattedDate}</h2>
            {!isCurrentDayToday && (
                 <Button variant="link" size="sm" onClick={handleGoToToday} className="h-auto p-0 text-primary">
                    Volver a hoy
                </Button>
            )}
        </div>
        <Button variant="outline" onClick={handleNextDay} disabled={disableNext}>
          Siguiente
          <ChevronRight className="ml-2 h-4 w-4" />
        </Button>
      </div>

      {filteredEvents.length > 0 ? (
        <AgendaList events={filteredEvents} />
      ) : (
        <div className="text-center py-16 text-muted-foreground flex flex-col items-center gap-4 border-2 border-dashed rounded-lg">
            <CalendarDays className="h-12 w-12" />
            <p className="text-lg font-medium">No hay eventos programados para este día.</p>
            <p>Prueba a navegar a otro día o vuelve a hoy.</p>
        </div>
      )}
    </div>
  );
}
