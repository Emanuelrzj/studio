'use client';

import * as React from 'react';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Edit, MessageCircle, Loader2 } from 'lucide-react';
import { findOrCreateConversationAction } from '@/app/messages/actions';
import type { UserDbProfile } from '@/lib/types';
import Link from 'next/link';
import FollowButton from './follow-button';
import { Skeleton } from '../ui/skeleton';

interface ProfileActionsProps {
  profile: UserDbProfile;
}

export default function ProfileActions({ profile }: ProfileActionsProps) {
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [isMessaging, startMessagingTransition] = React.useTransition();

  if (authLoading) {
    return null;
  }
  
  const handleMessage = () => {
    if (!user) {
        if(typeof window !== 'undefined') {
            router.push('/login?redirect=' + window.location.pathname);
        } else {
            router.push('/login');
        }
        return;
    }

    startMessagingTransition(async () => {
        const formData = new FormData();
        formData.append('currentUserId', user.uid);
        formData.append('targetUserId', profile.uid);

        const result = await findOrCreateConversationAction(formData);
        if (result.success && result.conversationId) {
            router.push(`/messages/${result.conversationId}`);
        } else {
            toast({
                variant: 'destructive',
                title: 'Error',
                description: result.error || 'No se pudo iniciar la conversación.',
            });
        }
    });
  };

  // Viewing your own profile
  if (user && user.uid === profile.uid) {
    return (
        <Button variant="outline" asChild>
          <Link href="/profile/setup">
            <Edit className="mr-2 h-4 w-4" />
            Editar Perfil
          </Link>
        </Button>
      );
  }

  // Viewing another user's profile (or logged out)
  return (
    <div className="flex items-center gap-2">
        <Button onClick={handleMessage} variant="outline" size="sm" disabled={isMessaging}>
            {isMessaging ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <MessageCircle className="mr-2 h-4 w-4" />}
            Mensaje
        </Button>
        <FollowButton profile={profile} />
    </div>
  );
}
