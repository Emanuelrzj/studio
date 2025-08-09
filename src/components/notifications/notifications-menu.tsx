
'use client';

import * as React from 'react';
import { Bell, Heart, Repeat, UserPlus, Calendar, AtSign } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/hooks/use-auth';
import {
  getNotificationsForUser,
  getUnreadNotificationsCount,
  markNotificationsAsRead,
} from '@/lib/notifications';
import type { Notification } from '@/lib/types';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import Link from 'next/link';

function NotificationIcon({ type }: { type: Notification['type'] }) {
  switch (type) {
    case 'like':
      return <Heart className="h-4 w-4 text-red-500" />;
    case 'repost':
      return <Repeat className="h-4 w-4 text-green-500" />;
    case 'follow':
      return <UserPlus className="h-4 w-4 text-sky-500" />;
    case 'event_reminder':
      return <Calendar className="h-4 w-4 text-primary" />;
    case 'mention':
        return <AtSign className="h-4 w-4 text-purple-500" />;
    default:
      return <Bell className="h-4 w-4" />;
  }
}

function NotificationText({ notification }: { notification: Notification }) {
    const { actorUsername, type, threadContentPreview, eventTitle } = notification;
    const preview = threadContentPreview ? `"${threadContentPreview}..."` : 'tu publicación';
  
    switch (type) {
      case 'like':
        return <p>A <strong>{actorUsername}</strong> le ha gustado {preview}</p>;
      case 'repost':
        return <p><strong>{actorUsername}</strong> ha compartido {preview}</p>;
      case 'follow':
        return <p><strong>{actorUsername}</strong> ha comenzado a seguirte.</p>;
      case 'event_reminder':
        return <p>Recordatorio: tu evento <strong>{eventTitle}</strong> está por comenzar.</p>;
      case 'mention':
        return <p><strong>{actorUsername}</strong> te ha mencionado en {preview}</p>;
      default:
        return <p>Nueva notificación{notification.actorUsername ? ` de <strong>${notification.actorUsername}</strong>` : ''}.</p>;
    }
}

const TimeAgo = ({ dateString }: { dateString: string }) => {
  const [timeAgo, setTimeAgo] = React.useState('');
  React.useEffect(() => {
    if (dateString) {
      setTimeAgo(formatDistanceToNow(new Date(dateString), { locale: es, addSuffix: true }));
    }
  }, [dateString]);
  return <>{timeAgo}</>;
};

export default function NotificationsMenu() {
  const { user } = useAuth();
  const [notifications, setNotifications] = React.useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = React.useState(0);
  const [isOpen, setIsOpen] = React.useState(false);

  React.useEffect(() => {
    if (!user?.uid) return;

    const fetchUnreadCount = async () => {
      const count = await getUnreadNotificationsCount(user.uid);
      setUnreadCount(count);
    };
    
    fetchUnreadCount();

    const interval = setInterval(fetchUnreadCount, 60000);

    return () => clearInterval(interval);
  }, [user?.uid]);

  const handleOpenChange = async (open: boolean) => {
    setIsOpen(open);
    if (open && user?.uid) {
      const fetchedNotifications = await getNotificationsForUser(user.uid);
      setNotifications(fetchedNotifications);

      if (unreadCount > 0) {
        markNotificationsAsRead(user.uid).then(() => {
            setUnreadCount(0);
        });
      }
    }
  };

  return (
    <DropdownMenu open={isOpen} onOpenChange={handleOpenChange}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 top-0.5 right-0.5 bg-primary"></span>
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel>Notificaciones</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {notifications.length > 0 ? (
          <>
            <div className='max-h-80 overflow-y-auto scrollbar-hide'>
              {notifications.slice(0, 7).map((notif) => (
                  <DropdownMenuItem key={notif.id} asChild className="cursor-pointer">
                    <Link href={notif.href} className="flex items-start gap-3 py-2">
                      <NotificationIcon type={notif.type} />
                      <div className="text-sm space-y-1 whitespace-normal">
                        <NotificationText notification={notif} />
                        <p className="text-xs text-muted-foreground">
                          <TimeAgo dateString={notif.createdAt} />
                        </p>
                      </div>
                    </Link>
                  </DropdownMenuItem>
              ))}
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild className="justify-center cursor-pointer font-semibold">
              <Link href="/notifications">Ver todas las notificaciones</Link>
            </DropdownMenuItem>
          </>
        ) : (
          <p className="p-4 text-sm text-muted-foreground text-center">No tienes notificaciones.</p>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
