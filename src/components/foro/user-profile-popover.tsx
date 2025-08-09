'use client';

import * as React from 'react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent } from '@/components/ui/card';
import { getUserProfile } from '@/lib/users';
import type { UserDbProfile } from '@/lib/types';
import { Loader2, User } from 'lucide-react';
import Image from 'next/image';
import { Badge } from '../ui/badge';
import { cn } from '@/lib/utils';
import ProfileActions from '../profile/profile-actions';
import Link from 'next/link';

interface UserProfilePopoverProps {
  children: React.ReactNode;
  user: {
    uid: string;
    username: string;
    image?: string;
  };
}

export function UserProfilePopover({ children, user }: UserProfilePopoverProps) {
  const [profile, setProfile] = React.useState<UserDbProfile | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);
  const [isOpen, setIsOpen] = React.useState(false);

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (open && !profile) {
      setIsLoading(true);
      getUserProfile(user.uid)
        .then((fetchedProfile) => {
          setProfile(fetchedProfile);
        })
        .finally(() => {
          setIsLoading(false);
        });
    }
  };

  return (
    <Popover open={isOpen} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild onClick={(e) => e.stopPropagation()}>
        {children}
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0 border-none shadow-xl z-50" side="right" align="start">
        {isLoading ? (
          <div className="h-48 flex items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : profile ? (
          <Card className="border-none overflow-hidden">
             <div className="relative h-20 bg-muted">
                {profile.coverPhotoURL ? (
                    <Image
                        src={profile.coverPhotoURL}
                        alt="Foto de portada"
                        fill
                        className="object-cover"
                        data-ai-hint="profile banner"
                        unoptimized={profile.coverPhotoURL?.startsWith('data:image')}
                    />
                ) : (
                    <div className="bg-gradient-to-tr from-muted to-secondary h-full w-full"></div>
                )}
                 <Link href={`/profile/${profile.uid}`} onClick={(e) => { e.stopPropagation(); setIsOpen(false); }}>
                    <Avatar className="absolute -bottom-10 left-4 h-20 w-20 border-4 border-popover bg-popover">
                        <AvatarImage src={profile.photoURL || ''} alt={profile.username || 'Avatar'} />
                        <AvatarFallback className="text-3xl">
                            {profile.username ? profile.username.charAt(0).toUpperCase() : <User />}
                        </AvatarFallback>
                    </Avatar>
                </Link>
             </div>
             <CardContent className="pt-14 px-4 pb-4 space-y-4">
                <div className='space-y-1'>
                    <h3 className="text-lg font-bold flex items-center gap-2">
                        {profile.displayName}
                        {profile.role && profile.role !== 'user' && (
                            <Badge variant="secondary" className={cn(
                                "capitalize text-xs",
                                profile.role === 'admin' && 'bg-destructive border-destructive text-destructive-foreground hover:bg-destructive/90',
                                profile.role === 'mod' && 'bg-blue-500 border-blue-500 text-white hover:bg-blue-500/90',
                                profile.role === 'vip' && 'bg-yellow-500 border-yellow-500 text-black hover:bg-yellow-500/90'
                            )}>
                                {profile.role}
                            </Badge>
                        )}
                    </h3>
                    <p className="text-sm text-muted-foreground">@{profile.username}</p>
                    {profile.bio && <p className="text-sm text-foreground/80 pt-1">{profile.bio}</p>}
                </div>
                <ProfileActions profile={profile} />
             </CardContent>
          </Card>
        ) : (
          <div className="p-4 text-center text-sm text-muted-foreground">No se pudo cargar el perfil.</div>
        )}
      </PopoverContent>
    </Popover>
  );
}
