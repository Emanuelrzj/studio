'use client';
import { useAuth } from '@/hooks/use-auth';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const adminEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL;

  React.useEffect(() => {
    if (loading) {
      return; // Wait until auth state is loaded
    }

    if (!adminEmail) {
        console.error("ADMIN_EMAIL no está configurado en el entorno.");
        // Considera redirigir a una página de error o a la home
        router.replace('/');
        return;
    }

    if (!user) {
      router.replace('/admin'); // Redirect to admin login page
      return;
    }
    
    if (user.email !== adminEmail) {
      toast({
        variant: 'destructive',
        title: 'Acceso Denegado',
        description: 'No tienes permisos para acceder a esta página.',
      });
      router.replace('/'); // Redirect to home page if not admin
    }
  }, [user, loading, router, adminEmail, toast]);
  
  // Muestra un loader mientras se verifica el estado de autenticación y los permisos
  if (loading || !user || !adminEmail || user.email !== adminEmail) {
    return (
      <div className="flex h-[calc(100vh-8rem)] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return <>{children}</>;
}
