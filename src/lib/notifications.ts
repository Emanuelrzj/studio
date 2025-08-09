
'use server';

import { db, firebaseEnabled } from './firebase';
import { 
  collection, 
  addDoc, 
  Timestamp, 
  query, 
  where, 
  orderBy, 
  limit, 
  getDocs,
  writeBatch,
  doc
} from 'firebase/firestore';
import { type Notification, type SportEvent, NotificationSchema } from './types';

export async function getNotificationsForUser(userId: string): Promise<Notification[]> {
  if (!firebaseEnabled || !db) return [];

  try {
    const notifsRef = collection(db, 'notifications');
    const q = query(
      notifsRef, 
      where('recipientId', '==', userId), 
      limit(50)
    );
    const snapshot = await getDocs(q);

    const notifications: Notification[] = [];
    snapshot.docs.forEach(doc => {
      const data = doc.data();
      const parsedData = {
        id: doc.id,
        ...data,
        createdAt: data.createdAt.toDate().toISOString(),
      };
      
      const result = NotificationSchema.safeParse(parsedData);
      if (result.success) {
        notifications.push(result.data);
      } else {
        // This is useful for debugging old or invalid data in the database.
        console.warn(`Skipping invalid notification data for doc ${doc.id}:`, result.error.flatten());
      }
    });
    
    return notifications.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  } catch (error) {
    console.error('Error fetching notifications:', error);
    return [];
  }
}

export async function getUnreadNotificationsCount(userId: string): Promise<number> {
    if (!firebaseEnabled || !db) return 0;
  
    try {
      const notifsRef = collection(db, 'notifications');
      const q = query(
        notifsRef,
        where('recipientId', '==', userId),
        where('read', '==', false)
      );
      const snapshot = await getDocs(q);
      return snapshot.size;
    } catch (error) {
      console.error('Error fetching unread notifications count:', error);
      return 0;
    }
}

export async function markNotificationsAsRead(userId: string): Promise<boolean> {
  if (!firebaseEnabled || !db) return false;

  const notifsRef = collection(db, 'notifications');
  const q = query(
    notifsRef,
    where('recipientId', '==', userId),
    where('read', '==', false)
  );
  
  try {
    const snapshot = await getDocs(q);
    if (snapshot.empty) {
      return true;
    }

    const batch = writeBatch(db);
    snapshot.docs.forEach(doc => {
      batch.update(doc.ref, { read: true });
    });
    
    await batch.commit();
    return true;
  } catch (error) {
    console.error('Error marking notifications as read:', error);
    return false;
  }
}

export async function isUserSubscribedToEvent(userId: string, eventId: string): Promise<boolean> {
  if (!firebaseEnabled || !db) return false;

  try {
    // Simplified query to avoid composite index
    const q = query(collection(db, 'notifications'), where('recipientId', '==', userId));
    const snapshot = await getDocs(q);
    
    // Filter in code
    return snapshot.docs.some(doc => 
        doc.data().type === 'event_reminder' && doc.data().eventId === eventId
    );
  } catch (error) {
    console.error("Error checking event subscription:", error);
    return false;
  }
}


export async function addEventNotification(userId: string, event: SportEvent): Promise<{success: boolean, error?: string}> {
    if (!firebaseEnabled || !db) return { success: false, error: "La base de datos no está configurada." };
    
    try {
        const href = event.isMulticam ? `/multicam/${event.id}` : `/event/${event.id}`;
        
        const alreadyExists = await isUserSubscribedToEvent(userId, event.id);
        
        if (alreadyExists) {
            return { success: true };
        }

        await addDoc(collection(db, 'notifications'), {
            recipientId: userId,
            type: 'event_reminder',
            read: false,
            createdAt: Timestamp.now(),
            eventId: event.id,
            eventTitle: event.title,
            href: href,
        });

        return { success: true };
    } catch(e) {
        const message = e instanceof Error ? e.message : "Ocurrió un error desconocido.";
        return { success: false, error: message };
    }
}

export async function removeEventNotification(userId: string, eventId: string): Promise<{success: boolean, error?: string}> {
    if (!firebaseEnabled || !db) return { success: false, error: "La base de datos no está configurada." };
    
    try {
        const allNotifsQuery = query(collection(db, 'notifications'), where('recipientId', '==', userId));
        const allNotifsSnap = await getDocs(allNotifsQuery);

        const docsToDelete = allNotifsSnap.docs.filter(doc => 
            doc.data().type === 'event_reminder' && doc.data().eventId === eventId
        );
        
        if (docsToDelete.length === 0) {
            return { success: true };
        }
        
        const batch = writeBatch(db);
        docsToDelete.forEach(doc => batch.delete(doc.ref));
        await batch.commit();

        return { success: true };

    } catch (e) {
        const message = e instanceof Error ? e.message : "Ocurrió un error desconocido.";
        return { success: false, error: message };
    }
}
