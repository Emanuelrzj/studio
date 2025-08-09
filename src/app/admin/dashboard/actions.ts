
'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { db, firebaseEnabled } from '@/lib/firebase';
import { collection, addDoc, doc, updateDoc, deleteDoc, query, where, getDocs, setDoc, writeBatch, Timestamp, runTransaction, increment } from 'firebase/firestore';
import { generateImage } from '@/ai/flows/generate-image-flow';
import { CameraSchema, RoleSchema } from '@/lib/types';
import { deleteThreadWithPosts } from '@/lib/forum';

const eventSchema = z.object({
  title: z.string().min(1, 'El título es requerido.'),
  description: z.string().min(1, 'La descripción es requerida.'),
  thumbnailUrl: z.string().min(1, 'La URL de la miniatura es requerida.'),
  dateTime: z.string().datetime({ message: "La fecha y hora son requeridas." }),
  endDateTime: z.string().datetime().optional().nullable(),
  category: z.string().min(1, "La categoría es requerida."),
  isMulticam: z.boolean().default(false),
  isPrivate: z.boolean().default(false),
  cameras: z.array(CameraSchema).min(1, 'Se requiere al menos una opción de video o cámara.'),
  thumbnailZoom: z.coerce.number().min(100).max(300).optional().nullable(),
  thumbnailPositionX: z.coerce.number().min(0).max(100).optional().nullable(),
  thumbnailPositionY: z.coerce.number().min(0).max(100).optional().nullable(),
});


export async function addEvent(data: unknown) {
  if (!firebaseEnabled || !db) {
    return { success: false, error: { formErrors: ["La base de datos no está configurada."] } };
  }
  const result = eventSchema.safeParse(data);
  if (!result.success) {
    return { success: false, error: result.error.flatten() };
  }

  try {
    const dataWithVideoUrl = {
      ...result.data,
      videoUrl: result.data.cameras[0]?.url || '' // For backwards compatibility if needed
    }
    await addDoc(collection(db, "events"), dataWithVideoUrl);
    revalidatePath('/admin/dashboard', 'layout');
    revalidatePath('/', 'layout');
    return { success: true };
  } catch (e) {
    console.error("Error adding document: ", e);
    const message = e instanceof Error ? e.message : "Ocurrió un error desconocido.";
    return { success: false, error: { formErrors: [message] } };
  }
}

export async function updateEvent(id: string, data: unknown) {
  if (!firebaseEnabled || !db) {
    return { success: false, error: { formErrors: ["La base de datos no está configurada."] } };
  }
  const result = eventSchema.safeParse(data);
  if (!result.success) {
    return { success: false, error: result.error.flatten() };
  }
  
  try {
    const eventRef = doc(db, "events", id);
    const dataWithVideoUrl = {
      ...result.data,
      videoUrl: result.data.cameras[0]?.url || '' // For backwards compatibility if needed
    }
    await setDoc(eventRef, dataWithVideoUrl, { merge: true });
    revalidatePath('/admin/dashboard', 'layout');
    revalidatePath('/', 'layout');
    revalidatePath(`/event/${id}`, 'layout');
    revalidatePath(`/multicam/${id}`, 'layout');
    return { success: true };
  } catch (e) {
    console.error("Error updating document: ", e);
    const message = e instanceof Error ? e.message : "Ocurrió un error desconocido.";
    return { success: false, error: { formErrors: [message] } };
  }
}

export async function deleteEvent(id: string) {
  if (!firebaseEnabled || !db) {
    return { success: false, error: { formErrors: ["La base de datos no está configurada."] } };
  }
  try {
    await deleteDoc(doc(db, "events", id));
    revalidatePath('/admin/dashboard', 'layout');
    revalidatePath('/', 'layout');
    return { success: true };
  } catch (e) {
    console.error("Error deleting document: ", e);
    const message = e instanceof Error ? e.message : "Ocurrió un error desconocido.";
    return { success: false, error: { formErrors: [message] } };
  }
}


// Category Actions
const categorySchema = z.object({
    name: z.string().min(2, 'El nombre de la categoría debe tener al menos 2 caracteres.'),
});

export async function addCategory(data: unknown) {
  if (!firebaseEnabled || !db) {
    return { success: false, error: { formErrors: ["La base de datos no está configurada."] } };
  }
  const result = categorySchema.safeParse(data);
  if (!result.success) {
    return { success: false, error: result.error.flatten() };
  }

  try {
    const categoriesRef = collection(db, "categories");
    const q = query(categoriesRef, where("name", "==", result.data.name));
    const querySnapshot = await getDocs(q);
    if (!querySnapshot.empty) {
      return { success: false, error: { fieldErrors: { name: ["La categoría ya existe."] } } };
    }
    
    await addDoc(collection(db, "categories"), result.data);
    revalidatePath('/admin/dashboard', 'layout');
    revalidatePath('/', 'layout');
    return { success: true };
  } catch (e) {
    console.error("Error adding category: ", e);
    const message = e instanceof Error ? e.message : "Ocurrió un error desconocido.";
    return { success: false, error: { formErrors: [message] } };
  }
}

