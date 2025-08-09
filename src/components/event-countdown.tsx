
'use client';

import * as React from 'react';
import { parseISO, differenceInSeconds, formatDistanceToNowStrict, isBefore, isAfter } from 'date-fns';
import { es } from 'date-fns/locale';

interface EventCountdownProps {
  dateTime: string;
  endDateTime?: string | null;
  isCard?: boolean;
}

// Helper to format remaining time
const formatDuration = (totalSeconds: number) => {
  if (totalSeconds <= 0) return '';

  const days = Math.floor(totalSeconds / 86400);
  totalSeconds %= 86400;
  const hours = Math.floor(totalSeconds / 3600);
  totalSeconds %= 3600;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);

  let parts = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  if (days === 0 && hours === 0) { // Only show seconds if less than an hour away
      if (minutes > 0 || seconds > 0) parts.push(`${seconds}s`);
  }

  return parts.join(' ');
};

type CountdownStatus = 'upcoming' | 'live' | 'finished' | 'loading';

export default function EventCountdown({ dateTime, endDateTime, isCard = false }: EventCountdownProps) {
  const [[status, remainingTime], setCountdownState] = React.useState<[CountdownStatus, string]>(['loading', '']);

  React.useEffect(() => {
    const updateCountdown = () => {
      try {
        const eventStartDate = parseISO(dateTime);
        const eventEndDate = endDateTime ? parseISO(endDateTime) : null;
        const now = new Date();

        if (isBefore(now, eventStartDate)) {
            const diffSeconds = differenceInSeconds(eventStartDate, now);
            setCountdownState(['upcoming', formatDuration(diffSeconds)]);
            return;
        }

        if (eventEndDate) {
            if (isBefore(now, eventEndDate)) {
                setCountdownState(['live', '¡EN VIVO!']);
            } else {
                setCountdownState(['finished', `Finalizó ${formatDistanceToNowStrict(eventEndDate, { addSuffix: true, locale: es })}`]);
            }
        } else {
            // Fallback: 2 hour window for events without an end time
            const diffSecondsFromStart = differenceInSeconds(now, eventStartDate);
            if (diffSecondsFromStart < 7200) { // 2 hours in seconds
                setCountdownState(['live', '¡EN VIVO!']);
            } else {
                setCountdownState(['finished', `Finalizó ${formatDistanceToNowStrict(eventStartDate, { addSuffix: true, locale: es })}`]);
            }
        }
      } catch (e) {
        setCountdownState(['finished', 'Fecha inválida']);
      }
    };

    updateCountdown(); // Initial call
    const interval = setInterval(updateCountdown, 1000);

    return () => clearInterval(interval);
  }, [dateTime, endDateTime]);

  if (status === 'loading') {
    // Render a placeholder or nothing on the server and initial client render to prevent hydration mismatch.
    return <p className="text-sm text-muted-foreground h-5">&nbsp;</p>; 
  }
  
  if (isCard) {
    if (status === 'live') {
      return (
        <div className="inline-flex items-center gap-1.5 rounded-full border border-red-500/30 bg-red-500/10 px-2 py-0.5 text-xs font-medium text-red-500">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
          </span>
          EN VIVO
        </div>
      );
    }
    if (status === 'upcoming') {
      return <p className="text-sm text-primary font-medium">Comienza en: {remainingTime}</p>;
    }
    return <p className="text-sm text-muted-foreground">{remainingTime}</p>;
  }

  // Default rendering for event page
  if (status === 'live') {
      return (
        <div className="inline-flex items-center gap-2 rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1 text-sm font-semibold text-red-500">
            <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500"></span>
            </span>
            EN VIVO
        </div>
      );
  }
   if (status === 'finished') {
    return <p className="text-muted-foreground">{remainingTime}</p>;
  }
  return <p className="text-muted-foreground">Comienza en: {remainingTime}</p>;
}
