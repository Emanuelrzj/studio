
'use server';

import { db, firebaseEnabled } from '@/lib/firebase';
import {
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  getDoc,
  doc,
  addDoc,
  writeBatch,
  Timestamp,
  documentId
} from 'firebase/firestore';
import { z } from 'zod';
import type { Conversation, LastMessage, Message, UserDbProfile } from '@/lib/types';
import { getUsersByIds } from '@/lib/users';

// This function is kept for potential future use (e.g., fetching initial data for bots, etc.)
// but is no longer used by the real-time conversation list component.
export async function getConversationsForUser(userId: string): Promise<Conversation[]> {
  if (!firebaseEnabled || !db) return [];

  try {
    const convosRef = collection(db, 'conversations');
    const q = query(
      convosRef,
      where('participantIds', 'array-contains', userId),
      orderBy('lastActivity', 'desc')
    );

    const snapshot = await getDocs(q);
    if (snapshot.empty) {
      return [];
    }
    
    const conversationsData = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
            id: doc.id,
            ...data,
            createdAt: data.createdAt.toDate().toISOString(),
            lastActivity: data.lastActivity.toDate().toISOString(),
            lastMessage: data.lastMessage ? {
                ...data.lastMessage,
                createdAt: data.lastMessage.createdAt.toDate().toISOString(),
            } : null,
        }
    }) as Omit<Conversation, 'participants'>[];
    
    // Get all participant UIDs from all conversations
    const allParticipantIds = new Set<string>();
    conversationsData.forEach(convo => {
        convo.participantIds.forEach(id => {
            if (id !== userId) {
                allParticipantIds.add(id);
            }
        });
    });

    // Fetch all user profiles in one go
    const participantProfiles = await getUsersByIds(Array.from(allParticipantIds));
    const profilesMap = new Map(participantProfiles.map(p => [p.uid, p]));

    // Attach profile data to each conversation
    const conversations: Conversation[] = conversationsData.map(convo => ({
        ...convo,
        participants: convo.participantIds
            .filter(id => id !== userId) // We only need the other participants' profiles
            .map(id => profilesMap.get(id))
            .filter((p): p is UserDbProfile => !!p),
    }));

    return conversations;
  } catch (error) {
    console.error('Error fetching conversations:', error);
    return [];
  }
}

// This function is no longer actively used by the ChatWindow for displaying messages,
// as it now uses a real-time listener. Kept for potential other uses.
export async function getMessagesForConversation(conversationId: string): Promise<Message[]> {
    if (!firebaseEnabled || !db) return [];

    try {
        const messagesRef = collection(db, 'conversations', conversationId, 'messages');
        const q = query(messagesRef, orderBy('createdAt', 'asc'), limit(100));
        const snapshot = await getDocs(q);
        
        return snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            createdAt: doc.data().createdAt.toDate().toISOString(),
        } as Message));
    } catch (error) {
        console.error(`Error fetching messages for ${conversationId}:`, error);
        return [];
    }
}


const sendMessageSchema = z.object({
  conversationId: z.string(),
  senderId: z.string(),
  content: z.string().min(1),
});

export async function sendMessageAction(formData: FormData) {
    if (!firebaseEnabled || !db) return { success: false, error: 'Database not configured' };

    const data = Object.fromEntries(formData.entries());
    const result = sendMessageSchema.safeParse(data);

    if (!result.success) {
        return { success: false, error: 'Invalid message data' };
    }

    const { conversationId, senderId, content } = result.data;
    
    try {
        const batch = writeBatch(db);
        const timestamp = Timestamp.now();

        // 1. Add new message to subcollection
        const messageRef = doc(collection(db, 'conversations', conversationId, 'messages'));
        batch.set(messageRef, {
            senderId,
            content,
            createdAt: timestamp,
            readBy: [senderId],
        });

        // 2. Update parent conversation document
        const convoRef = doc(db, 'conversations', conversationId);
        const lastMessage: Omit<LastMessage, 'createdAt'> & { createdAt: Timestamp } = {
            content,
            senderId,
            createdAt: timestamp,
        };
        batch.update(convoRef, { 
            lastMessage,
            lastActivity: timestamp,
        });

        await batch.commit();
        
        return { success: true };
    } catch (e) {
        const message = e instanceof Error ? e.message : "An unknown error occurred.";
        return { success: false, error: message };
    }
}

const findOrCreateConversationSchema = z.object({
    currentUserId: z.string(),
    targetUserId: z.string(),
});

