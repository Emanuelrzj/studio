"use server";

import { z } from 'zod';
import { 
    getThreadById, 
    addThread, 
    addPost, 
    deletePost, 
    deleteThreadWithPosts, 
    toggleReaction, 
    toggleRepost, 
    togglePostReaction, 
    togglePostRepost,
    togglePinStatus
} from '@/lib/forum';
import { searchUsers, getUserProfile } from '@/lib/users';
import { revalidatePath } from 'next/cache';
import type { ForumPost, ForumThread, UserDbProfile, Poll } from '@/lib/types';
import { getForums, type Forum } from '@/lib/teams';
import { db, firebaseEnabled } from '@/lib/firebase';
import { collection, query, where, getDocs, addDoc, Timestamp, doc, runTransaction } from 'firebase/firestore';


// Helper function for rate limiting
async function checkRateLimit(userId: string, actionType: 'thread' | 'post', limit: number, periodInSeconds: number) {
    if (!firebaseEnabled || !db) return { success: true }; // Don't block if DB is off

    const now = Timestamp.now();
    const periodInMillis = periodInSeconds * 1000;
    const rateLimitRef = doc(db, 'actionTimestamps', userId);

    try {
        await runTransaction(db, async (transaction) => {
            const rateLimitDoc = await transaction.get(rateLimitRef);
            
            const fieldKey = actionType === 'thread' ? 'lastThreadCreatedAt' : 'lastPostCreatedAt';
            
            let timestamps: Timestamp[] = [];
            if (rateLimitDoc.exists()) {
                timestamps = rateLimitDoc.data()[fieldKey] || [];
            }

            // Filter timestamps to the last period
            const recentTimestamps = timestamps.filter(ts => now.toMillis() - ts.toMillis() < periodInMillis);
            
            if (recentTimestamps.length >= limit) {
                throw new Error(`Estás publicando con demasiada frecuencia. Intenta de nuevo en un minuto.`);
            }

            // Add new timestamp and trim the array to prevent it from growing indefinitely
            const newTimestamps = [...recentTimestamps, now].slice(-10); 

            if (rateLimitDoc.exists()) {
                transaction.update(rateLimitRef, { [fieldKey]: newTimestamps });
            } else {
                transaction.set(rateLimitRef, { [fieldKey]: newTimestamps });
            }
        });
        return { success: true };
    } catch (e: any) {
        return { success: false, error: e.message || "Error al verificar el límite de frecuencia." };
    }
}


const createThreadSchema = z.object({
  content: z.string().max(500, "La publicación no puede superar los 500 caracteres.").optional(),
  imageUrl: z.string().optional().or(z.literal('')),
  forumSlug: z.string().min(1, "Debes seleccionar un foro donde publicar."),
  author: z.object({
    uid: z.string(),
    username: z.string(),
    image: z.string().optional(),
    role: z.enum(['admin', 'mod', 'vip', 'user']).optional(),
  }),
  poll: z.string().optional(), // Stringified JSON
}).refine(data => {
    const hasContent = !!data.content?.trim();
    const hasImage = !!data.imageUrl?.trim();
    let hasPoll = false;
    if (data.poll) {
        try {
            const pollData = JSON.parse(data.poll);
            const optionsValid = pollData.options?.length >= 2 && pollData.options.every((o: any) => o.text.trim());
            hasPoll = !!pollData.question?.trim() && optionsValid;
        } catch (e) {
            hasPoll = false;
        }
    }
    return hasContent || hasImage || hasPoll;
}, {
    message: "La publicación debe tener contenido, una imagen o una encuesta válida.",
    path: ['content'],
});

