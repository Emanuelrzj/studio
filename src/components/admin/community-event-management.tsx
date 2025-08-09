'use client';

import type { CommunityEvent } from '@/lib/types';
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
import { Trash2, Link as LinkIcon, Lock, Globe } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { deleteCommunityEventAction } from '@/app/admin/dashboard/actions';
import { Badge } from '@/components/ui/badge';
import NextLink from 'next/link';
import * as React from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface CommunityEventManagementProps {
  events: CommunityEvent[];
}

const ClientFormattedDate = ({ dateString }: { dateString: string }) => {
  const [formattedDate, setFormattedDate] = React.useState('');

  React.useEffect(() => {
    if (dateString) {
      setFormattedDate(format(new Date(dateString), "d MMM yyyy, HH:mm", { locale: es }));
    }
  }, [dateString]);

  return <>{formattedDate}</>;
};

export default function CommunityEventManagement({ events }: CommunityEventManagementProps) {
  const { toast } = useToast();

  const handleDelete = async (id: string) => {
    const formData = new FormData();
    formData.append('eventId', id);
    const result = await deleteCommunityEventAction(formData);
    if (result.success) {
      toast({
        title: 'Evento de comunidad eliminado',
      });
    } else {
      toast({
        variant: 'destructive',
        title: 'Error al eliminar el evento',
      });
    }
  };

  return (
    <div className="border rounded-lg">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Título</TableHead>
            <TableHead className="hidden md:table-cell">Creador</TableHead>
            <TableHead className="hidden lg:table-cell">Fecha Creación</TableHead>
            <TableHead className="hidden md:table-cell text-center">Estado</TableHead>
            <TableHead>Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {events.map((event) => (
            <TableRow key={event.id}>
              <TableCell className="font-medium">{event.title}</TableCell>
              <TableCell className="hidden md:table-cell">{event.author.username}</TableCell>
              <TableCell className="hidden lg:table-cell">
                <ClientFormattedDate dateString={event.createdAt} />
              </TableCell>
              <TableCell className="hidden md:table-cell text-center">
                  {event.isPrivate ? (
                      <Badge variant="outline"><Lock className="mr-1 h-3 w-3" /> Privado</Badge>
                  ) : (
                      <Badge variant="secondary"><Globe className="mr-1 h-3 w-3" /> Público</Badge>
                  )}
              </TableCell>
              <TableCell>
                <div className="flex flex-wrap gap-2">
                  <Button variant="ghost" size="icon" asChild>
                    <NextLink href={`/comunidad/${event.id}`} target="_blank">
                      <LinkIcon className="h-4 w-4" />
                      <span className="sr-only">Ver Evento</span>
                    </NextLink>
                  </Button>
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
                          Esta acción no se puede deshacer. Esto eliminará permanentemente el evento de la comunidad.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={() => handleDelete(event.id)}>
                          Continuar
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
