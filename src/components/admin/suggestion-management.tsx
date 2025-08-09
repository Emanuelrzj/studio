'use client';

import * as React from 'react';
import type { Suggestion } from '@/lib/types';
import { Button } from '@/components/ui/button';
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
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Trash2, User, Clock } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { deleteSuggestionAction } from '@/app/admin/dashboard/actions';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';

interface SuggestionManagementProps {
  suggestions: Suggestion[];
}

const ClientFormattedDate = ({ dateString, type }: { dateString: string; type: 'relative' | 'locale' }) => {
  const [formatted, setFormatted] = React.useState('');

  React.useEffect(() => {
    if (!dateString) return;
    try {
      const date = new Date(dateString);
      if (type === 'relative') {
        setFormatted(formatDistanceToNow(date, { locale: es, addSuffix: true }));
      } else {
        setFormatted(date.toLocaleString('es-AR'));
      }
    } catch (e) {
      setFormatted('Fecha inválida');
    }
  }, [dateString, type]);

  return <>{formatted}</>;
};

export default function SuggestionManagement({ suggestions }: SuggestionManagementProps) {
  const { toast } = useToast();

  const handleDelete = async (id: string) => {
    const formData = new FormData();
    formData.append('suggestionId', id);
    const result = await deleteSuggestionAction(formData);
    if (result.success) {
      toast({
        title: 'Sugerencia eliminada',
      });
    } else {
      toast({
        variant: 'destructive',
        title: 'Error al eliminar',
        description: (result.error as any)?.formErrors?.join(', ') || 'No se pudo eliminar la sugerencia.',
      });
    }
  };

  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-lg">Sugerencias Recibidas</h3>
      {suggestions.length > 0 ? (
        <Accordion type="single" collapsible className="w-full">
          {suggestions.map((suggestion) => (
            <AccordionItem value={suggestion.id} key={suggestion.id}>
              <AccordionTrigger>
                <div className="flex items-center justify-between w-full pr-4">
                    <span className="truncate max-w-xs sm:max-w-md md:max-w-lg">
                        {suggestion.content.substring(0, 80)}...
                    </span>
                    <span className="text-xs text-muted-foreground flex-shrink-0">
                        <ClientFormattedDate dateString={suggestion.createdAt} type="relative" />
                    </span>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="p-4 bg-secondary/50 rounded-md">
                    <p className="whitespace-pre-wrap">{suggestion.content}</p>
                    <div className="flex items-center justify-between mt-4 pt-4 border-t">
                        <div className="text-sm text-muted-foreground flex items-center gap-4">
                            <span className="flex items-center gap-1.5">
                                <User className="h-4 w-4" /> {suggestion.username || 'Anónimo'}
                            </span>
                             <span className="flex items-center gap-1.5">
                                <Clock className="h-4 w-4" /> 
                                <span><ClientFormattedDate dateString={suggestion.createdAt} type="locale" /></span>
                            </span>
                        </div>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="destructive" size="sm">
                                <Trash2 className="mr-2 h-4 w-4" /> Eliminar
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>¿Eliminar esta sugerencia?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Esta acción es permanente y no se puede deshacer.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDelete(suggestion.id)}>
                                Sí, eliminar
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                    </div>
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      ) : (
        <p className="text-center text-muted-foreground py-8">No hay sugerencias por el momento.</p>
      )}
    </div>
  );
}
