'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { ShieldCheck, Loader2 } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { GoogleAuthProvider, signInWithRedirect } from 'firebase/auth';
import { auth, firebaseEnabled } from '@/lib/firebase';

const GoogleIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}><title>Google</title><path d="M12.48 10.92v3.28h7.84c-.24 1.84-.85 3.18-1.73 4.1-1.02 1.08-2.58 1.98-4.48 1.98-3.52 0-6.43-2.88-6.43-6.43s2.91-6.43 6.43-6.43c1.93 0 3.26.74 4.18 1.62l2.54-2.54C18.27 1.99 15.64 1 12.48 1 5.88 1 1 5.88 1 12.48s4.88 11.48 11.48 11.48c6.48 0 11.02-4.56 11.02-11.02 0-1.24-.12-2.34-.36-3.48z"/></svg>
);

export default function AdminLoginPage() {
  const { user, loading } = useAuth();
  const [isSigningIn, setIsSigningIn] = React.useState(false);
  const router = useRouter();
  const { toast } = useToast();
  const adminEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL;

  React.useEffect(() => {
    // Si el usuario ya está logueado y es admin, lo redirigimos directamente.
    if (!loading && user && adminEmail && user.email === adminEmail) {
      router.replace('/admin/dashboard');
    }
  }, [user, loading, router, adminEmail]);

  const handleAdminLogin = async () => {
    setIsSigningIn(true);
    if (!firebaseEnabled || !auth) {
      toast({ variant: 'destructive', title: 'Firebase no configurado' });
      setIsSigningIn(false);
      return;
    }
    if (!adminEmail) {
      toast({ variant: 'destructive', title: 'Admin no configurado', description: 'La variable NEXT_PUBLIC_ADMIN_EMAIL no está definida en el archivo .env' });
      setIsSigningIn(false);
      return;
    }
    const provider = new GoogleAuthProvider();
    try {
      // El resultado será manejado por el AuthProvider y el layout de admin
      await signInWithRedirect(auth, provider);
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error de inicio de sesión' });
      setIsSigningIn(false);
    }
  };

  const isLoading = loading || isSigningIn;

  // Si está cargando o ya está logueado como admin, muestra un loader para evitar un parpadeo de la UI
  if (loading || (user && user.email === adminEmail)) {
      return (
        <div className="flex items-center justify-center min-h-[calc(100vh-16rem)]">
          <Loader2 className="h-8 w-8 animate-spin"/>
        </div>
      );
  }

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-16rem)]">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
            <ShieldCheck className="mx-auto h-12 w-12 text-primary"/>
            <CardTitle className="text-2xl font-bold">Panel de Administrador</CardTitle>
            <CardDescription>Inicia sesión con tu cuenta de administrador para continuar.</CardDescription>
        </CardHeader>
        <CardContent>
            <Button onClick={handleAdminLogin} className="w-full" disabled={isLoading}>
                {isLoading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                    <GoogleIcon className="mr-2 h-5 w-5" />
                )}
                Iniciar Sesión con Google
            </Button>
        </CardContent>
      </Card>
    </div>
  );
}
