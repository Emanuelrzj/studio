import { getForumBySlug } from '@/lib/teams';
import { getThreadsByForum, type ForumThread } from '@/lib/forum';
import { notFound } from 'next/navigation';
import { Separator } from '@/components/ui/separator';
import { MessageSquare, Shield } from 'lucide-react';
import PostCard from '@/components/foro/post-card';
import { getAds } from '@/lib/ads';
import BannerAd from '@/components/banner-ad';
import * as React from 'react';

export default async function TeamForumPage({ params }: { params: { 'team-slug': string } }) {
  const forumSlug = params['team-slug'];
  
  const [forum, threads, ads] = await Promise.all([
    getForumBySlug(forumSlug),
    getThreadsByForum(forumSlug),
    getAds(),
  ]);
  
  if (!forum) {
    notFound();
  }
  
  const adToShow = ads.length > 0 ? ads[0] : null;

  return (
    <div className="container mx-auto py-10 space-y-8 max-w-4xl">
      <header className="text-center space-y-4">
        <Shield className="h-16 w-16 mx-auto text-primary" />
        <h1 className="text-4xl md:text-6xl font-headline font-bold tracking-tighter">
          Foro de {forum.name}
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Un espacio para conversar sobre {forum.name}.
        </p>
      </header>
      
      <Separator />

      <div className="border rounded-lg overflow-hidden">
        {threads.length > 0 ? (
            <div>
                {threads.map((thread, index) => (
                    <React.Fragment key={thread.id}>
                      <PostCard post={thread} />
                      {index === 2 && adToShow && (
                        <div className="p-4 border-t">
                           <BannerAd ad={adToShow} />
                        </div>
                      )}
                    </React.Fragment>
                ))}
            </div>
        ) : (
            <div className="text-center py-16 text-muted-foreground">
                <MessageSquare className="h-12 w-12 mx-auto mb-4" />
                <p className="text-lg font-medium">No hay publicaciones todavía.</p>
                <p>¡Sé el primero en crear una en la página principal del foro!</p>
            </div>
        )}
      </div>
    </div>
  );
}
