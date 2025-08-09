'use client';

import * as React from 'react';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { MoreHorizontal, Trash2, Pin } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { deletePostAction, deleteThreadAction, togglePinAction } from '@/app/foro/actions';
import type { ForumPost, ForumThread } from '@/lib/types';
import { useTransition } from 'react';

type Postable = ForumPost | (ForumThread & { author: ForumThread['author'] });

interface PostActionsProps {
  post: Postable;
  isThreadPost: boolean;
  threadId: string;
  forumSlug: string;
  onUpdate?: (updatedPost: Postable) => void;
}

export default function PostActions({ post, isThreadPost, threadId, forumSlug, onUpdate }: PostActionsProps) {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [isPending, startTransition] = useTransition();

  if (!user || !profile) {
    return null;
  }

  const isAuthor = user.uid === post.author.uid;
  const isPrivileged = profile.role === 'admin' || profile.role === 'mod';
  const canDelete = isAuthor || isPrivileged;
  const canPin = isPrivileged && isThreadPost;

  const handleDeleteFormSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsDeleting(true);
    
    const formData = new FormData(event.currentTarget);
    formData.append('actorId', user.uid);

    const action = isThreadPost ? deleteThreadAction : deletePostAction;
    const result = await action(formData);
    
    setIsDeleting(false);
    setIsDialogOpen(false); // Close dialog on completion

    if (result.success) {
      toast({ title: isThreadPost ? 'Publicación eliminada' : 'Respuesta eliminada' });
      // Revalidation will handle UI update
    } else {
      toast({
        variant: 'destructive',
        title: 'Error al eliminar',
        description: (result.error as any)?.formErrors?.[0] || 'Ocurrió un error inesperado.',
      });
    }
  };

  const handleTogglePin = () => {
    if (!canPin) return;
    const formData = new FormData();
    formData.append('threadId', post.id);
    formData.append('actorId', user.uid);
    formData.append('currentPath', window.location.pathname);

    startTransition(async () => {
      const result = await togglePinAction(formData);
      if (result.success && result.updatedThread) {
        toast({ title: result.updatedThread.isPinned ? 'Publicación anclada' : 'Publicación desanclada' });
        if (onUpdate) {
            onUpdate(result.updatedThread as ForumThread);
        }
      } else {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: result.error || 'No se pudo completar la acción.',
        });
      }
    });
  };

  if (!canDelete && !canPin) {
    return null;
  }

  return (
    <div className="absolute top-2 right-2 z-10">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground">
                <MoreHorizontal className="h-4 w-4" />
            </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
            {canPin && (
              <DropdownMenuItem 
                  onSelect={(e) => { e.preventDefault(); handleTogglePin(); }}
                  className="cursor-pointer"
                  disabled={isPending}
              >
                  <Pin className="mr-2 h-4 w-4" />
                  <span>{(post as ForumThread).isPinned ? 'Desanclar' : 'Anclar'}</span>
              </DropdownMenuItem>
            )}
            
            {canDelete && canPin && <DropdownMenuSeparator />}

            {canDelete && (
                <AlertDialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <AlertDialogTrigger asChild>
                    <DropdownMenuItem 
                        onSelect={(e) => e.preventDefault()} 
                        className="text-destructive focus:text-destructive focus:bg-destructive/10 cursor-pointer"
                    >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Eliminar
                    </DropdownMenuItem>
                </AlertDialogTrigger>
                <AlertDialogContent>
                    <form onSubmit={handleDeleteFormSubmit}>
                    <input type="hidden" name="forumSlug" value={forumSlug} />
                    <input type="hidden" name="threadId" value={threadId} />
                    {isThreadPost
                      ? <input type="hidden" name="threadAuthorId" value={post.author.uid} />
                      : <input type="hidden" name="postId" value={(post as ForumPost).id} />
                    }
                    
                    <AlertDialogHeader>
                        <AlertDialogTitle>¿Estás realmente seguro?</AlertDialogTitle>
                        <AlertDialogDescription>
                        Esta acción no se puede deshacer. {isThreadPost ? 'Esto eliminará permanentemente la publicación y todas sus respuestas.' : 'Esto eliminará permanentemente la respuesta.'}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter className="mt-4">
                        <AlertDialogCancel type="button">Cancelar</AlertDialogCancel>
                        <AlertDialogAction type="submit" disabled={isDeleting}>
                        {isDeleting ? 'Eliminando...' : 'Sí, eliminar'}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                    </form>
                </AlertDialogContent>
                </AlertDialog>
            )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
