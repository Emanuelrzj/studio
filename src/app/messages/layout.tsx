'use client';

import * as React from 'react';
import ConversationList from '@/components/messages/conversation-list';
import { useAuth } from '@/hooks/use-auth';
import { redirect, usePathname } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useMediaQuery } from '@/hooks/use-media-query';
import { cn } from '@/lib/utils';


export default function MessagesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const isMobile = useMediaQuery("(max-width: 768px)");
  
  if (loading) {
      return (
        <div className="flex h-[calc(100vh-8rem)] items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      )
  }

  if (!user) {
      redirect('/login?redirect=/messages');
  }

  const isConversationOpen = pathname.includes('/messages/') && pathname.length > '/messages/'.length;

  return (
    <div className="flex h-[calc(100vh-8rem)] border bg-card text-card-foreground rounded-lg overflow-hidden">
      <aside className={cn(
        "flex-col w-full md:w-1/3 lg:w-1/4 border-r h-full",
        isMobile && isConversationOpen ? "hidden" : "flex"
      )}>
        <ConversationList />
      </aside>
      <main className={cn(
        "flex-1 h-full",
        isMobile && !isConversationOpen ? "hidden" : "flex"
      )}>
        {children}
      </main>
    </div>
  );
}