export async function createThreadAction(formData: FormData) {
  const data = Object.fromEntries(formData.entries());
  
  const parsedData = {
    ...data,
    author: JSON.parse(data.author as string),
  };
  
  const result = createThreadSchema.safeParse(parsedData);
  if (!result.success) {
    return { success: false, error: result.error.flatten() };
  }

  const { content, forumSlug, author, imageUrl } = result.data;
  const pollData = result.data.poll ? JSON.parse(result.data.poll) as Poll : null;
  
  // --- RATE LIMITING START ---
  const rateLimitResult = await checkRateLimit(author.uid, 'thread', 2, 60); // 2 threads per 60 seconds
  if (!rateLimitResult.success) {
      return { success: false, error: { formErrors: [rateLimitResult.error] } };
  }
  // --- RATE LIMITING END ---

  // --- POLL PERMISSION CHECK ---
  const canCreatePoll = author.role === 'admin' || author.role === 'mod' || author.role === 'vip';
  if (pollData && !canCreatePoll) {
    return { success: false, error: { formErrors: ["No tienes permisos para crear encuestas."] } };
  }
  // --- END POLL PERMISSION CHECK ---

  // Auto-generate title from the first 50 chars of content
  let title = '';
  if (pollData?.question) {
    title = pollData.question;
  } else if (content) {
    title = content;
  } else if (imageUrl) {
    title = `Imagen de @${author.username}`;
  } else {
    // This case should be prevented by the .refine() but as a fallback:
    title = "Nueva publicación";
  }

  // Truncate title if needed
  title = title.length > 50 ? title.substring(0, 50) + '...' : title;
  
  const newThreadData = {
    title,
    content: content || '',
    forumSlug,
    author,
    imageUrl: imageUrl || '',
    poll: pollData && canCreatePoll ? { ...pollData, votedBy: [] } : null,
  };

  const newThread = await addThread(newThreadData);

  if (newThread) {
    revalidatePath(`/foro`);
    revalidatePath(`/foro/${result.data.forumSlug}`);
    revalidatePath(`/profile/${author.uid}`); // Specific revalidation
    return { success: true, thread: newThread };
  }

  return { success: false, error: { formErrors: ["No se pudo crear la publicación."] } };
}

const createPostSchema = z.object({
    content: z.string().min(1, "La respuesta no puede estar vacía."),
    threadId: z.string(),
    forumSlug: z.string(),
    parentId: z.string().nullable().optional(),
    author: z.object({
      uid: z.string(),
      username: z.string(),
      image: z.string().optional(),
      role: z.enum(['admin', 'mod', 'vip', 'user']).optional(),
    }),
});

export async function createPostAction(formData: FormData) {
    const data = Object.fromEntries(formData.entries());
    
    const parsedData = {
        ...data,
        author: JSON.parse(data.author as string),
        parentId: data.parentId || null,
    };
    
    const result = createPostSchema.safeParse(parsedData);
    if (!result.success) {
      return { success: false, error: result.error.flatten() };
    }
    
    const { author } = result.data;

    // --- RATE LIMITING START ---
    const rateLimitResult = await checkRateLimit(author.uid, 'post', 5, 60); // 5 posts per 60 seconds
    if (!rateLimitResult.success) {
        return { success: false, error: { formErrors: [rateLimitResult.error] } };
    }
    // --- RATE LIMITING END ---
  
    const newPost = await addPost(result.data);
    if (newPost) {
      revalidatePath(`/foro/${result.data.forumSlug}/${result.data.threadId}`);
      revalidatePath(`/foro/${result.data.forumSlug}`);
      return { success: true, post: newPost };
    }
  
    return { success: false, error: { formErrors: ["No se pudo enviar la respuesta."] } };
  }

const deletePostSchema = z.object({
  postId: z.string(),
  threadId: z.string(),
  forumSlug: z.string(),
  actorId: z.string(),
});

export async function deletePostAction(formData: FormData) {
  const data = Object.fromEntries(formData.entries());
  const result = deletePostSchema.safeParse(data);

  if (!result.success) {
    return { success: false, error: result.error.flatten() };
  }

  const { postId, threadId, forumSlug, actorId } = result.data;
  const success = await deletePost(postId, threadId, actorId);

  if (success) {
    revalidatePath(`/foro/${forumSlug}/${threadId}`);
    revalidatePath(`/foro/${forumSlug}`);
    return { success: true };
  }

  return { success: false, error: { formErrors: ["No se pudo eliminar la respuesta o no tienes permisos."] } };
}

const deleteThreadSchema = z.object({
  threadId: z.string(),
  forumSlug: z.string(),
  threadAuthorId: z.string(),
  actorId: z.string(),
});

export async function deleteThreadAction(formData: FormData) {
  const data = Object.fromEntries(formData.entries());
  const result = deleteThreadSchema.safeParse(data);

  if (!result.success) {
    return { success: false, error: result.error.flatten() };
  }

  const { threadId, forumSlug, threadAuthorId, actorId } = result.data;
  
  const success = await deleteThreadWithPosts(threadId, actorId);

  if (success) {
    revalidatePath(`/foro/${forumSlug}`);
    revalidatePath('/foro');
    revalidatePath(`/profile/${threadAuthorId}`);
    return { success: true };
  }

  return { success: false, error: { formErrors: ["No se pudo eliminar la publicación o no tienes permisos."] } };
}


