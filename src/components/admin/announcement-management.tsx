'use client';

import * as React from 'react';
import type { Announcement } from '@/lib/types';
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
import AnnouncementForm from './announcement-form';
import { PlusCircle, Trash2, Edit, CheckCircle, XCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { deleteAnnouncement } from '@/app/admin/dashboard/actions';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface AnnouncementManagementProps {
  announcements: Announcement[];
}

export default function AnnouncementManagement({ announcements }: AnnouncementManagementProps) {
  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [selectedAnnouncement, setSelectedAnnouncement] = React.useState<Announcement | undefined>(undefined);
  const { toast } = useToast();

  const handleEdit = (announcement: Announcement) => {
    setSelectedAnnouncement(announcement);
    setIsFormOpen(true);
  };

  const handleAdd = () => {
    setSelectedAnnouncement(undefined);
    setIsFormOpen(true);
  };

  const handleDelete = async (id: string) => {
    const result = await deleteAnnouncement(id);
    if (result.success) {
      toast({
        title: 'Anuncio global eliminado',
      });
    } else {
      toast({
        variant: 'destructive',
        title: 'Error al eliminar el anuncio',
      });
    }
  };

  return (
    <>
      <div className="flex justify-end mb-4">
        <Button onClick={handleAdd}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Añadir Anuncio Global
        </Button>
      </div>
      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Título</TableHead>
              <TableHead className="hidden md:table-cell">Mensaje</TableHead>
              <TableHead className="hidden lg:table-cell">Tipo</TableHead>
              <TableHead className="hidden md:table-cell text-center">Estado</TableHead>
              <TableHead>Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {announcements.map((announcement) => (
              <TableRow key={announcement.id}>
                <TableCell className="font-medium">{announcement.title}</TableCell>
                <TableCell className="hidden md:table-cell max-w-xs truncate">{announcement.message}</TableCell>
                <TableCell className="hidden lg:table-cell">
                    <Badge variant={
                        announcement.type === 'destructive' ? 'destructive' :
                        announcement.type === 'success' ? 'default' : 'secondary'
                    } className={cn(announcement.type === 'warning' && 'bg-yellow-500 text-black')}>
                        {announcement.type}
                    </Badge>
                </TableCell>
                <TableCell className="hidden md:table-cell text-center">
                    {announcement.isActive ? (
                        <Badge variant="secondary" className="text-green-600"><CheckCircle className="mr-1 h-3 w-3" /> Activo</Badge>
                    ) : (
                        <Badge variant="outline"><XCircle className="mr-1 h-3 w-3" /> Inactivo</Badge>
                    )}
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" size="icon" onClick={() => handleEdit(announcement)}>
                      <Edit className="h-4 w-4" />
                      <span className="sr-only">Editar</span>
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
                            Esta acción no se puede deshacer. Esto eliminará permanentemente el anuncio.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDelete(announcement.id)}>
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

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{selectedAnnouncement ? 'Editar Anuncio' : 'Nuevo Anuncio Global'}</DialogTitle>
          </DialogHeader>
          <AnnouncementForm
            announcement={selectedAnnouncement} 
            onFormSubmit={() => setIsFormOpen(false)} 
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