export async function findOrCreateConversationAction(formData: FormData) {
    if (!firebaseEnabled || !db) return { success: false, error: 'Database not configured' };

    const data = Object.fromEntries(formData.entries());
    const result = findOrCreateConversationSchema.safeParse(data);
    if (!result.success) return { success: false, error: 'Invalid user data' };
    
    const { currentUserId, targetUserId } = result.data;
    if (currentUserId === targetUserId) return { success: false, error: 'Cannot start conversation with yourself' };

    try {
        const convosRef = collection(db, 'conversations');
        const sortedIds = [currentUserId, targetUserId].sort();
        
        // This is a more efficient query to find an existing 1-on-1 conversation
        const q = query(
            convosRef, 
            where('isGroup', '==', false),
            where('participantIds', '==', sortedIds),
            limit(1)
        );
        
        const snapshot = await getDocs(q);
        
        if (!snapshot.empty) {
            // Conversation already exists
            return { success: true, conversationId: snapshot.docs[0].id };
        } else {
            // Create a new conversation if none is found
            const timestamp = Timestamp.now();
            const newConvoRef = await addDoc(convosRef, {
                participantIds: sortedIds,
                isGroup: false,
                createdAt: timestamp,
                lastActivity: timestamp,
                lastMessage: null,
            });
            return { success: true, conversationId: newConvoRef.id };
        }
    } catch (e) {
        const message = e instanceof Error ? e.message : "An unknown error occurred.";
        console.error("Error in findOrCreateConversationAction:", e);
        return { success: false, error: message };
    }
}

// This function is no longer actively used by the ChatWindow for displaying details,
// as it now uses a real-time listener. Kept for potential other uses.
export async function getConversationDetailsAction(conversationId: string, currentUserId: string): Promise<Conversation | null> {
    if (!firebaseEnabled || !db) return null;

    try {
        const convoRef = doc(db, 'conversations', conversationId);
        const convoSnap = await getDoc(convoRef);

        if (!convoSnap.exists()) return null;
        
        const data = convoSnap.data();
        if (!data.participantIds.includes(currentUserId)) {
            // Security check: user is not part of this conversation
            return null;
        }

        const otherParticipantIds = data.participantIds.filter((id: string) => id !== currentUserId);
        const participants = await getUsersByIds(otherParticipantIds);

        const conversation: Conversation = {
            id: convoSnap.id,
            participantIds: data.participantIds,
            isGroup: data.isGroup,
            groupName: data.groupName,
            groupAvatar: data.groupAvatar,
            groupCreatorId: data.groupCreatorId,
            createdAt: data.createdAt.toDate().toISOString(),
            lastActivity: data.lastActivity.toDate().toISOString(),
            lastMessage: data.lastMessage ? {
                ...data.lastMessage,
                createdAt: data.lastMessage.createdAt.toDate().toISOString(),
            } : null,
            participants: participants,
        };

        return conversation;
    } catch (error) {
        console.error('Error fetching conversation details:', error);
        return null;
    }
}

const createGroupConversationSchema = z.object({
    creatorId: z.string(),
    groupName: z.string().min(3, "El nombre del grupo debe tener al menos 3 caracteres.").max(50, "El nombre del grupo no puede superar los 50 caracteres."),
    participantIds: z.array(z.string()).min(2, "Un grupo necesita al menos 2 miembros más."),
});

export async function createGroupConversationAction(formData: FormData) {
    if (!firebaseEnabled || !db) return { success: false, error: 'Database not configured' };

    // Note: participantIds comes as a stringified array from the client
    const data = {
        creatorId: formData.get('creatorId'),
        groupName: formData.get('groupName'),
        participantIds: JSON.parse(formData.get('participantIds') as string || '[]'),
    };

    const result = createGroupConversationSchema.safeParse(data);
    if (!result.success) {
        const fieldErrors = result.error.flatten().fieldErrors;
        return { success: false, error: fieldErrors.groupName?.[0] || fieldErrors.participantIds?.[0] || 'Datos inválidos.' };
    }

    const { creatorId, groupName, participantIds } = result.data;
    const allParticipantIds = [...new Set([creatorId, ...participantIds])];

    try {
        const timestamp = Timestamp.now();
        const newConvoRef = await addDoc(collection(db, 'conversations'), {
            participantIds: allParticipantIds,
            isGroup: true,
            groupName: groupName,
            groupCreatorId: creatorId,
            groupAvatar: null,
            createdAt: timestamp,
            lastActivity: timestamp,
            lastMessage: null,
        });

        // revalidatePath('/messages');
        return { success: true, conversationId: newConvoRef.id };
    } catch (e) {
        const message = e instanceof Error ? e.message : "An unknown error occurred.";
        return { success: false, error: message };
    }
}
