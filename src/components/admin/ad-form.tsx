'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { Ad } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { addAd, updateAd, generateAdImageAction } from '@/app/admin/dashboard/actions';
import * as React from 'react';
import { Loader2, Wand2, ImageIcon } from 'lucide-react';
import Image from 'next/image';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';

const adFormSchema = z.object({
  title: z.string().min(3, { message: 'El título debe tener al menos 3 caracteres.' }),
  description: z.string().min(5, { message: 'La descripción debe tener al menos 5 caracteres.' }),
  imageUrl: z.string().min(1, { message: 'La URL de la imagen es requerida.' }),
  linkUrl: z.string().url({ message: 'Por favor, introduce una URL válida para el enlace.' }),
  objectFit: z.enum(['cover', 'contain', 'fill', 'none', 'scale-down']).default('cover'),
});

type AdFormValues = z.infer<typeof adFormSchema>;

interface AdFormProps {
  ad?: Ad;
  onFormSubmit: () => void;
}

export default function AdForm({ ad, onFormSubmit }: AdFormProps) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = React.useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const form = useForm<AdFormValues>({
    resolver: zodResolver(adFormSchema),
    defaultValues: {
      title: ad?.title || '',
      description: ad?.description || '',
      imageUrl: ad?.imageUrl || 'https://placehold.co/600x400',
      linkUrl: ad?.linkUrl || '',
      objectFit: ad?.objectFit || 'cover',
    },
  });

  const imageUrl = form.watch('imageUrl');
  const objectFit = form.watch('objectFit');

  async function onSubmit(data: AdFormValues) {
    setIsLoading(true);
    const action = ad ? updateAd(ad.id, data) : addAd(data);
    const result = await action;
    setIsLoading(false);

    if (result.success) {
      toast({
        title: `Anuncio ${ad ? 'actualizado' : 'añadido'} con éxito.`,
      });
      onFormSubmit();
    } else {
      const errorMessage = (result.error as any)?.formErrors?.join(', ') || 'Ha ocurrido un error en el servidor.';
      toast({
        variant: 'destructive',
        title: 'Error al guardar el anuncio',
        description: errorMessage,
      });
    }
  }
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) { // 2MB limit
      toast({
        variant: 'destructive',
        title: 'Imagen demasiado grande',
        description: 'Por favor, elige una imagen de menos de 2MB.',
      });
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      form.setValue('imageUrl', reader.result as string, { shouldValidate: true });
    };
    reader.readAsDataURL(file);
  };

  async function handleGenerateImage() {
    const title = form.getValues('title');
    if (!title) {
        toast({
            variant: 'destructive',
            title: 'Falta el título',
            description: 'Por favor, escribe un título para el anuncio antes de generar una imagen.',
        });
        return;
    }

    setIsGeneratingImage(true);
    const result = await generateAdImageAction(title);
    setIsGeneratingImage(false);

    if (result.success && result.imageUrl) {
        form.setValue('imageUrl', result.imageUrl, { shouldValidate: true });
        toast({
            title: 'Imagen generada con éxito',
            description: 'La imagen del anuncio ha sido actualizada.',
        });
    } else {
        toast({
            variant: 'destructive',
            title: 'Error al generar la imagen',
            description: (result.error as string) || 'Ocurrió un error desconocido.',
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
              <FormLabel>Título del Anuncio</FormLabel>
              <FormControl>
                <Input placeholder="Ej: Tu Marca Aquí" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Descripción</FormLabel>
              <FormControl>
                <Input placeholder="Patrocina este espacio y llega a miles de usuarios." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="linkUrl"
          render={({ field }) => (
            <FormItem>
              <FormLabel>URL de Destino</FormLabel>
              <FormControl>
                <Input placeholder="https://tu-marca.com" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="space-y-2">
            <FormLabel>Imagen del Anuncio</FormLabel>
            {imageUrl && (
            <div className="relative w-full aspect-video rounded-md overflow-hidden border bg-muted/20">
                <Image
                    src={imageUrl}
                    alt="Vista previa del anuncio"
                    fill
                    className={cn(`object-${objectFit}`)}
                    unoptimized={imageUrl.startsWith('data:image')}
                />
            </div>
            )}
            <FormField
            control={form.control}
            name="imageUrl"
            render={({ field }) => (
                <FormItem>
                <FormControl>
                    <Input placeholder="https://... o sube una imagen" {...field} />
                </FormControl>
                <FormMessage />
                </FormItem>
            )}
            />
             <div className="flex gap-2">
                <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden"/>
                <Button
                    type="button"
                    variant="outline"
                    className='w-full'
                    onClick={() => fileInputRef.current?.click()}
                >
                    <ImageIcon className="mr-2 h-4 w-4" />
                    Subir desde PC
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    onClick={handleGenerateImage}
                    disabled={isGeneratingImage || !form.watch('title')}
                    className='w-full'
                    title="Generar imagen con IA"
                >
                    {isGeneratingImage ? <Loader2 className="animate-spin mr-2" /> : <Wand2 className="mr-2" />}
                    Generar con IA
                </Button>
             </div>
        </div>
        <FormField
          control={form.control}
          name="objectFit"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Ajuste de Imagen</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona cómo se ajusta la imagen" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="cover">Cubrir (Cover)</SelectItem>
                  <SelectItem value="contain">Contener (Contain)</SelectItem>
                  <SelectItem value="fill">Rellenar (Fill)</SelectItem>
                  <SelectItem value="none">Ninguno (None)</SelectItem>
                  <SelectItem value="scale-down">Reducir (Scale-down)</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="flex justify-end gap-2">
           <Button type="button" variant="ghost" onClick={onFormSubmit}>Cancelar</Button>
           <Button type="submit" disabled={isLoading}>
            {isLoading ? 'Guardando...' : 'Guardar Cambios'}
          </Button>
        </div>
      </form>
    </Form>
  );
}
