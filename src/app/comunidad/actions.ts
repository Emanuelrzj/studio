
'use server';

import { db, firebaseEnabled } from '@/lib/firebase';
import { collection, query, where, getDocs, writeBatch, Timestamp } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';

/**
 * Cleans up community events that are older than 3 hours.
 * This is intended to be called periodically or on page loads.
 */
export async function cleanupExpiredCommunityEventsAction() {
    if (!firebaseEnabled || !db) {
        // Silently fail if DB is not configured, as this is a background task.
        return;
    }

    const threeHoursAgo = Timestamp.fromMillis(Date.now() - 3 * 60 * 60 * 1000);
    const eventsRef = collection(db, 'communityEvents');
    const q = query(eventsRef, where('createdAt', '<', threeHoursAgo));
    
    try {
        const snapshot = await getDocs(q);
        if (snapshot.empty) {
            return; // Nothing to delete
        }

        const batch = writeBatch(db);
        snapshot.docs.forEach(doc => {
            batch.delete(doc.ref);
        });

        await batch.commit();
        console.log(`[Cleanup] Successfully deleted ${snapshot.size} expired community events.`);
        
        // Revalidate the community page to reflect the changes
        revalidatePath('/comunidad');
        revalidatePath('/admin/dashboard');

    } catch (error) {
        console.error("[Cleanup] Error cleaning up expired events:", error);
    }
}
