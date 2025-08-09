
"use client";

import Link from "next/link";
import * as React from 'react';
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import {
  Users,
  Home,
  Tv,
  Settings,
  MoreVertical,
  ArrowLeft,
  RefreshCw,
  EyeOff,
  Tv2,
  Calendar,
  Shield,
  User,
  LogOut,
  LogIn,
  UserCog,
  MessageCircle,
  Bell,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Skeleton } from "./ui/skeleton";
import NotificationsMenu from "./notifications/notifications-menu";
import { ModeToggle } from "./mode-toggle";

const Logo = () => (
  <Link href="/" className="flex items-center gap-2" aria-label="Volver al inicio">
    <svg
      width="28"
      height="28"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="text-primary"
    >
      <path
        d="M12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2ZM10 16.5V7.5L16 12L10 16.5Z"
        fill="currentColor"
      />
    </svg>
    <span className="text-2xl font-bold font-headline text-foreground hidden sm:inline-block">
      SegundoTiempo
    </span>
  </Link>
);

const AuthNav = () => {
    const { user, profile, loading } = useAuth();
    const { toast } = useToast();

    const handleSignOut = async () => {
        if (!auth) return;
        try {
            await signOut(auth);
            toast({ title: "Sesión cerrada", description: "Has cerrado sesión correctamente." });
        } catch (error) {
            toast({ variant: "destructive", title: "Error", description: "No se pudo cerrar la sesión."})
        }
    };

    if (loading) {
        return <Skeleton className="h-10 w-24" />;
    }

    if (user && profile) {
        return (
          <div className="flex items-center gap-2">
            <ModeToggle />
            <Button variant="ghost" size="icon" asChild>
                <Link href="/messages" aria-label="Messages">
                    <MessageCircle className="h-5 w-5" />
                </Link>
            </Button>
            <NotificationsMenu />
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                        <Avatar className="h-10 w-10">
                            <AvatarImage src={profile.photoURL || ''} alt={profile.username || 'Avatar'} />
                            <AvatarFallback>{profile.username?.charAt(0).toUpperCase() || <User />}</AvatarFallback>
                        </Avatar>
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" forceMount>
                    <DropdownMenuLabel className="font-normal">
                        <div className="flex flex-col space-y-1">
                            <p className="text-sm font-medium leading-none">{profile.username}</p>
                            <p className="text-xs leading-none text-muted-foreground">@{profile.username}</p>
                        </div>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {profile.role === 'admin' && (
                        <DropdownMenuItem asChild>
                            <Link href="/admin/dashboard">
                                <Shield className="mr-2 h-4 w-4" />
                                <span>Panel Admin</span>
                            </Link>
                        </DropdownMenuItem>
                    )}
                    <DropdownMenuItem asChild>
                        <Link href={`/profile/${user.uid}`}>
                            <User className="mr-2 h-4 w-4" />
                            <span>Mi Perfil</span>
                        </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                        <Link href="/profile/setup">
                             <UserCog className="mr-2 h-4 w-4" />
                            <span>Configurar Perfil</span>
                        </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleSignOut}>
                        <LogOut className="mr-2 h-4 w-4" />
                        <span>Cerrar sesión</span>
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
          </div>
        );
    }
    
    return (
        <div className="flex items-center gap-2">
            <ModeToggle />
            <Button asChild>
                <Link href="/login">
                    <LogIn className="mr-2 h-4 w-4" />
                    Iniciar Sesión
                </Link>
            </Button>
        </div>
    )
}

const MainNavMenuItems = () => (
    <>
      <DropdownMenuItem asChild><Link href="/"><Home className="mr-2 h-4 w-4" />Inicio</Link></DropdownMenuItem>
      <DropdownMenuItem asChild><Link href="/agenda"><Calendar className="mr-2 h-4 w-4" />Agenda</Link></DropdownMenuItem>
      <DropdownMenuItem asChild><Link href="/foro"><Shield className="mr-2 h-4 w-4" />Foro</Link></DropdownMenuItem>
      <DropdownMenuItem asChild><Link href="/messages"><MessageCircle className="mr-2 h-4 w-4" />Mensajes</Link></DropdownMenuItem>
      <DropdownMenuItem asChild><Link href="/notifications"><Bell className="mr-2 h-4 w-4" />Notificaciones</Link></DropdownMenuItem>
      <DropdownMenuItem asChild><Link href="/multicam"><Tv className="mr-2 h-4 w-4" />Multicam</Link></DropdownMenuItem>
      <DropdownMenuItem asChild><Link href="/comunidad"><Users className="mr-2 h-4 w-4" />Comunidad</Link></DropdownMenuItem>
    </>
);
  
