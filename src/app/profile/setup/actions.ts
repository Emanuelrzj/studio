
'use server';

import { z } from 'zod';
import { db, firebaseEnabled } from '@/lib/firebase';
import { doc, getDoc, writeBatch, query, collection, where, getDocs, updateDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { UserDbProfile } from '@/lib/types';
import { usernameSchema } from '@/lib/types';
import { toggleForumSubscription as toggleForumSubscriptionDb } from '@/lib/users';

const setupProfileSchema = z.object({
  uid: z.string(),
  username: usernameSchema,
  photoURL: z.string().url().optional().or(z.literal('')),
  coverPhotoURL: z.string().url().optional().or(z.literal('')),
  bio: z.string().max(160, 'La biografía no puede superar los 160 caracteres.').optional().nullable(),
});

export async function setupProfileAction(formData: FormData): Promise<{ success: boolean; profile?: UserDbProfile; error?: any }> {
  const rawData = Object.fromEntries(formData.entries());
  
  const parsedData = {
    ...rawData,
    photoURL: rawData.photoURL as string | undefined,
    coverPhotoURL: rawData.coverPhotoURL as string | undefined,
    bio: rawData.bio as string | undefined | null,
  };
  
  const result = setupProfileSchema.safeParse(parsedData);

  if (!result.success) {
    return { success: false, error: result.error.flatten() };
  }

  if (!firebaseEnabled || !db) {
    return { success: false, error: { formErrors: ["La base de datos no está configurada."] } };
  }
  
  const { uid, username, photoURL, coverPhotoURL, bio } = result.data;
  const userRef = doc(db, 'users', uid);
  const batch = writeBatch(db);

  try {
    const userDoc = await getDoc(userRef);
    if (!userDoc.exists()) {
      return { success: false, error: { formErrors: ["El perfil de usuario no existe."] } };
    }
    const oldProfile = userDoc.data() as UserDbProfile;
    const submittedUsernameChanged = oldProfile.username !== username;

    if (oldProfile.usernameLastChanged) {
        if (submittedUsernameChanged) {
            return { success: false, error: { fieldErrors: { username: ["Ya has cambiado tu nombre de usuario una vez. No puedes volver a cambiarlo."] } } };
        }
    } else {
        if (submittedUsernameChanged) {
            const q = query(collection(db, "users"), where("username", "==", username));
            const usernameSnapshot = await getDocs(q);
            
            if (!usernameSnapshot.empty) {
                if (usernameSnapshot.docs[0].id !== uid) {
                    return { success: false, error: { fieldErrors: { username: ["Este nombre de usuario ya está en uso."] } } };
                }
            }
        }
    }

    const updatedProfile: Partial<UserDbProfile> = {
        username,
        photoURL: photoURL || oldProfile.photoURL,
        coverPhotoURL: coverPhotoURL || oldProfile.coverPhotoURL,
        bio: bio,
        usernameLastChanged: submittedUsernameChanged && !oldProfile.usernameLastChanged 
            ? new Date().toISOString() 
            : oldProfile.usernameLastChanged,
        displayName: username,
    };

    batch.update(userRef, updatedProfile);
    await batch.commit();
    
    // Fetch the full profile to return
    const finalProfileSnap = await getDoc(userRef);
    const finalProfile = finalProfileSnap.data() as UserDbProfile;

    revalidatePath(`/profile/${uid}`);
    
    return { success: true, profile: finalProfile };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Ocurrió un error desconocido.";
    return { success: false, error: { formErrors: [message] } };
  }
}

const toggleForumSubscriptionSchema = z.object({
    userId: z.string(),
    forumSlug: z.string(),
});
  
export async function toggleForumSubscriptionAction(formData: FormData): Promise<{ success: boolean; profile?: UserDbProfile; error?: any }> {
    const data = Object.fromEntries(formData.entries());
    const result = toggleForumSubscriptionSchema.safeParse(data);

    if (!result.success) {
        return { success: false, error: 'Invalid input' };
    }
    
    const { userId, forumSlug } = result.data;
    const dbResult = await toggleForumSubscriptionDb(userId, forumSlug);

    if (dbResult.success) {
        revalidatePath('/foro');
        revalidatePath('/profile/setup');
        return { success: true, profile: dbResult.profile };
    }

    return { success: false, error: { formErrors: [dbResult.error] } };
}

const updateNotificationPreferencesSchema = z.object({
    uid: z.string(),
    likes: z.preprocess((val) => val === 'on' || val === true, z.boolean()),
    reposts: z.preprocess((val) => val === 'on' || val === true, z.boolean()),
    follows: z.preprocess((val) => val === 'on' || val === true, z.boolean()),
    mentions: z.preprocess((val) => val === 'on' || val === true, z.boolean()),
});

export async function updateNotificationPreferencesAction(formData: FormData): Promise<{ success: boolean; error?: string }> {
    const data = Object.fromEntries(formData);
    const result = updateNotificationPreferencesSchema.safeParse(data);
    
    if (!result.success) {
        return { success: false, error: "Datos inválidos." };
    }
    
    if (!firebaseEnabled || !db) {
        return { success: false, error: "La base de datos no está configurada." };
    }

    const { uid, ...preferences } = result.data;
    
    try {
        const userRef = doc(db, 'users', uid);
        await updateDoc(userRef, {
            notificationPreferences: preferences
        });
        revalidatePath(`/profile/setup`);
        return { success: true };
    } catch (e) {
        const message = e instanceof Error ? e.message : "Ocurrió un error desconocido.";
        return { success: false, error: message };
    }
}
