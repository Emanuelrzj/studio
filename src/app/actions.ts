'use server';

import { db, firebaseEnabled } from '@/lib/firebase';
import { collection, addDoc, Timestamp, runTransaction, doc, arrayUnion, increment } from 'firebase/firestore';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';

const suggestionSchema = z.object({
  content: z.string().min(10, "La sugerencia debe tener al menos 10 caracteres."),
  userId: z.string().optional(),
  username: z.string().optional(),
});

export async function submitSuggestionAction(formData: FormData) {
  if (!firebaseEnabled || !db) {
    return { success: false, error: "La base de datos no está configurada." };
  }
  
  const data = Object.fromEntries(formData.entries());
  const result = suggestionSchema.safeParse(data);

  if (!result.success) {
    return { success: false, error: result.error.flatten().fieldErrors.content?.[0] };
  }

  try {
    await addDoc(collection(db, "suggestions"), {
      ...result.data,
      createdAt: Timestamp.now(),
    });

    revalidatePath('/admin/dashboard');
    return { success: true };

  } catch (e) {
    const message = e instanceof Error ? e.message : "Ocurrió un error desconocido.";
    return { success: false, error: message };
  }
}