export async function deleteCategory(id: string) {
  if (!firebaseEnabled || !db) {
    return { success: false, error: { formErrors: ["La base de datos no está configurada."] } };
  }
  try {
    await deleteDoc(doc(db, "categories", id));
    revalidatePath('/admin/dashboard', 'layout');
    revalidatePath('/', 'layout');
    return { success: true };
  } catch (e) {
    console.error("Error deleting category: ", e);
    const message = e instanceof Error ? e.message : "Ocurrió un error desconocido.";
    return { success: false, error: { formErrors: [message] } };
  }
}


// Ad Actions
const adSchema = z.object({
  title: z.string().min(1, 'El título es requerido.'),
  description: z.string().min(1, 'La descripción es requerida.'),
  imageUrl: z.string().min(1, 'La URL de la imagen es requerida.'),
  linkUrl: z.string().url('La URL del enlace debe ser válida.'),
  objectFit: z.enum(['cover', 'contain', 'fill', 'none', 'scale-down']).default('cover'),
});

export async function addAd(data: unknown) {
  if (!firebaseEnabled || !db) {
    return { success: false, error: { formErrors: ["La base de datos no está configurada."] } };
  }
  const result = adSchema.safeParse(data);
  if (!result.success) {
    return { success: false, error: result.error.flatten() };
  }

  try {
    await addDoc(collection(db, "ads"), result.data);
    revalidatePath('/admin/dashboard', 'layout');
    revalidatePath('/', 'layout');
    return { success: true };
  } catch (e) {
    console.error("Error adding ad: ", e);
    const message = e instanceof Error ? e.message : "Ocurrió un error desconocido.";
    return { success: false, error: { formErrors: [message] } };
  }
}

export async function updateAd(id: string, data: unknown) {
  if (!firebaseEnabled || !db) {
    return { success: false, error: { formErrors: ["La base de datos no está configurada."] } };
  }
  const result = adSchema.safeParse(data);
  if (!result.success) {
    return { success: false, error: result.error.flatten() };
  }
  
  try {
    const adRef = doc(db, "ads", id);
    await updateDoc(adRef, result.data);
    revalidatePath('/admin/dashboard', 'layout');
    revalidatePath('/', 'layout');
    return { success: true };
  } catch (e) {
    console.error("Error updating ad: ", e);
    const message = e instanceof Error ? e.message : "Ocurrió un error desconocido.";
    return { success: false, error: { formErrors: [message] } };
  }
}

export async function deleteAd(id: string) {
  if (!firebaseEnabled || !db) {
    return { success: false, error: { formErrors: ["La base de datos no está configurada."] } };
  }
  try {
    await deleteDoc(doc(db, "ads", id));
    revalidatePath('/admin/dashboard', 'layout');
    revalidatePath('/', 'layout');
    return { success: true };
  } catch (e) {
    console.error("Error deleting ad: ", e);
    const message = e instanceof Error ? e.message : "Ocurrió un error desconocido.";
    return { success: false, error: { formErrors: [message] } };
  }
}

export async function generateAdImageAction(prompt: string) {
  if (!prompt) {
    return { success: false, error: "El título no puede estar vacío." };
  }
  try {
    const result = await generateImage({ prompt: `Generate a compelling and professional advertisement image for a product or brand, photorealistic style. Ad details: ${prompt}` });
    return { success: true, imageUrl: result.imageUrl };
  } catch (e) {
    console.error("Error generating ad image: ", e);
    const message = e instanceof Error ? e.message : "No se pudo generar la imagen.";
    return { success: false, error: message };
  }
}

// Forum Admin Actions
const deleteThreadAdminSchema = z.object({
  threadId: z.string(),
  forumSlug: z.string(),
});

export async function deleteForumThreadAction(formData: FormData) {
  if (!firebaseEnabled || !db) {
    return { success: false, error: { formErrors: ["La base de datos no está configurada."] } };
  }
  const data = Object.fromEntries(formData.entries());
  const result = deleteThreadAdminSchema.safeParse(data);

  if (!result.success) {
    return { success: false, error: result.error.flatten() };
  }

  const { threadId, forumSlug } = result.data;
  
  try {
    const success = await deleteThreadWithPosts(threadId, forumSlug);
    if (success) {
      revalidatePath('/admin/dashboard', 'layout');
      revalidatePath('/foro', 'layout'); // Revalidate forum pages
      return { success: true };
    }
    throw new Error("Failed to delete thread and posts.");

  } catch (e) {
    console.error("Error deleting thread and posts from admin: ", e);
    const message = e instanceof Error ? e.message : "Ocurrió un error desconocido.";
    return { success: false, error: { formErrors: [message] } };
  }
}

