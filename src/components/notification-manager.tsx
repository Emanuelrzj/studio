'use client';

import * as React from 'react';
import { parseISO, differenceInMinutes, isPast } from 'date-fns';

const STORAGE_KEY = 'segundoTiempo-notifications';
const NOTIFICATION_WINDOW_MINUTES = 10;

interface StoredNotification {
  id: string;
  title: string;
  dateTime: string;
  notified: boolean;
  href: string;
}

export default function NotificationManager() {
  React.useEffect(() => {
    if (typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') {
      return;
    }

    const checkNotifications = () => {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) return;

      let subscriptions: StoredNotification[] = JSON.parse(stored);
      let needsUpdate = false;
      
      const updatedSubscriptions = subscriptions.filter(sub => {
        const eventDate = parseISO(sub.dateTime);
        // Clean up old events (e.g., more than 2 hours past)
        if (isPast(eventDate) && differenceInMinutes(new Date(), eventDate) > 120) {
            needsUpdate = true;
            return false; // Remove from array
        }
        return true;
      });


      updatedSubscriptions.forEach((sub, index) => {
        const eventDate = parseISO(sub.dateTime);
        const minutesUntilEvent = differenceInMinutes(eventDate, new Date());

        // Notify if event is within the window and hasn't been notified yet
        if (minutesUntilEvent <= NOTIFICATION_WINDOW_MINUTES && minutesUntilEvent > -120 && !sub.notified) {
          const notification = new Notification('¡Tu evento está por comenzar!', {
            body: `"${sub.title}" empieza en menos de ${NOTIFICATION_WINDOW_MINUTES} minutos.`,
            icon: '/favicon.ico',
            tag: sub.id,
          });

          notification.onclick = () => {
            window.open(sub.href, '_blank');
          };
          
          updatedSubscriptions[index].notified = true;
          needsUpdate = true;
        }
      });

      if (needsUpdate) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedSubscriptions));
      }
    };

    // Check immediately on load and then every minute
    checkNotifications();
    const intervalId = setInterval(checkNotifications, 60 * 1000);

    return () => clearInterval(intervalId);
  }, []);

  return null; // This component does not render anything
}
