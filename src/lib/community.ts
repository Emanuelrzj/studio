
'use server';

import { db, firebaseEnabled } from './firebase';
import { 
  collection, 
  getDocs, 
  getDoc,
  doc,
  query, 
  orderBy,
  limit,
} from 'firebase/firestore';
import type { CommunityEvent } from './types';
import { cleanupExpiredCommunityEventsAction } from '@/app/comunidad/actions';

// Helper to consistently serialize a Firestore document into a CommunityEvent object
const serializeEvent = (doc: any): CommunityEvent => {
    const data = doc.data()!;
    // Handles both Firestore Timestamps and existing ISO strings
    const createdAt = data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date(data.createdAt || 0).toISOString();
    return {
      id: doc.id,
      ...data,
      createdAt,
    } as CommunityEvent;
};

export async function getCommunityEvents(count?: number): Promise<CommunityEvent[]> {
  if (!firebaseEnabled || !db) return [];
  
  try {
    const eventsRef = collection(db, 'communityEvents');
    // We order by creation time to get the latest ones first.
    let q = query(eventsRef, orderBy('createdAt', 'desc'));

    if (count) {
        q = query(q, limit(count));
    }

    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(serializeEvent);

  } catch (error) {
    console.error("Error fetching community events:", error);
    return [];
  }
}

export async function getCommunityEventById(id: string): Promise<CommunityEvent | null> {
    if (!firebaseEnabled || !db) return null;
    try {
        const eventRef = doc(db, 'communityEvents', id);
        const snapshot = await getDoc(eventRef);

        if (snapshot.exists()) {
            const event = serializeEvent(snapshot);
            
            // Check for expiration here to prevent access to "zombie" events before cleanup
            const now = new Date();
            const threeHoursInMs = 3 * 60 * 60 * 1000;
            const eventDate = new Date(event.createdAt);
            const ageInMs = now.getTime() - eventDate.getTime();

            if (ageInMs >= threeHoursInMs) {
                // Event has expired, treat it as not found and trigger a cleanup
                cleanupExpiredCommunityEventsAction();
                return null;
            }
            
            return event;
        }
        return null;
    } catch (error) {
        console.error("Error fetching community event by ID:", error);
        return null;
    }
}
