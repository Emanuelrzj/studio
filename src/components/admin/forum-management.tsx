
'use client';

import * as React from 'react';
import type { ForumThread, Forum } from '@/lib/types';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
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
import { Trash2, Link as LinkIcon, FileText, ThumbsUp, Repeat, MessageSquare, Shield } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { deleteForumThreadAction, addForum, deleteForum } from '@/app/admin/dashboard/actions';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';

const forumFormSchema = z.object({
  name: z.string().min(2, { message: 'El nombre debe tener al menos 2 caracteres.' }),
  category: z.string().min(2, { message: 'La categoría debe tener al menos 2 caracteres.' }),
});

function ForumListManagement({ forums }: { forums: Forum[] }) {
  const [isLoading, setIsLoading] = React.useState(false);
  const { toast } = useToast();

  const form = useForm({
    resolver: zodResolver(forumFormSchema),
    defaultValues: { name: '', category: 'General' },
  });

  async function onSubmit(data: z.infer<typeof forumFormSchema>) {
    setIsLoading(true);
    const result = await addForum(data);
    setIsLoading(false);

    if (result.success) {
      toast({ title: 'Foro añadido con éxito.' });
      form.reset();
    } else {
      const errorMessage = (result.error as any)?.formErrors?.join(', ') || (result.error as any)?.fieldErrors?.name?.join(', ') || 'Ha ocurrido un error.';
      toast({ variant: 'destructive', title: 'Error al añadir el foro', description: errorMessage });
    }
  }

  async function handleDelete(id: string) {
    const result = await deleteForum(id);
    if (result.success) {
      toast({ title: 'Foro eliminado con éxito.' });
    } else {
      toast({ variant: 'destructive', title: 'Error al eliminar el foro' });
    }
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
        <div className="space-y-4">
            <h3 className="font-semibold text-lg">Añadir Nuevo Foro</h3>
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Nombre del Foro</FormLabel>
                                <FormControl>
                                    <Input placeholder="Ej: River Plate" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="category"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Categoría</FormLabel>
                                <FormControl>
                                    <Input placeholder="Ej: Fútbol" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <Button type="submit" disabled={isLoading}>
                        {isLoading ? 'Añadiendo...' : 'Añadir Foro'}
                    </Button>
                </form>
            </Form>
        </div>
        <div className="space-y-4">
          <h3 className="font-semibold text-lg">Foros Existentes</h3>
          <div className="border rounded-lg p-2 space-y-2 max-h-96 overflow-y-auto">
            {forums.length > 0 ? (
                forums.map((forum) => (
                    <div key={forum.id || forum.slug} className="flex items-center justify-between p-2 rounded-md bg-secondary/50">
                        <div>
                            <p className="font-medium text-secondary-foreground">{forum.name}</p>
                            <p className="text-xs text-muted-foreground">{forum.category}</p>
                        </div>
                        {forum.slug !== 'general' && ( // Prevent deleting the general forum
                             <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive">
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                    <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        Esta acción eliminará el foro. Las publicaciones existentes en este foro ya no serán visibles bajo este, pero no se eliminarán de la base de datos.
                                    </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => handleDelete(forum.id!)}>
                                        Eliminar
                                    </AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        )}
                    </div>
                ))
            ) : (
                <p className="text-muted-foreground text-sm text-center py-4">No hay foros. Añade uno para empezar.</p>
            )}
          </div>
        </div>
    </div>
  );
}


