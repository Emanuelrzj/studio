
'use client';

import * as React from 'react';
import type { SportEvent } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Bell, BellRing, BellOff, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useAuth } from '@/hooks/use-auth';
import { addEventNotification, removeEventNotification } from '@/lib/notifications';
import { isPast, parseISO } from 'date-fns';

const STORAGE_KEY = 'segundoTiempo-notifications';

interface StoredNotification {
  id: string;
  title: string;
  dateTime: string;
  notified: boolean;
  href: string;
}

interface NotificationBellProps {
    event: SportEvent;
    className?: string;
}

export default function NotificationBell({ event, className }: NotificationBellProps) {
  const [isSubscribed, setIsSubscribed] = React.useState(false);
  const [permission, setPermission] = React.useState<NotificationPermission>('default');
  const [isLoading, setIsLoading] = React.useState(true);
  const [isFinished, setIsFinished] = React.useState(false);
  const { toast } = useToast();
  const { user } = useAuth();

  const getSubscriptions = React.useCallback((): StoredNotification[] => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const subscriptions = JSON.parse(stored);
        if (Array.isArray(subscriptions)) {
          return subscriptions;
        }
      }
    } catch (e) {
      console.error("Failed to parse subscriptions from localStorage, clearing it.", e);
      localStorage.removeItem(STORAGE_KEY);
    }
    return [];
  }, []);

  React.useEffect(() => {
    const checkSubscriptionStatus = () => {
        setIsLoading(true);
        // The UI state is always driven by what's in the browser's localStorage.
        const browserSubscriptions = getSubscriptions();
        setIsSubscribed(browserSubscriptions.some(sub => sub.id === event.id));
        
        if (typeof window !== 'undefined' && 'Notification' in window) {
            setPermission(Notification.permission);
        }

        // Check if the event has already passed
        try {
            const eventDate = parseISO(event.dateTime);
            if (isPast(eventDate)) {
                setIsFinished(true);
            }
        } catch (e) {
            console.error("Invalid date format for event:", event.id);
        }

        setIsLoading(false);
    }
    checkSubscriptionStatus();
  }, [event.id, event.dateTime, getSubscriptions]);

  const saveSubscriptions = (subscriptions: StoredNotification[]) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(subscriptions));
  };

  const subscribe = async () => {
    setIsLoading(true);

    // Always handle browser notification
    const subscriptions = getSubscriptions();
    const href = event.isMulticam ? `/multicam/${event.id}` : `/event/${event.id}`;
    if (!subscriptions.some(sub => sub.id === event.id)) {
      subscriptions.push({ id: event.id, title: event.title, dateTime: event.dateTime, notified: false, href });
      saveSubscriptions(subscriptions);
    }

    // If user is logged in, also save to DB for cross-device/in-app notifications
    if (user) {
        await addEventNotification(user.uid, event);
    }
    
    setIsSubscribed(true);
    toast({
      title: '¡Suscripción activada!',
      description: `Te notificaremos cuando "${event.title}" esté por comenzar.`,
    });
    
    setIsLoading(false);
  };

  const unsubscribe = async () => {
    setIsLoading(true);

    // Always handle browser notification
    let subscriptions = getSubscriptions();
    subscriptions = subscriptions.filter(sub => sub.id !== event.id);
    saveSubscriptions(subscriptions);

    // If user is logged in, also remove from DB
    if (user) {
        await removeEventNotification(user.uid, event.id);
    }

    setIsSubscribed(false);
    toast({
      title: 'Suscripción cancelada',
      description: `Ya no recibirás notificaciones para "${event.title}".`,
    });

    setIsLoading(false);
  };

  const handleClick = async () => {
    if (isFinished) return; // Don't do anything if event is over

    if (!('Notification' in window)) {
      toast({ variant: 'destructive', title: 'Error', description: 'Tu navegador no soporta notificaciones.' });
      return;
    }

    if (permission === 'granted') {
      isSubscribed ? await unsubscribe() : await subscribe();
    } else if (permission === 'default') {
      const newPermission = await Notification.requestPermission();
      setPermission(newPermission);
      if (newPermission === 'granted') {
        await subscribe();
      } else {
        toast({
          variant: 'destructive',
          title: 'Permiso denegado',
          description: 'No podemos enviarte notificaciones si no nos das permiso.',
        });
      }
    } else { // permission === 'denied'
      toast({
        variant: 'destructive',
        title: 'Notificaciones bloqueadas',
        description: 'Debes habilitar las notificaciones para este sitio en la configuración de tu navegador.',
      });
    }
  };

  const getTooltipContent = () => {
    if (isLoading) return 'Cargando...';
    if (isFinished) return 'Este evento ya ha finalizado.';
    if (permission === 'denied') return 'Notificaciones bloqueadas';
    return isSubscribed ? 'Cancelar notificación' : 'Notificarme cuando empiece';
  }

  const getIcon = () => {
    if (isLoading) return <Loader2 className="h-4 w-4 animate-spin" />;
    if (isFinished || permission === 'denied') return <BellOff className="h-4 w-4" />;
    return isSubscribed ? <BellRing className="h-4 w-4 text-primary" /> : <Bell className="h-4 w-4" />;
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon" onClick={handleClick} className={className} disabled={isFinished || permission === 'denied' || isLoading}>
            {getIcon()}
            <span className="sr-only">{getTooltipContent()}</span>
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>{getTooltipContent()}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