const handleReportSchema = z.object({
    reportId: z.string(),
    threadId: z.string(),
    forumSlug: z.string(),
    actionType: z.enum(['dismiss', 'resolve']),
});

export async function handleReportAction(formData: FormData) {
    if (!firebaseEnabled || !db) {
        return { success: false, error: { formErrors: ["La base de datos no está configurada."] } };
    }
    const data = Object.fromEntries(formData.entries());
    const result = handleReportSchema.safeParse(data);

    if (!result.success) {
        return { success: false, error: result.error.flatten() };
    }
    const { reportId, threadId, forumSlug, actionType } = result.data;

    try {
        const batch = writeBatch(db);
        const reportRef = doc(db, 'reports', reportId);

        if (actionType === 'dismiss') {
            batch.update(reportRef, { status: 'dismissed' });
        } else if (actionType === 'resolve') {
            // Logic from deleteThreadWithPosts, but inside a single batch
            const threadRef = doc(db, 'threads', threadId);
            batch.delete(threadRef);

            const postsQuery = query(collection(db, 'threads', threadId, 'posts'));
            const postsSnapshot = await getDocs(postsQuery);
            postsSnapshot.forEach(postDoc => {
                batch.delete(postDoc.ref);
            });
            // Also update the report status
            batch.update(reportRef, { status: 'resolved' });
        }

        await batch.commit();
        revalidatePath('/admin/dashboard');
        revalidatePath('/foro', 'layout');
        return { success: true };

    } catch (e) {
        const message = e instanceof Error ? e.message : "Ocurrió un error desconocido.";
        return { success: false, error: { formErrors: [message] } };
    }
}

// User Management Actions
const toggleUserBanSchema = z.object({
  userId: z.string(),
  currentStatus: z.preprocess((val) => val === 'true', z.boolean()),
});

export async function toggleUserBanAction(formData: FormData) {
  if (!firebaseEnabled || !db) {
    return { success: false, error: { formErrors: ["La base de datos no está configurada."] } };
  }
  const data = Object.fromEntries(formData.entries());
  const result = toggleUserBanSchema.safeParse(data);

  if (!result.success) {
    return { success: false, error: result.error.flatten() };
  }

  const { userId, currentStatus } = result.data;

  try {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, { isBanned: !currentStatus });
    revalidatePath('/admin/dashboard');
    return { success: true };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Ocurrió un error desconocido.";
    return { success: false, error: { formErrors: [message] } };
  }
}

const updateUserRoleSchema = z.object({
  userId: z.string(),
  role: RoleSchema,
});

export async function updateUserRoleAction(formData: FormData) {
  if (!firebaseEnabled || !db) {
    return { success: false, error: { formErrors: ["La base de datos no está configurada."] } };
  }
  const data = Object.fromEntries(formData.entries());
  const result = updateUserRoleSchema.safeParse(data);

  if (!result.success) {
    return { success: false, error: result.error.flatten() };
  }

  const { userId, role } = result.data;

  try {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, { role: role });
    revalidatePath('/admin/dashboard');
    return { success: true };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Ocurrió un error desconocido.";
    return { success: false, error: { formErrors: [message] } };
  }
}


// Suggestion Management Actions
const deleteSuggestionSchema = z.object({
  suggestionId: z.string(),
});

export async function deleteSuggestionAction(formData: FormData) {
  if (!firebaseEnabled || !db) {
    return { success: false, error: { formErrors: ["La base de datos no está configurada."] } };
  }
  const data = Object.fromEntries(formData.entries());
  const result = deleteSuggestionSchema.safeParse(data);

  if (!result.success) {
    return { success: false, error: result.error.flatten() };
  }
  
  try {
    await deleteDoc(doc(db, 'suggestions', result.data.suggestionId));
    revalidatePath('/admin/dashboard');
    return { success: true };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Ocurrió un error desconocido.";
    return { success: false, error: { formErrors: [message] } };
  }
}

// Community Event Admin Actions
const deleteCommunityEventSchema = z.object({
  eventId: z.string(),
});

