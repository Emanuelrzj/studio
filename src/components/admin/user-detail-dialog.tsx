'use client';

import * as React from 'react';
import type { UserDbProfile } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { User, MessageSquare, ShieldAlert, Flag, Clock } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';

interface UserDetailDialogProps {
  user: UserDbProfile;
}

const TimeAgo = ({ dateString }: { dateString: string | null | undefined }) => {
    const [timeAgo, setTimeAgo] = React.useState('');
    React.useEffect(() => {
        if (dateString) {
            setTimeAgo(formatDistanceToNow(new Date(dateString), { locale: es, addSuffix: true }));
        }
    }, [dateString]);
    return <>{timeAgo || 'Nunca'}</>;
};

export default function UserDetailDialog({ user }: UserDetailDialogProps) {
  return (
    <DialogContent className="sm:max-w-md">
      <DialogHeader>
        <div className="flex items-center gap-4">
          <Avatar className="h-12 w-12">
            <AvatarImage src={user.photoURL || ''} alt={user.username} />
            <AvatarFallback className="text-xl">{user.username ? user.username.charAt(0).toUpperCase() : 'U'}</AvatarFallback>
          </Avatar>
          <div>
            <DialogTitle className="text-2xl flex items-center gap-2">
              {user.displayName}
              {user.role && user.role !== 'user' && (
                <Badge variant="secondary" className={cn(
                  "capitalize",
                  user.role === 'admin' && 'bg-destructive border-destructive text-destructive-foreground hover:bg-destructive/90',
                  user.role === 'mod' && 'bg-blue-500 border-blue-500 text-white hover:bg-blue-500/90',
                  user.role === 'vip' && 'bg-yellow-500 border-yellow-500 text-black hover:bg-yellow-500/90'
                )}>
                  {user.role}
                </Badge>
              )}
            </DialogTitle>
            <DialogDescription>@{user.username}</DialogDescription>
          </div>
        </div>
      </DialogHeader>
      <div className="grid grid-cols-2 gap-4 py-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Publicaciones</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{user.threadCount ?? 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Última Actividad</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold capitalize">
              <TimeAgo dateString={user.lastActivity} />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Denuncias Hechas</CardTitle>
            <Flag className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{user.reportsMadeCount ?? 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Denuncias Recibidas</CardTitle>
            <ShieldAlert className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{user.reportsReceivedCount ?? 0}</div>
          </CardContent>
        </Card>
      </div>
    </DialogContent>
  );
}
