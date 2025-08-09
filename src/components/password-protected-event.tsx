
'use client';

import * as React from 'react';
import type { CommunityEvent } from '@/lib/types';
import CommunityEventViewer from '@/components/community-event-viewer';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Lock, LogIn, Loader2 } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';

interface PasswordProtectedEventProps {
  event: CommunityEvent;
}

export default function PasswordProtectedEvent({ event }: PasswordProtectedEventProps) {
  const [isAuthenticated, setIsAuthenticated] = React.useState(false);
  const [password, setPassword] = React.useState('');
  const { toast } = useToast();
  const { user, loading: authLoading } = useAuth();
  const adminEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL;
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === event.password) {
      setIsAuthenticated(true);
      try {
        sessionStorage.setItem(`event-auth-${event.id}`, 'true');
      } catch (error) {
        console.warn('Session storage is not available.');
      }
    } else {
      toast({
        variant: 'destructive',
        title: 'Contraseña incorrecta',
        description: 'Por favor, inténtalo de nuevo.',
      });
      setPassword('');
    }
  };
  
  React.useEffect(() => {
    if (authLoading) return; // Wait until auth state is resolved

    // Check for admin user
    const isAdmin = user && adminEmail && user.email === adminEmail;
    // Check if the current user is the author of the event
    const isAuthor = user && user.uid === event.author.uid;

    if (isAdmin || isAuthor) {
      setIsAuthenticated(true);
      return;
    }

    // Check for session storage auth for regular users
    try {
        const isAlreadyAuthed = sessionStorage.getItem(`event-auth-${event.id}`) === 'true';
        if (isAlreadyAuthed) {
            setIsAuthenticated(true);
        }
    } catch (error) {
        console.warn('Session storage is not available.');
    }
  }, [event.id, event.author.uid, user, authLoading, adminEmail]);

  if (isAuthenticated) {
    return <CommunityEventViewer event={event} />;
  }
  
  // Show a loader while checking auth state
  if (authLoading) {
    return (
        <div className="flex items-center justify-center min-h-[calc(100vh-16rem)]">
            <Loader2 className="h-8 w-8 animate-spin" />
        </div>
    );
  }

  // If not authenticated and not loading, show password form
  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-16rem)]">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
            <Lock className="mx-auto h-12 w-12 text-primary"/>
            <CardTitle className="text-2xl font-bold">Evento Privado</CardTitle>
            <CardDescription>Este evento está protegido por contraseña. Ingresa la clave para continuar.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="password">Contraseña</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <Button type="submit" className="w-full">
              <LogIn className="mr-2 h-4 w-4" />
              Acceder al Evento
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
