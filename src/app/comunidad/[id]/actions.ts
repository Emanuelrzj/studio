'use server';

import { db, firebaseEnabled } from '@/lib/firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { z } from 'zod';

const updatePlaybackSchema = z.object({
  eventId: z.string(),
  userId: z.string(),
  playbackStatus: z.enum(['playing', 'paused']),
  currentTime: z.number(),
});

export async function updatePlaybackAction(data: unknown) {
    if (!firebaseEnabled || !db) return { success: false, error: 'DB not configured' };
    
    const result = updatePlaybackSchema.safeParse(data);
    if (!result.success) return { success: false, error: 'Invalid data' };

    const { eventId, userId, playbackStatus, currentTime } = result.data;
    const eventRef = doc(db, 'communityEvents', eventId);

    try {
        const eventSnap = await getDoc(eventRef);
        if (!eventSnap.exists() || eventSnap.data().author.uid !== userId) {
            return { success: false, error: 'Permission denied' };
        }

        await updateDoc(eventRef, {
            playbackStatus,
            currentTime,
            lastUpdateTimestamp: new Date().toISOString(),
        });

        return { success: true };
    } catch (e) {
        return { success: false, error: e instanceof Error ? e.message : 'Unknown error' };
    }
}

const changeVideoUrlSchema = z.object({
    eventId: z.string(),
    userId: z.string(),
    newUrl: z.string().url(),
});

export async function changeVideoUrlAction(data: unknown) {
    if (!firebaseEnabled || !db) return { success: false, error: 'DB not configured' };
    
    const result = changeVideoUrlSchema.safeParse(data);
    if (!result.success) return { success: false, error: 'Invalid URL' };
    
    const { eventId, userId, newUrl } = result.data;
    const eventRef = doc(db, 'communityEvents', eventId);
    
    try {
        const eventSnap = await getDoc(eventRef);
        if (!eventSnap.exists() || eventSnap.data().author.uid !== userId) {
            return { success: false, error: 'Permission denied' };
        }

        await updateDoc(eventRef, {
            url: newUrl,
            playbackStatus: 'paused',
            currentTime: 0,
            lastUpdateTimestamp: new Date().toISOString(),
        });
        
        return { success: true };
    } catch (e) {
        return { success: false, error: e instanceof Error ? e.message : 'Unknown error' };
    }
}
