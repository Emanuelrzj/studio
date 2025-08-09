
'use client';

import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { SportEvent } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { addEvent, updateEvent } from '@/app/admin/dashboard/actions';
import * as React from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { Calendar as CalendarIcon, Loader2, PlusCircle, Trash2, ImageIcon, Move } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import Image from 'next/image';
import { CameraSchema } from '@/lib/types';
import { Switch } from '@/components/ui/switch';
import { Separator } from '../ui/separator';

const eventFormSchema = z.object({
  title: z.string().min(3, { message: 'El título debe tener al menos 3 caracteres.' }),
  description: z.string().min(5, { message: 'La descripción debe tener al menos 5 caracteres.' }),
  thumbnailUrl: z.string().min(1, { message: 'La URL de la miniatura es requerida.' }),
  thumbnailZoom: z.number().min(100).max(300).default(100),
  thumbnailPositionX: z.number().min(0).max(100).default(50),
  thumbnailPositionY: z.number().min(0).max(100).default(50),
  category: z.string().min(1, { message: 'Debes seleccionar una categoría.' }),
  date: z.date({
    required_error: "La fecha es requerida.",
  }),
  time: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, { message: "Formato de hora inválido." }),
  endDate: z.date().optional().nullable(),
  endTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, { message: "Formato de hora inválido." }).optional().nullable(),
  isMulticam: z.boolean().default(false),
  isPrivate: z.boolean().default(false),
  cameras: z.array(CameraSchema).min(1, "Se requiere al menos una opción de video o cámara."),
}).refine(data => {
    if (data.endDate && !data.endTime || !data.endDate && data.endTime) {
      return false;
    }
    return true;
}, {
    message: "Debe proporcionar tanto la fecha como la hora de finalización juntas.",
    path: ["endDate"],
});

type EventFormValues = z.infer<typeof eventFormSchema>;

interface EventFormProps {
  event?: SportEvent;
  onFormSubmit: () => void;
  categories: string[];
}

