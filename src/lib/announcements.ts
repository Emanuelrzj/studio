
'use server';

import { db, firebaseEnabled } from './firebase';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import type { Announcement } from './types';

// Fetch the most recent, active announcement
export async function getActiveAnnouncement(): Promise<Announcement | null> {
  if (!firebaseEnabled || !db) return null;
  
  try {
    const announcementsRef = collection(db, 'announcements');
    // Query only by active status to avoid needing a composite index in Firestore
    const q = query(
      announcementsRef, 
      where('isActive', '==', true)
    );
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      return null;
    }
    
    // Map and sort in code to find the most recent
    const allActive = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
            id: doc.id,
            ...data,
            createdAt: data.createdAt.toDate().toISOString(),
        } as Announcement;
    });

    allActive.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    
    return allActive[0];

  } catch (error) {
    console.error("Error fetching active announcement:", error);
    return null;
  }
}

// Fetch all announcements for the admin panel
export async function getAllAnnouncements(): Promise<Announcement[]> {
  if (!firebaseEnabled || !db) return [];
  
  try {
    const announcementsRef = collection(db, 'announcements');
    const q = query(announcementsRef, orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        createdAt: data.createdAt.toDate().toISOString(),
      } as Announcement;
    });

  } catch (error) {
    console.error("Error fetching all announcements:", error);
    return [];
  }
}