function ForumThreadManagement({ threads }: { threads: ForumThread[] }) {
  const { toast } = useToast();

  const handleDelete = async (threadId: string, forumSlug: string) => {
    const formData = new FormData();
    formData.append('threadId', threadId);
    formData.append('forumSlug', forumSlug);
    
    const result = await deleteForumThreadAction(formData);

    if (result.success) {
      toast({
        title: 'Publicación eliminada',
        description: 'La publicación y sus respuestas han sido eliminadas.',
      });
    } else {
      toast({
        variant: 'destructive',
        title: 'Error al eliminar',
        description: (result.error as any)?.formErrors?.join(', ') || 'No se pudo eliminar la publicación.',
      });
    }
  };

  return (
    <div className="border rounded-lg">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className='w-[35%]'>Título</TableHead>
            <TableHead>Autor</TableHead>
            <TableHead className="hidden md:table-cell">Foro</TableHead>
            <TableHead className="hidden lg:table-cell text-center">Stats</TableHead>
            <TableHead className="hidden lg:table-cell">Contenido</TableHead>
            <TableHead>Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {threads.map((thread) => (
            <TableRow key={thread.id}>
              <TableCell className="font-medium max-w-xs">
                <div className='flex items-center gap-2'>
                    <span className='truncate'>{thread.title}</span>
                    <Button variant="ghost" size="icon" className="h-7 w-7 flex-shrink-0" asChild>
                      <Link href={`/foro/${thread.forumSlug}/${thread.id}`} target="_blank" rel="noopener noreferrer" title="Ver publicación">
                          <LinkIcon className="h-4 w-4" />
                      </Link>
                    </Button>
                </div>
              </TableCell>
              <TableCell>{thread.author.username}</TableCell>
              <TableCell className="hidden md:table-cell">
                <Badge variant="secondary">{thread.forumSlug}</Badge>
              </TableCell>
              <TableCell className="hidden lg:table-cell">
                <div className="flex items-center justify-center gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1" title="Respuestas"><MessageSquare className="h-3 w-3" /> {thread.postCount || 0}</span>
                    <span className="flex items-center gap-1" title="Me gusta"><ThumbsUp className="h-3 w-3" /> {thread.likes?.length || 0}</span>
                    <span className="flex items-center gap-1" title="Compartidos"><Repeat className="h-3 w-3" /> {thread.repostedBy?.length || 0}</span>
                </div>
              </TableCell>
              <TableCell className="hidden lg:table-cell text-center">
                  <Dialog>
                      <DialogTrigger asChild>
                          <Button variant="outline" size="sm"><FileText className="mr-2 h-4 w-4"/>Ver</Button>
                      </DialogTrigger>
                      <DialogContent>
                          <DialogHeader>
                              <DialogTitle>{thread.title}</DialogTitle>
                              <DialogDescription>
                                  Por {thread.author.username} en el foro {thread.forumSlug}
                              </DialogDescription>
                          </DialogHeader>
                          <p className="py-4 whitespace-pre-wrap max-h-[50vh] overflow-y-auto">{thread.content}</p>
                          {thread.imageUrl && (
                              <div className="mt-4">
                                  <p className="font-semibold text-sm mb-2">Imagen Adjunta:</p>
                                  <img src={thread.imageUrl} alt="Imagen de la publicación" className="rounded-lg max-w-full h-auto" />
                              </div>
                          )}
                      </DialogContent>
                  </Dialog>
              </TableCell>
              <TableCell>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive" size="icon">
                      <Trash2 className="h-4 w-4" />
                      <span className="sr-only">Eliminar</span>
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Esta acción no se puede deshacer. Esto eliminará permanentemente la publicación y todas sus respuestas.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction onClick={() => handleDelete(thread.id, thread.forumSlug)}>
                        Continuar
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}


interface ForumManagementProps {
  threads: ForumThread[];
  forums: Forum[];
}

export default function ForumManagement({ threads, forums }: ForumManagementProps) {
  return (
    <Tabs defaultValue="threads" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="threads">Publicaciones</TabsTrigger>
            <TabsTrigger value="forums">Gestionar Foros</TabsTrigger>
        </TabsList>
        <TabsContent value="threads" className="mt-6">
            <ForumThreadManagement threads={threads} />
        </TabsContent>
        <TabsContent value="forums" className="mt-6">
            <ForumListManagement forums={forums} />
        </TabsContent>
    </Tabs>
  );
}
