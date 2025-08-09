
'use server';
import { db, firebaseEnabled } from '@/lib/firebase';
import { collection, query, where, getDocs, doc, setDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import { usernameSchema, type UserDbProfile } from '@/lib/types';
import { z } from 'zod';

const registerValidationSchema = z.object({
  username: usernameSchema,
  email: z.string().email(),
});

/**
 * Checks if the desired username and email are available in Firestore.
 * This should be called *before* attempting to create a user in Firebase Auth.
 */
export async function validateRegistration(username: string, email: string): Promise<{ success: boolean; error?: string }> {
  const parseResult = registerValidationSchema.safeParse({ username, email });
  if (!parseResult.success) {
    const flattenedErrors = parseResult.error.flatten();
    const firstError = flattenedErrors.fieldErrors.username?.[0] || flattenedErrors.fieldErrors.email?.[0] || "Datos de registro inválidos.";
    return { success: false, error: firstError };
  }
  
  if (!firebaseEnabled || !db) {
    return { success: false, error: "La base de datos no está configurada." };
  }

  try {
    // Check for username uniqueness
    const usersByUsernameRef = query(collection(db, "users"), where("username", "==", username));
    const usernameSnapshot = await getDocs(usersByUsernameRef);
    if (!usernameSnapshot.empty) {
      return { success: false, error: "Este nombre de usuario ya está en uso." };
    }

    // Check for email uniqueness (important for social logins that might not have created a DB profile yet)
    const usersByEmailRef = query(collection(db, "users"), where("email", "==", email));
    const emailSnapshot = await getDocs(usersByEmailRef);
    if (!emailSnapshot.empty) {
        return { success: false, error: "Este correo electrónico ya está registrado." };
    }
    
    return { success: true };

  } catch (error) {
    const message = error instanceof Error ? error.message : "Ocurrió un error desconocido al validar el perfil.";
    return { success: false, error: message };
  }
}

/**
 * Creates the user profile document in Firestore after Firebase Auth user has been successfully created.
 */
export async function createFinalUserProfile(uid: string, username: string, email: string | null, photoURL: string | null): Promise<{success: boolean; error?: string}> {
    if (!firebaseEnabled || !db) {
        return { success: false, error: "La base de datos no está configurada." };
    }

    try {
        const userRef = doc(db, 'users', uid);
        const profileData: UserDbProfile = {
            uid,
            email,
            displayName: username,
            username: username,
            photoURL: photoURL || null,
            role: 'user',
            favoriteForumSlugs: ['general'],
            followers: [],
            following: [],
            usernameLastChanged: null,
            notificationPreferences: {
                likes: true,
                reposts: true,
                follows: true,
                mentions: true,
            },
        };
        await setDoc(userRef, profileData);
        revalidatePath('/foro');
        revalidatePath('/profile/setup');
        return { success: true };
    } catch(error) {
        const message = error instanceof Error ? error.message : "Ocurrió un error al crear el perfil en la base de datos.";
        return { success: false, error: message };
    }
}
