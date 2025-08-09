'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { Announcement } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { addAnnouncement, updateAnnouncement } from '@/app/admin/dashboard/actions';
import * as React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';

const announcementFormSchema = z.object({
  title: z.string().min(3, { message: 'El título debe tener al menos 3 caracteres.' }),
  message: z.string().min(5, { message: 'El mensaje debe tener al menos 5 caracteres.' }),
  type: z.enum(['info', 'warning', 'success', 'destructive']).default('info'),
  isActive: z.boolean().default(true),
});

type AnnouncementFormValues = z.infer<typeof announcementFormSchema>;

interface AnnouncementFormProps {
  announcement?: Announcement;
  onFormSubmit: () => void;
}

export default function AnnouncementForm({ announcement, onFormSubmit }: AnnouncementFormProps) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = React.useState(false);

  const form = useForm<AnnouncementFormValues>({
    resolver: zodResolver(announcementFormSchema),
    defaultValues: {
      title: announcement?.title || '',
      message: announcement?.message || '',
      type: announcement?.type || 'info',
      isActive: announcement?.isActive ?? true,
    },
  });

  async function onSubmit(data: AnnouncementFormValues) {
    setIsLoading(true);
    const action = announcement ? updateAnnouncement(announcement.id, data) : addAnnouncement(data);
    const result = await action;
    setIsLoading(false);

    if (result.success) {
      toast({
        title: `Anuncio ${announcement ? 'actualizado' : 'creado'} con éxito.`,
      });
      onFormSubmit();
    } else {
      const errorMessage = (result.error as any)?.formErrors?.join(', ') || 'Ha ocurrido un error.';
      toast({
        variant: 'destructive',
        title: 'Error al guardar el anuncio',
        description: errorMessage,
      });
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Título</FormLabel>
              <FormControl>
                <Input placeholder="Ej: Mantenimiento programado" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="message"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Mensaje</FormLabel>
              <FormControl>
                <Textarea placeholder="El sitio estará en mantenimiento el día..." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="type"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Tipo de Anuncio</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona un tipo" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="info">Información (Azul)</SelectItem>
                  <SelectItem value="success">Éxito (Verde)</SelectItem>
                  <SelectItem value="warning">Advertencia (Amarillo)</SelectItem>
                  <SelectItem value="destructive">Error/Crítico (Rojo)</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
            control={form.control}
            name="isActive"
            render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                <div className="space-y-0.5">
                    <FormLabel>Anuncio Activo</FormLabel>
                    <FormDescription>
                    Solo los anuncios activos se mostrarán a los usuarios.
                    </FormDescription>
                </div>
                <FormControl>
                    <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    />
                </FormControl>
                </FormItem>
            )}
        />
        <div className="flex justify-end gap-2">
           <Button type="button" variant="ghost" onClick={onFormSubmit}>Cancelar</Button>
           <Button type="submit" disabled={isLoading}>
            {isLoading ? 'Guardando...' : 'Guardar Anuncio'}
          </Button>
        </div>
      </form>
    </Form>
  );
}
