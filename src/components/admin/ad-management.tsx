'use client';

import * as React from 'react';
import type { Ad } from '@/lib/types';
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
import AdForm from './ad-form';
import { PlusCircle, Trash2, Edit, Link } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { deleteAd } from '@/app/admin/dashboard/actions';
import { Badge } from '@/components/ui/badge';
import NextLink from 'next/link';
import Image from 'next/image';

interface AdManagementProps {
  ads: Ad[];
}

export default function AdManagement({ ads }: AdManagementProps) {
  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [selectedAd, setSelectedAd] = React.useState<Ad | undefined>(undefined);
  const { toast } = useToast();

  const handleEdit = (ad: Ad) => {
    setSelectedAd(ad);
    setIsFormOpen(true);
  };

  const handleAdd = () => {
    setSelectedAd(undefined);
    setIsFormOpen(true);
  };

  const handleDelete = async (id: string) => {
    const result = await deleteAd(id);
    if (result.success) {
      toast({
        title: 'Anuncio eliminado con éxito',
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
          Añadir Anuncio
        </Button>
      </div>
      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[80px]">Imagen</TableHead>
              <TableHead>Título</TableHead>
              <TableHead className="hidden md:table-cell">Enlace</TableHead>
              <TableHead>Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ads.map((ad) => (
              <TableRow key={ad.id}>
                <TableCell>
                  <Image 
                    src={ad.imageUrl} 
                    alt={ad.title} 
                    width={64} 
                    height={36} 
                    className="rounded-md object-cover"
                    unoptimized={ad.imageUrl.startsWith('data:image')}
                  />
                </TableCell>
                <TableCell className="font-medium">{ad.title}</TableCell>
                <TableCell className="hidden md:table-cell">
                  <Button variant="ghost" size="sm" asChild>
                    <NextLink href={ad.linkUrl} target="_blank" rel="noopener noreferrer">
                      <Link className="mr-2 h-4 w-4"/>
                      Visitar
                    </NextLink>
                  </Button>
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" size="icon" onClick={() => handleEdit(ad)}>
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
                          <AlertDialogAction onClick={() => handleDelete(ad.id)}>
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
        <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto scrollbar-hide">
          <DialogHeader>
            <DialogTitle>{selectedAd ? 'Editar Anuncio' : 'Añadir Nuevo Anuncio'}</DialogTitle>
          </DialogHeader>
          <AdForm
            ad={selectedAd} 
            onFormSubmit={() => setIsFormOpen(false)} 
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