const toggleReactionSchema = z.object({
  threadId: z.string(),
  userId: z.string(),
  actorUsername: z.string(),
  reactionType: z.enum(['like', 'dislike']),
  currentPath: z.string(),
  forumSlug: z.string(),
});

export async function toggleReactionAction(formData: FormData) {
    const data = Object.fromEntries(formData.entries());
    const result = toggleReactionSchema.safeParse(data);

    if (!result.success) {
        return { success: false, error: "Invalid input" };
    }
    const { threadId, userId, actorUsername, reactionType, currentPath, forumSlug } = result.data;
    const reactionResult = await toggleReaction(threadId, userId, reactionType, actorUsername, forumSlug);
    
    if (reactionResult.success) {
        revalidatePath(currentPath);
        return { success: true, updatedThread: reactionResult.updatedThread };
    }
    return { success: false, error: reactionResult.error };
}

const repostSchema = z.object({
    threadId: z.string(),
    userId: z.string(),
    actorUsername: z.string(),
    currentPath: z.string(),
    forumSlug: z.string(),
});

export async function toggleRepostAction(formData: FormData) {
    const data = Object.fromEntries(formData.entries());
    const result = repostSchema.safeParse(data);

    if (!result.success) {
        return { success: false, error: "Invalid input" };
    }

    const { threadId, userId, actorUsername, currentPath, forumSlug } = result.data;
    const repostResult = await toggleRepost(threadId, userId, actorUsername, forumSlug);
    if (repostResult.success) {
        revalidatePath(currentPath);
        revalidatePath(`/profile/${userId}`);
        return { success: true, updatedThread: repostResult.updatedThread };
    }
    return { success: false, error: repostResult.error };
}

const togglePostReactionSchema = z.object({
    postId: z.string(),
    threadId: z.string(),
    userId: z.string(),
    actorUsername: z.string(),
    reactionType: z.enum(['like', 'dislike']),
    currentPath: z.string(),
    forumSlug: z.string(),
  });
  
  export async function togglePostReactionAction(formData: FormData) {
      const data = Object.fromEntries(formData.entries());
      const result = togglePostReactionSchema.safeParse(data);
  
      if (!result.success) {
          return { success: false, error: "Invalid input" };
      }
      const { postId, threadId, userId, actorUsername, reactionType, currentPath, forumSlug } = result.data;
      const reactionResult = await togglePostReaction(postId, threadId, userId, reactionType, actorUsername, forumSlug);
      
      if (reactionResult.success) {
          revalidatePath(currentPath);
          return { success: true, updatedPost: reactionResult.updatedPost };
      }
      return { success: false, error: reactionResult.error };
  }
  
  const togglePostRepostSchema = z.object({
      postId: z.string(),
      threadId: z.string(),
      userId: z.string(),
      actorUsername: z.string(),
      currentPath: z.string(),
      forumSlug: z.string(),
  });
  
  export async function togglePostRepostAction(formData: FormData) {
      const data = Object.fromEntries(formData.entries());
      const result = togglePostRepostSchema.safeParse(data);
  
      if (!result.success) {
          return { success: false, error: "Invalid input" };
      }
  
      const { postId, threadId, userId, actorUsername, currentPath, forumSlug } = result.data;
      const repostResult = await togglePostRepost(postId, threadId, userId, actorUsername, forumSlug);
      if (repostResult.success) {
          revalidatePath(currentPath);
          return { success: true, updatedPost: repostResult.updatedPost };
      }
      return { success: false, error: repostResult.error };
  }

export async function getSearchSuggestions(query: string): Promise<{users: UserDbProfile[], forums: Forum[]}> {
  if (!query || query.length < 2) {
      return { users: [], forums: [] };
  }

  const allForums = await getForums();
  const [userResults, forumResults] = await Promise.all([
      searchUsers(query),
      Promise.resolve(allForums.filter(forum => 
          forum.name.toLowerCase().includes(query.toLowerCase())
      ).slice(0, 5)) // Limitar resultados de foros
  ]);
  
  // searchUsers ya tiene un límite de 10
  return { users: userResults.slice(0, 5), forums: forumResults };
}