export async function deleteCommunityEventAction(formData: FormData) {
  if (!firebaseEnabled || !db) {
    return { success: false, error: { formErrors: ["La base de datos no está configurada."] } };
  }
  const data = Object.fromEntries(formData.entries());
  const result = deleteCommunityEventSchema.safeParse(data);

  if (!result.success) {
    return { success: false, error: result.error.flatten() };
  }
  
  try {
    await deleteDoc(doc(db, 'communityEvents', result.data.eventId));
    revalidatePath('/admin/dashboard');
    revalidatePath('/comunidad');
    return { success: true };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Ocurrió un error desconocido.";
    return { success: false, error: { formErrors: [message] } };
  }
}


// Announcement Actions
const announcementActionSchema = z.object({
  title: z.string().min(1, 'El título es requerido.'),
  message: z.string().min(1, 'El mensaje es requerido.'),
  type: z.enum(['info', 'warning', 'success', 'destructive']).default('info'),
  isActive: z.boolean().default(true),
});

export async function addAnnouncement(data: unknown) {
  if (!firebaseEnabled || !db) {
    return { success: false, error: { formErrors: ["La base de datos no está configurada."] } };
  }
  const result = announcementActionSchema.safeParse(data);
  if (!result.success) {
    return { success: false, error: result.error.flatten() };
  }

  try {
    await addDoc(collection(db, "announcements"), {
      ...result.data,
      createdAt: Timestamp.now(),
    });
    revalidatePath('/admin/dashboard');
    revalidatePath('/', 'layout'); // Revalidate all pages
    return { success: true };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Ocurrió un error desconocido.";
    return { success: false, error: { formErrors: [message] } };
  }
}

export async function updateAnnouncement(id: string, data: unknown) {
  if (!firebaseEnabled || !db) {
    return { success: false, error: { formErrors: ["La base de datos no está configurada."] } };
  }
  const result = announcementActionSchema.safeParse(data);
  if (!result.success) {
    return { success: false, error: result.error.flatten() };
  }
  
  try {
    const announcementRef = doc(db, "announcements", id);
    await updateDoc(announcementRef, result.data);
    revalidatePath('/admin/dashboard');
    revalidatePath('/', 'layout'); // Revalidate all pages
    return { success: true };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Ocurrió un error desconocido.";
    return { success: false, error: { formErrors: [message] } };
  }
}

export async function deleteAnnouncement(id: string) {
  if (!firebaseEnabled || !db) {
    return { success: false, error: { formErrors: ["La base de datos no está configurada."] } };
  }
  try {
    await deleteDoc(doc(db, "announcements", id));
    revalidatePath('/admin/dashboard');
    revalidatePath('/', 'layout'); // Revalidate all pages
    return { success: true };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Ocurrió un error desconocido.";
    return { success: false, error: { formErrors: [message] } };
  }
}

// Forum List Actions
const forumSchema = z.object({
    name: z.string().min(2, 'El nombre del foro debe tener al menos 2 caracteres.'),
    category: z.string().min(2, 'La categoría debe tener al menos 2 caracteres.'),
});

const slugify = (text: string) =>
  text
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w-]+/g, '')
    .replace(/--+/g, '-');

export async function addForum(data: unknown) {
  if (!firebaseEnabled || !db) {
    return { success: false, error: { formErrors: ["La base de datos no está configurada."] } };
  }
  const result = forumSchema.safeParse(data);
  if (!result.success) {
    return { success: false, error: result.error.flatten() };
  }

  const { name, category } = result.data;
  const slug = slugify(name);

  try {
    const forumsRef = collection(db, "forums");
    const q = query(forumsRef, where("slug", "==", slug));
    const querySnapshot = await getDocs(q);
    if (!querySnapshot.empty) {
      return { success: false, error: { fieldErrors: { name: ["Ya existe un foro con este nombre o un nombre similar."] } } };
    }
    
    await addDoc(collection(db, "forums"), { name, category, slug });
    revalidatePath('/admin/dashboard', 'layout');
    revalidatePath('/foro', 'layout');
    return { success: true };
  } catch (e) {
    console.error("Error adding forum: ", e);
    const message = e instanceof Error ? e.message : "Ocurrió un error desconocido.";
    return { success: false, error: { formErrors: [message] } };
  }
}

export async function deleteForum(id: string) {
  if (!firebaseEnabled || !db) {
    return { success: false, error: { formErrors: ["La base de datos no está configurada."] } };
  }
  try {
    await deleteDoc(doc(db, "forums", id));
    revalidatePath('/admin/dashboard', 'layout');
    revalidatePath('/foro', 'layout');
    return { success: true };
  } catch (e) {
    console.error("Error deleting forum: ", e);
    const message = e instanceof Error ? e.message : "Ocurrió un error desconocido.";
    return { success: false, error: { formErrors: [message] } };
  }
}
