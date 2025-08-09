'use client';

import * as React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { getUsersByIds } from '@/lib/users';
import type { UserDbProfile } from '@/lib/types';
import { Loader2 } from 'lucide-react';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import Link from 'next/link';
import FollowButton from './follow-button';

interface FollowListDialogProps {
  title: string;
  userIds: string[];
  children: React.ReactNode;
}

export default function FollowListDialog({ title, userIds, children }: FollowListDialogProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [profiles, setProfiles] = React.useState<UserDbProfile[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);

  React.useEffect(() => {
    if (isOpen && userIds.length > 0 && profiles.length === 0) {
      setIsLoading(true);
      getUsersByIds(userIds)
        .then(setProfiles)
        .finally(() => setIsLoading(false));
    }
  }, [isOpen, userIds, profiles.length]);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div className="max-h-[60vh] overflow-y-auto space-y-4 pr-2">
          {isLoading ? (
            <div className="flex justify-center items-center h-24">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : profiles.length > 0 ? (
            profiles.map(profile => (
              <div key={profile.uid} className="flex items-center justify-between gap-4">
                <Link href={`/profile/${profile.uid}`} className="flex items-center gap-3 hover:bg-accent/50 p-1 rounded-md flex-grow" onClick={() => setIsOpen(false)}>
                  <Avatar>
                    <AvatarImage src={profile.photoURL || ''} alt={profile.username || 'avatar'}/>
                    <AvatarFallback>{profile.username ? profile.username.charAt(0).toUpperCase() : 'U'}</AvatarFallback>
                  </Avatar>
                  <div className="grid gap-0.5">
                    <p className="font-semibold">{profile.displayName}</p>
                    <p className="text-sm text-muted-foreground">@{profile.username}</p>
                  </div>
                </Link>
                <div className="flex-shrink-0">
                    <FollowButton profile={profile} />
                </div>
              </div>
            ))
          ) : (
            <p className="text-muted-foreground text-center py-8">No hay usuarios para mostrar.</p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