const VideoPageMenuItems = () => {
    const handleToggleChat = () => window.dispatchEvent(new CustomEvent("toggleChat"));
    const handleRefresh = () => window.location.reload();
    const handleTogglePip = () => window.dispatchEvent(new CustomEvent("togglePip"));

    return (
      <>
        <DropdownMenuItem onSelect={handleToggleChat}>
          <EyeOff className="mr-2 h-4 w-4" />
          Ocultar Chat
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={handleRefresh}>
          <RefreshCw className="mr-2 h-4 w-4" />
          Refrescar Página
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={handleTogglePip}>
          <Tv2 className="mr-2 h-4 w-4" />
          Pantalla en Pantalla (PiP)
        </DropdownMenuItem>
      </>
    )
};

const ForumNavMenuItems = () => (
    <>
      <DropdownMenuItem asChild><Link href="/"><ArrowLeft className="mr-2 h-4 w-4" />Volver a Eventos</Link></DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem asChild><Link href="/foro"><Shield className="mr-2 h-4 w-4" />Feed Principal</Link></DropdownMenuItem>
    </>
);

const MainNav = () => (
  <>
    <Button variant="ghost" asChild>
      <Link href="/">
        <Home className="mr-2 h-4 w-4" />
        Inicio
      </Link>
    </Button>
    <Button variant="ghost" asChild>
      <Link href="/agenda">
        <Calendar className="mr-2 h-4 w-4" />
        Agenda
      </Link>
    </Button>
    <Button variant="ghost" asChild>
      <Link href="/foro">
        <Shield className="mr-2 h-4 w-4" />
        Foro
      </Link>
    </Button>
    <Button variant="ghost" asChild>
      <Link href="/multicam">
        <Tv className="mr-2 h-4 w-4" />
        Multicam
      </Link>
    </Button>
    <Button variant="ghost" asChild>
      <Link href="/comunidad">
        <Users className="mr-2 h-4 w-4" />
        Comunidad
      </Link>
    </Button>
  </>
);

const EventNav = () => {
  return (
    <>
      <Button variant="ghost" asChild>
        <Link href="/">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Volver al Inicio
        </Link>
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost">
            <Settings className="mr-2 h-4 w-4" />
            Configuración
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <VideoPageMenuItems />
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
};

const ForumNav = () => (
    <div className="flex items-center gap-2">
      <Button variant="outline" asChild>
        <Link href="/">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Eventos
        </Link>
      </Button>
      <Button variant="ghost" asChild>
          <Link href="/foro">
            <Shield className="mr-2 h-4 w-4" />
            Feed Principal
          </Link>
      </Button>
    </div>
);

export default function Header() {
  const pathname = usePathname();
  const isVideoPage = pathname.startsWith("/event/") || pathname.startsWith("/multicam") || pathname.startsWith("/comunidad/");
  const isForoPage = pathname.startsWith("/foro") || pathname.startsWith("/profile") || pathname.startsWith("/messages") || pathname.startsWith("/notifications") || pathname.startsWith('/columnas');

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 max-w-screen-2xl items-center justify-between">
        <Logo />
        <div className='flex items-center gap-2'>
            <nav className="hidden md:flex items-center space-x-2">
              {isForoPage ? <ForumNav /> : isVideoPage ? <EventNav /> : <MainNav />}
            </nav>
            <AuthNav />
            <div className="md:hidden">
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                            <MoreVertical />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        {isForoPage ? (
                            <ForumNavMenuItems />
                        ) : isVideoPage ? (
                        <>
                            <DropdownMenuItem asChild><Link href="/"><ArrowLeft className="mr-2 h-4 w-4" />Volver al Inicio</Link></DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <VideoPageMenuItems />
                        </>
                        ) : (
                        <MainNavMenuItems />
                        )}
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </div>
      </div>
    </header>
  );
}
