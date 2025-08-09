'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { addCategory, deleteCategory } from '@/app/admin/dashboard/actions';
import type { CategoryData } from '@/lib/categories';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Trash2 } from 'lucide-react';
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
import { Form, FormControl, FormField, FormItem, FormMessage } from '@/components/ui/form';


const categoryFormSchema = z.object({
  name: z.string().min(2, { message: 'El nombre debe tener al menos 2 caracteres.' }),
});

interface CategoryManagementProps {
  categories: CategoryData[];
}

export default function CategoryManagement({ categories }: CategoryManagementProps) {
  const [isLoading, setIsLoading] = React.useState(false);
  const { toast } = useToast();

  const form = useForm({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: { name: '' },
  });

  async function onSubmit(data: z.infer<typeof categoryFormSchema>) {
    setIsLoading(true);
    const result = await addCategory(data);
    setIsLoading(false);

    if (result.success) {
      toast({ title: 'Categoría añadida con éxito.' });
      form.reset();
    } else {
      const errorMessage = (result.error as any)?.formErrors?.join(', ') || (result.error as any)?.fieldErrors?.name?.join(', ') || 'Ha ocurrido un error.';
      toast({ variant: 'destructive', title: 'Error al añadir la categoría', description: errorMessage });
    }
  }

  async function handleDelete(id: string) {
    const result = await deleteCategory(id);
    if (result.success) {
      toast({ title: 'Categoría eliminada con éxito.' });
    } else {
      toast({ variant: 'destructive', title: 'Error al eliminar la categoría' });
    }
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
        <div className="space-y-4">
            <h3 className="font-semibold text-lg">Añadir Nueva Categoría</h3>
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="flex items-start gap-2">
                    <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                            <FormItem className="flex-grow">
                            <FormControl>
                                <Input placeholder="Ej: Tenis" {...field} />
                            </FormControl>
                            <FormMessage />
                            </FormItem>
                        )}
                    />
                    <Button type="submit" disabled={isLoading}>
                        {isLoading ? 'Añadiendo...' : 'Añadir'}
                    </Button>
                </form>
            </Form>
        </div>

        <div className="space-y-4">
          <h3 className="font-semibold text-lg">Categorías Existentes</h3>
          <div className="border rounded-lg p-2 space-y-2 max-h-60 overflow-y-auto scrollbar-hide">
            {categories.length > 0 ? (
                categories.map((category) => (
                    <div key={category.id} className="flex items-center justify-between p-2 rounded-md bg-secondary/50">
                        <span className="font-medium text-secondary-foreground">{category.name}</span>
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
                                Esta acción eliminará la categoría. Los eventos con esta categoría no serán afectados, pero deberías actualizarles la categoría manualmente.
                            </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDelete(category.id)}>
                                Eliminar
                            </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                        </AlertDialog>
                    </div>
                ))
            ) : (
                <p className="text-muted-foreground text-sm text-center py-4">No hay categorías. Añade una para empezar.</p>
            )}
          </div>
        </div>
      </div>
  );
}
