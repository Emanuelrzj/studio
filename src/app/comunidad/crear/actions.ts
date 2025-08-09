
'use server';

import { db, firebaseEnabled } from '@/lib/firebase';
import { collection, addDoc, Timestamp } from 'firebase/firestore';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';

const createEventSchema = z.object({
  title: z.string().min(3, "El título debe tener al menos 3 caracteres."),
  description: z.string().min(5, "La descripción debe tener al menos 5 caracteres."),
  url: z.string().url("Por favor, introduce una URL válida."),
  twitchChannel: z.string().optional(),
  isPrivate: z.preprocess((val) => val === 'on', z.boolean()),
  password: z.string().optional(),
  authorUid: z.string(),
  authorUsername: z.string(),
}).refine(data => {
    if (data.isPrivate) {
        return data.password && data.password.length >= 4;
    }
    return true;
}, {
    message: "La contraseña es requerida para eventos privados (mínimo 4 caracteres).",
    path: ["password"],
});

export async function createCommunityEventAction(prevState: any, formData: FormData): Promise<{ success: boolean; eventId?: string, error?: string }> {
  if (!firebaseEnabled || !db) {
    return { success: false, error: "La base de datos no está configurada." };
  }
  
  const data = Object.fromEntries(formData.entries());

  const result = createEventSchema.safeParse(data);

  if (!result.success) {
    const fieldErrors = result.error.flatten().fieldErrors;
    if (fieldErrors.authorUid || fieldErrors.authorUsername) {
        return { success: false, error: "Debes iniciar sesión para crear un evento." };
    }
    const firstError = Object.values(fieldErrors)[0]?.[0];
    return { success: false, error: firstError || "Datos inválidos." };
  }

  const { authorUid, authorUsername, ...eventData } = result.data;

  const payload: any = {
    ...eventData,
    author: {
      uid: authorUid,
      username: authorUsername,
    },
    createdAt: Timestamp.now(),
    // Add initial playback state
    playbackStatus: 'paused',
    currentTime: 0,
    lastUpdateTimestamp: new Date().toISOString(),
  };

  if (!payload.isPrivate) {
    // If the event is public, we must delete the password field before sending it to Firestore
    // to avoid an error with an undefined or empty value.
    delete payload.password;
  }

  try {
    const docRef = await addDoc(collection(db, "communityEvents"), payload);

    revalidatePath('/comunidad');
    return { success: true, eventId: docRef.id };

  } catch (e) {
    const message = e instanceof Error ? e.message : "Ocurrió un error desconocido.";
    return { success: false, error: message };
  }
}
