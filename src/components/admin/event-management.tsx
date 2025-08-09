'use client';

import * as React from 'react';
import type { SportEvent } from '@/lib/types';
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
  DialogHeader,
  DialogTitle,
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
import EventForm from './event-form';
import { PlusCircle, Trash2, Edit, Globe, Lock } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { deleteEvent } from '@/app/admin/dashboard/actions';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { Badge } from '@/components/ui/badge';

interface EventManagementProps {
  events: SportEvent[];
  categories: string[];
}

const FormattedEventDate = ({ dateTime }: { dateTime: string }) => {
  const [formatted, setFormatted] = React.useState('');

  React.useEffect(() => {
    try {
      const date = parseISO(dateTime);
      setFormatted(format(date, "d MMM yyyy, HH:mm 'hs (ARG)'", { locale: es }));
    } catch (error) {
      console.error("Invalid date format:", dateTime);
      setFormatted("Fecha inválida");
    }
  }, [dateTime]);

  return <span>{formatted}</span>;
}


export default function EventManagement({ events, categories }: EventManagementProps) {
  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [selectedEvent, setSelectedEvent] = React.useState<SportEvent | undefined>(undefined);
  const { toast } = useToast();

  const handleEdit = (event: SportEvent) => {
    setSelectedEvent(event);
    setIsFormOpen(true);
  };

  const handleAdd = () => {
    setSelectedEvent(undefined);
    setIsFormOpen(true);
  };

  const handleDelete = async (id: string) => {
    const result = await deleteEvent(id);
    if (result.success) {
      toast({
        title: 'Evento eliminado con éxito',
        description: 'El evento ha sido eliminado de la base de datos.',
      });
    } else {
      toast({
        variant: 'destructive',
        title: 'Error al eliminar el evento',
      });
    }
  };

  return (
    <>
      <div className="flex justify-end mb-4">
        <Button onClick={handleAdd}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Añadir Evento
        </Button>
      </div>
      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Título</TableHead>
              <TableHead className="hidden md:table-cell">Categoría</TableHead>
              <TableHead className="hidden lg:table-cell">Fecha y Hora</TableHead>
              <TableHead className="hidden md:table-cell text-center">Estado</TableHead>
              <TableHead>Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {events.map((event) => (
              <TableRow key={event.id}>
                <TableCell className="font-medium">{event.title}</TableCell>
                <TableCell className="hidden md:table-cell">
                  <Badge variant="secondary">{event.category}</Badge>
                </TableCell>
                <TableCell className="hidden lg:table-cell">
                  <FormattedEventDate dateTime={event.dateTime} />
                </TableCell>
                <TableCell className="hidden md:table-cell text-center">
                    {event.isPrivate ? (
                        <Badge variant="destructive"><Lock className="mr-1 h-3 w-3" /> Privado</Badge>
                    ) : (
                        <Badge variant="outline"><Globe className="mr-1 h-3 w-3" /> Público</Badge>
                    )}
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" size="icon" onClick={() => handleEdit(event)}>
                      <Edit className="h-4 w-4" />
                      <span className="sr-only">Editar</span>
                    </Button>
                    {event.source === 'manual' && (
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
                              Esta acción no se puede deshacer. Esto eliminará permanentemente el evento de la base de datos.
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
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto scrollbar-hide">
          <DialogHeader>
            <DialogTitle>{selectedEvent ? 'Editar Evento' : 'Añadir Nuevo Evento'}</DialogTitle>
          </DialogHeader>
          <EventForm 
            event={selectedEvent} 
            onFormSubmit={() => setIsFormOpen(false)} 
            categories={categories}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