export async function getUserMentionSuggestions(query: string): Promise<UserDbProfile[]> {
    if (!query || query.length < 1) {
        return [];
    }
    return searchUsers(query);
}

const createReportSchema = z.object({
  threadId: z.string(),
  forumSlug: z.string(),
  reason: z.string().min(1, "Debes seleccionar un motivo."),
  reporterId: z.string(),
  reporterUsername: z.string(),
});

export async function createReportAction(formData: FormData) {
  if (!firebaseEnabled || !db) {
    return { success: false, error: "La base de datos no está configurada." };
  }

  const data = Object.fromEntries(formData.entries());
  const result = createReportSchema.safeParse(data);

  if (!result.success) {
    return { success: false, error: result.error.flatten().fieldErrors.reason?.[0] || 'Datos inválidos.' };
  }

  const { threadId, forumSlug, reason, reporterId, reporterUsername } = result.data;

  try {
    // Check if this user already reported this thread
    const reportsRef = collection(db, 'reports');
    const q = query(reportsRef, where('threadId', '==', threadId), where('reporterId', '==', reporterId));
    const existingReport = await getDocs(q);

    if (!existingReport.empty) {
      return { success: false, error: 'Ya has denunciado esta publicación.' };
    }

    // Get thread details to store in the report
    const thread = await getThreadById(threadId, forumSlug);
    if (!thread) {
      return { success: false, error: 'La publicación ya no existe.' };
    }
    
    const reportData = {
      threadId,
      threadContentPreview: thread.content.substring(0, 100),
      threadAuthorId: thread.author.uid,
      threadAuthorUsername: thread.author.username,
      threadForumSlug: thread.forumSlug,
      reporterId,
      reporterUsername,
      reason,
      status: 'pending',
      createdAt: Timestamp.now(),
    };

    await addDoc(reportsRef, reportData);
    revalidatePath('/admin/dashboard');

    return { success: true };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Ocurrió un error desconocido.";
    return { success: false, error: message };
  }
}

const voteOnPollSchema = z.object({
    threadId: z.string(),
    optionIndex: z.coerce.number(),
    userId: z.string(),
    currentPath: z.string(),
});

export async function voteOnPollAction(formData: FormData): Promise<{ success: boolean; updatedThread?: ForumThread | null, error?: string }> {
  if (!firebaseEnabled || !db) {
    return { success: false, error: "Database not configured" };
  }

  const data = Object.fromEntries(formData.entries());
  const result = voteOnPollSchema.safeParse(data);

  if (!result.success) {
    return { success: false, error: "Invalid input" };
  }

  const { threadId, optionIndex, userId, currentPath } = result.data;
  const threadRef = doc(db, 'threads', threadId);

  try {
    await runTransaction(db, async (transaction) => {
      const threadDoc = await transaction.get(threadRef);
      if (!threadDoc.exists() || !threadDoc.data()?.poll) {
        throw new Error("Encuesta no encontrada.");
      }

      const threadData = threadDoc.data() as ForumThread;
      const poll = threadData.poll!;

      if (poll.votedBy?.includes(userId)) {
        throw new Error("Ya has votado en esta encuesta.");
      }

      if (optionIndex < 0 || optionIndex >= poll.options.length) {
        throw new Error("Opción inválida.");
      }

      const newOptions = [...poll.options];
      newOptions[optionIndex].votes += 1;
      
      const newVotedBy = [...(poll.votedBy || []), userId];

      transaction.update(threadRef, {
        'poll.options': newOptions,
        'poll.votedBy': newVotedBy,
      });
    });

    revalidatePath(currentPath);
    const updatedThread = await getThreadById(threadId);

    return { success: true, updatedThread };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

const togglePinSchema = z.object({
  threadId: z.string(),
  actorId: z.string(),
  currentPath: z.string(),
});

export async function togglePinAction(formData: FormData) {
    const data = Object.fromEntries(formData.entries());
    const result = togglePinSchema.safeParse(data);

    if (!result.success) {
        return { success: false, error: "Invalid input" };
    }

    const { threadId, actorId, currentPath } = result.data;
    const pinResult = await togglePinStatus(threadId, actorId);
    
    if (pinResult.success) {
        revalidatePath(currentPath);
        return { success: true, updatedThread: pinResult.updatedThread };
    }
    return { success: false, error: pinResult.error };
}
