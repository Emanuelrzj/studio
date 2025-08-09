'use client';

import * as React from 'react';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { UserPlus, UserCheck, Loader2 } from 'lucide-react';
import { toggleFollowAction } from '@/app/profile/actions';
import type { UserDbProfile } from '@/lib/types';
import Link from 'next/link';

interface FollowButtonProps {
  profile: UserDbProfile;
}

export default function FollowButton({ profile }: FollowButtonProps) {
  const { user, profile: currentUserProfile, loading, setProfile } = useAuth();
  const { toast } = useToast();
  const pathname = usePathname();
  const [isPending, startTransition] = React.useTransition();

  if (loading || !user || !currentUserProfile || user.uid === profile.uid) {
    return null;
  }
  
  const isFollowing = currentUserProfile.following?.includes(profile.uid);

  const handleFollow = () => {
    startTransition(async () => {
      const formData = new FormData();
      formData.append('currentUserId', user.uid);
      formData.append('targetUserId', profile.uid);
      formData.append('actorUsername', currentUserProfile.username!);
      formData.append('currentPath', pathname);
      
      const result = await toggleFollowAction(formData);
      if (result.success && result.profile) {
        setProfile(result.profile as UserDbProfile);
      } else {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: result.error || 'No se pudo completar la acción.',
        });
      }
    });
  };

  return (
    <Button variant={isFollowing ? 'secondary' : 'default'} size="sm" onClick={handleFollow} disabled={isPending}>
      {isPending ? (
          <Loader2 className="h-4 w-4 animate-spin"/>
      ) : isFollowing ? (
        <>
          <UserCheck className="mr-2 h-4 w-4" />
          Siguiendo
        </>
      ) : (
        <>
          <UserPlus className="mr-2 h-4 w-4" />
          Seguir
        </>
      )}
    </Button>
  );
}