export default function EventForm({ event, onFormSubmit, categories }: EventFormProps) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // State for image manipulation
  const [isDragging, setIsDragging] = React.useState(false);
  const [dragStart, setDragStart] = React.useState({ x: 0, y: 0, posX: 50, posY: 50 });
  const previewRef = React.useRef<HTMLDivElement>(null);

  const form = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      title: event?.title || '',
      description: event?.description || '',
      thumbnailUrl: event?.thumbnailUrl || 'https://placehold.co/600x400',
      thumbnailZoom: event?.thumbnailZoom || 100,
      thumbnailPositionX: event?.thumbnailPositionX || 50,
      thumbnailPositionY: event?.thumbnailPositionY || 50,
      category: event?.category || (categories.length > 0 ? categories[0] : ''),
      date: event?.dateTime ? parseISO(event.dateTime) : new Date(),
      time: event?.dateTime ? format(parseISO(event.dateTime), 'HH:mm') : '12:00',
      endDate: event?.endDateTime ? parseISO(event.endDateTime) : null,
      endTime: event?.endDateTime ? format(parseISO(event.endDateTime), 'HH:mm') : null,
      isMulticam: event?.isMulticam || false,
      isPrivate: event?.isPrivate || false,
      cameras: event?.cameras && event.cameras.length > 0 
        ? event.cameras 
        : (event?.videoUrl ? [{ name: 'Opción Principal', url: event.videoUrl }] : []),
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "cameras",
  });
  
  const thumbnailUrl = form.watch('thumbnailUrl');
  const thumbnailZoom = form.watch('thumbnailZoom');
  const thumbnailPositionX = form.watch('thumbnailPositionX');
  const thumbnailPositionY = form.watch('thumbnailPositionY');
  const isMulticam = form.watch('isMulticam');

  React.useEffect(() => {
    if (event?.videoUrl && (!event.cameras || event.cameras.length === 0)) {
        form.setValue('cameras', [{ name: 'Opción Principal', url: event.videoUrl }]);
    }
  }, [event, form]);

  async function onSubmit(data: EventFormValues) {
    setIsLoading(true);

    const { date, time, endDate, endTime, ...restOfData } = data;
    
    const [hours, minutes] = time.split(':').map(Number);
    const combinedDateTime = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      hours,
      minutes
    );

    let endDateTimeISO: string | null = null;
    if (endDate && endTime) {
        const [endHours, endMinutes] = endTime.split(':').map(Number);
        const combinedEndDateTime = new Date(
            endDate.getFullYear(),
            endDate.getMonth(),
            endDate.getDate(),
            endHours,
            endMinutes
        );
        endDateTimeISO = combinedEndDateTime.toISOString();
    }

    const dataForAction = {
      ...restOfData,
      dateTime: combinedDateTime.toISOString(),
      endDateTime: endDateTimeISO,
    };

    const action = event ? updateEvent(event.id, dataForAction) : addEvent(dataForAction);
    const result = await action;
    setIsLoading(false);

    if (result.success) {
      toast({
        title: `Evento ${event ? 'actualizado' : 'añadido'} con éxito.`,
        description: 'La información ha sido guardada en la base de datos.',
      });
      onFormSubmit();
    } else {
      const errorMessage = (result.error as any)?.formErrors?.join(', ') || 'Ha ocurrido un error en el servidor.';
      toast({
        variant: 'destructive',
        title: 'Error al guardar el evento',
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
      form.setValue('thumbnailUrl', reader.result as string, { shouldValidate: true });
    };
    reader.readAsDataURL(file);
  };

  // Mouse controls for image manipulation
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
    setDragStart({
        x: e.clientX,
        y: e.clientY,
        posX: form.getValues('thumbnailPositionX'),
        posY: form.getValues('thumbnailPositionY'),
    });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    e.preventDefault();

    const dx = e.clientX - dragStart.x;
    const dy = e.clientY - dragStart.y;
    
    const panFactor = 0.25; 

    let newX = dragStart.posX - (dx * panFactor);
    let newY = dragStart.posY - (dy * panFactor);

    newX = Math.max(0, Math.min(100, newX));
    newY = Math.max(0, Math.min(100, newY));

    form.setValue('thumbnailPositionX', newX, { shouldDirty: true });
    form.setValue('thumbnailPositionY', newY, { shouldDirty: true });
  };
  
  const handleMouseUpOrLeave = () => {
    setIsDragging(false);
    document.body.classList.remove('no-scroll');
  };
  
  const handleMouseEnter = () => {
    document.body.classList.add('no-scroll');
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const currentZoom = form.getValues('thumbnailZoom');
    const zoomAmount = 5;
    
    const newZoom = e.deltaY < 0 
        ? Math.min(300, currentZoom + zoomAmount) 
        : Math.max(100, currentZoom - zoomAmount);
        
    form.setValue('thumbnailZoom', newZoom, { shouldDirty: true });
  };

  React.useEffect(() => {
    // Cleanup function to ensure scroll is re-enabled if component unmounts
    return () => {
        document.body.classList.remove('no-scroll');
    }
  }, []);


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
                <Input placeholder="Real Madrid vs. Barcelona" {...field} />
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
                <Input placeholder="El Clásico - La Liga" {...field} />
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
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona una categoría" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="date"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel>Fecha de Inicio</FormLabel>
                <Popover>
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button
                        variant={"outline"}
                        className={cn(
                          "w-full pl-3 text-left font-normal",
                          !field.value && "text-muted-foreground"
                        )}
                      >
                        {field.value ? (
                          format(field.value, "PPP", { locale: es })
                        ) : (
                          <span>Selecciona una fecha</span>
                        )}
                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      locale={es}
                      mode="single"
                      selected={field.value}
                      onSelect={field.onChange}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="time"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel>Hora de Inicio (ART)</FormLabel>
                <FormControl>
                  <Input type="time" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
            <FormField
            control={form.control}
            name="endDate"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel>Fecha de Finalización (Opcional)</FormLabel>
                <Popover>
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button
                        variant={"outline"}
                        className={cn(
                          "w-full pl-3 text-left font-normal",
                          !field.value && "text-muted-foreground"
                        )}
                      >
                        {field.value ? (
                          format(field.value, "PPP", { locale: es })
                        ) : (
                          <span>Selecciona una fecha</span>
                        )}
                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      locale={es}
                      mode="single"
                      selected={field.value || undefined}
                      onSelect={(date) => field.onChange(date || null)}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
                <FormMessage />
              </FormItem>
            )}
          />
           <FormField
            control={form.control}
            name="endTime"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel>Hora de Finalización (Opcional)</FormLabel>
                <FormControl>
                  <Input type="time" {...field} value={field.value || ''} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <Separator />

        <div className="space-y-2">
          <FormLabel>Miniatura</FormLabel>
          <div 
              ref={previewRef}
              className={cn(
                  "relative w-full aspect-video rounded-md overflow-hidden border bg-muted/20",
                  "touch-none select-none", 
                  isDragging ? "cursor-grabbing" : "cursor-grab"
              )}
              onMouseEnter={handleMouseEnter}
              onMouseLeave={handleMouseUpOrLeave}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUpOrLeave}
              onWheel={handleWheel}
          >
              {thumbnailUrl ? (
                  <Image
                      src={thumbnailUrl}
                      alt="Vista previa de la miniatura"
                      fill
                      className="transition-transform duration-200 pointer-events-none"
                      unoptimized={true} 
                      style={{
                          objectFit: 'cover',
                          objectPosition: `${thumbnailPositionX}% ${thumbnailPositionY}%`,
                          transform: `scale(${thumbnailZoom / 100})`,
                      }}
                  />
              ) : null}
              <div className="absolute bottom-2 left-2 bg-background/70 p-1 px-2 rounded-md text-xs text-muted-foreground pointer-events-none flex items-center gap-1">
                  <Move className="h-3 w-3" /> Arrastra para mover, rueda para zoom
              </div>
          </div>
          <FormField
            control={form.control}
            name="thumbnailUrl"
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
          </div>
        </div>

        <div className="space-y-2">
            <FormField
              control={form.control}
              name="isMulticam"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                  <div className="space-y-0.5">
                    <FormLabel>Evento Multicámara</FormLabel>
                    <FormDescription>
                      Activa esta opción si el evento tendrá múltiples cámaras.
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
            <FormField
              control={form.control}
              name="isPrivate"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                  <div className="space-y-0.5">
                    <FormLabel>Evento Privado</FormLabel>
                    <FormDescription>
                      Los eventos privados no serán visibles en la página principal.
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
        </div>

        <div className="space-y-4">
          <FormLabel>{isMulticam ? 'Cámaras' : 'Opciones de Video'}</FormLabel>
          <FormDescription>
            {isMulticam
              ? 'Añade las diferentes cámaras para la transmisión multicámara.'
              : 'Añade una o más URLs para el video. La primera será la predeterminada.'}
          </FormDescription>
          {fields.map((field, index) => (
            <div key={field.id} className="flex items-end gap-2 p-3 border rounded-lg">
              <FormField
                control={form.control}
                name={`cameras.${index}.name`}
                render={({ field }) => (
                  <FormItem className="flex-grow">
                    <FormLabel className="text-xs">Nombre Opción {index + 1}</FormLabel>
                    <FormControl>
                      <Input placeholder={isMulticam ? 'Cámara Principal' : 'Opción Principal'} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name={`cameras.${index}.url`}
                render={({ field }) => (
                  <FormItem className="flex-grow">
                    <FormLabel className="text-xs">URL Opción {index + 1}</FormLabel>
                    <FormControl>
                      <Input placeholder="https://..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="button" variant="destructive" size="icon" onClick={() => remove(index)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => append({ name: `Opción ${fields.length + 1}`, url: '' })}
          >
            <PlusCircle className="mr-2 h-4 w-4" />
            {isMulticam ? 'Añadir Cámara' : 'Añadir Opción de Video'}
          </Button>
          <FormField
            control={form.control}
            name="cameras"
            render={() => (
              <FormItem>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        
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
