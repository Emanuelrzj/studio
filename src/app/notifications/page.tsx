
'use client';

import * as React from 'react';
import { useAuth } from '@/hooks/use-auth';
import type { Notification } from '@/lib/types';
import { getNotificationsForUser, markNotificationsAsRead } from '@/lib/notifications';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { Bell, Heart, Repeat, UserPlus, Calendar, AtSign, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';

function NotificationIcon({ type }: { type: Notification['type'] }) {
  switch (type) {
    case 'like':
      return <Heart className="h-5 w-5 text-red-500" />;
    case 'repost':
      return <Repeat className="h-5 w-5 text-green-500" />;
    case 'follow':
      return <UserPlus className="h-5 w-5 text-sky-500" />;
    case 'event_reminder':
      return <Calendar className="h-5 w-5 text-primary" />;
    case 'mention':
        return <AtSign className="h-5 w-5 text-purple-500" />;
    default:
      return <Bell className="h-5 w-5" />;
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


export default function NotificationsPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const [notifications, setNotifications] = React.useState<Notification[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);

    React.useEffect(() => {
        if (authLoading) return;
        if (!user) {
            router.push('/login?redirect=/notifications');
            return;
        }

        const fetchAndMarkRead = async () => {
            setIsLoading(true);
            const fetchedNotifications = await getNotificationsForUser(user.uid);
            setNotifications(fetchedNotifications);
            await markNotificationsAsRead(user.uid);
            setIsLoading(false);
        };

        fetchAndMarkRead();
    }, [user, authLoading, router]);

    return (
        <div className="max-w-2xl mx-auto py-10 space-y-6">
             <Button variant="ghost" onClick={() => router.back()}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Volver
            </Button>
            <Card>
                <CardHeader>
                    <CardTitle className="text-2xl font-bold">Notificaciones</CardTitle>
                    <CardDescription>Tu historial de actividad reciente.</CardDescription>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="space-y-4">
                            {[...Array(5)].map((_, i) => (
                                <div key={i} className="flex items-center gap-4">
                                    <Skeleton className="h-8 w-8 rounded-full" />
                                    <div className="flex-grow space-y-2">
                                        <Skeleton className="h-4 w-3/4" />
                                        <Skeleton className="h-3 w-1/4" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : notifications.length > 0 ? (
                        <div className="divide-y -mx-6">
                            {notifications.map((notif) => (
                                <Link key={notif.id} href={notif.href} className="flex items-start gap-4 p-4 hover:bg-accent transition-colors">
                                    <NotificationIcon type={notif.type} />
                                    <div className="text-sm space-y-1">
                                      <NotificationText notification={notif} />
                                      <p className="text-xs text-muted-foreground">
                                        <TimeAgo dateString={notif.createdAt} />
                                      </p>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    ) : (
                        <p className="text-center text-muted-foreground py-8">No tienes notificaciones.</p>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
