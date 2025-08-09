

'use server';

import { db, firebaseEnabled } from './firebase';
import { doc, getDoc, setDoc, collection, query, where, getDocs, runTransaction, arrayUnion, arrayRemove, limit, Timestamp, updateDoc, documentId, orderBy, type DocumentSnapshot } from 'firebase/firestore';
import type { UserDbProfile } from './types';

const serializeUserProfile = (data: any, id: string): UserDbProfile => {
    const profile = {
        ...data,
        uid: id,
        usernameLastChanged: data.usernameLastChanged?.toDate ? data.usernameLastChanged.toDate().toISOString() : data.usernameLastChanged || null,
        lastActivity: data.lastActivity?.toDate ? data.lastActivity.toDate().toISOString() : data.lastActivity || null,
    } as UserDbProfile;
    return profile;
}

export async function getUserProfile(uid: string): Promise<UserDbProfile | null> {
    if (!firebaseEnabled || !db) return null;
    
    try {
        const userRef = doc(db, 'users', uid);
        const userSnap = await getDoc(userRef);

        if (userSnap.exists()) {
            return serializeUserProfile(userSnap.data(), userSnap.id);
        }
        return null;
    } catch (error) {
        console.error("Error fetching user profile:", error);
        return null;
    }
}

export async function setUserProfile(uid: string, data: Partial<UserDbProfile>): Promise<void> {
    if (!firebaseEnabled || !db) return;

    try {
        const userRef = doc(db, 'users', uid);
        await setDoc(userRef, data, { merge: true });
    } catch (error) {
        console.error("Error setting user profile:", error);
        // Throw the specific error message to be caught by the caller
        throw new Error(`Could not set user profile: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
}

export async function isUsernameTaken(username: string, excludeUid?: string): Promise<boolean> {
    if (!firebaseEnabled || !db) return true; // Fail safe
    
    const usersRef = collection(db, "users");
    const q = query(usersRef, where("username", "==", username));
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
        return false;
    }
    
    if (excludeUid) {
        let isTaken = false;
        querySnapshot.forEach((doc) => {
            if (doc.id !== excludeUid) {
                isTaken = true;
            }
        });
        return isTaken;
    }
    
    return true;
}

export async function findUserByUsername(username: string): Promise<UserDbProfile | null> {
    if (!firebaseEnabled || !db) return null;
    try {
        const usersRef = collection(db, 'users');
        const q = query(usersRef, where('username', '==', username), limit(1));
        const snapshot = await getDocs(q);
        if (snapshot.empty) {
            return null;
        }
        return serializeUserProfile(snapshot.docs[0].data(), snapshot.docs[0].id);
    } catch (error) {
        console.error(`Error finding user by username ${username}:`, error);
        return null;
    }
}

export async function toggleFollow(currentUserId: string, targetUserId: string, actorUsername: string) {
    if (!firebaseEnabled || !db || currentUserId === targetUserId) {
      return { success: false, error: 'Invalid operation' };
    }
  
    const currentUserRef = doc(db, 'users', currentUserId);
    const targetUserRef = doc(db, 'users', targetUserId);
  
    try {
      await runTransaction(db, async (transaction) => {
        const [currentUserDoc, targetUserDoc] = await Promise.all([
            transaction.get(currentUserRef),
            transaction.get(targetUserRef)
        ]);
        
        if (!currentUserDoc.exists()) throw new Error('Current user not found');
        if (!targetUserDoc.exists()) throw new Error('Target user not found');
  
        const currentUserData = currentUserDoc.data() as UserDbProfile;
        const targetUserData = targetUserDoc.data() as UserDbProfile;
        const isFollowing = currentUserData.following?.includes(targetUserId);
  
        if (isFollowing) {
          // Unfollow
          transaction.update(currentUserRef, { following: arrayRemove(targetUserId) });
          transaction.update(targetUserRef, { followers: arrayRemove(currentUserId) });
        } else {
          // Follow
          transaction.update(currentUserRef, { following: arrayUnion(targetUserId) });
          transaction.update(targetUserRef, { followers: arrayUnion(currentUserId) });
          
          // Check notification preferences before creating
          if (targetUserData.notificationPreferences?.follows !== false) { // Default to true if undefined
              const notificationRef = doc(collection(db, 'notifications'));
              transaction.set(notificationRef, {
                recipientId: targetUserId,
                actorId: currentUserId,
                actorUsername: actorUsername,
                type: 'follow',
                read: false,
                createdAt: Timestamp.now(),
                href: `/profile/${currentUserId}`
              });
          }
        }
      });
      return { success: true };
    } catch (e) {
      console.error('Follow transaction failed: ', e);
      const message = e instanceof Error ? e.message : 'An unknown error occurred.';
      return { success: false, error: message };
    }
}

export async function searchUsers(queryString: string): Promise<UserDbProfile[]> {
    if (!firebaseEnabled || !db || !queryString) return [];
    try {
      const usersRef = collection(db, 'users');
      // Firestore prefix search. The \uf8ff character is a high-code point in Unicode
      // that acts as a boundary for the query.
      const q = query(
        usersRef,
        where('username', '>=', queryString.toLowerCase()),
        where('username', '<=', queryString.toLowerCase() + '\uf8ff'),
        limit(10)
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => serializeUserProfile(doc.data(), doc.id));
    } catch (error) {
      console.error("Error searching users:", error);
      return [];
    }
}

export async function toggleForumSubscription(userId: string, forumSlug: string): Promise<{ success: boolean; profile?: UserDbProfile; error?: string }> {
    if (!firebaseEnabled || !db) {
      return { success: false, error: 'La base de datos no está configurada.' };
    }
    const userRef = doc(db, 'users', userId);
    try {
      const userDoc = await getDoc(userRef);
      if (!userDoc.exists()) {
        throw new Error('User not found');
      }
      const profileData = userDoc.data();
      const isFollowing = profileData.favoriteForumSlugs?.includes(forumSlug);
      
      const newSlugs = isFollowing 
        ? (profileData.favoriteForumSlugs || []).filter((slug: string) => slug !== forumSlug)
        : [...(profileData.favoriteForumSlugs || []), forumSlug];
        
      await updateDoc(userRef, { favoriteForumSlugs: newSlugs });
      
      const updatedProfileDoc = await getDoc(userRef);
      if (!updatedProfileDoc.exists()) {
        throw new Error('User not found after update');
      }
      
      return { success: true, profile: serializeUserProfile(updatedProfileDoc.data(), updatedProfileDoc.id) };
  
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Ocurrió un error desconocido.';
      return { success: false, error: message };
    }
  }

export async function getUsersByIds(uids: string[]): Promise<UserDbProfile[]> {
    if (!firebaseEnabled || !db || uids.length === 0) return [];

    try {
        // Firestore 'in' query has a limit of 30 items per query.
        // We need to batch the requests if there are more than 30 UIDs.
        const BATCH_SIZE = 30;
        const promises: Promise<UserDbProfile[]>[] = [];

        for (let i = 0; i < uids.length; i += BATCH_SIZE) {
            const batchUids = uids.slice(i, i + BATCH_SIZE);
            if (batchUids.length === 0) continue;

            const usersRef = collection(db, "users");
            const q = query(usersRef, where(documentId(), 'in', batchUids));
            
            const promise = getDocs(q).then(snapshot => 
                snapshot.docs.map(doc => serializeUserProfile(doc.data(), doc.id))
            );
            promises.push(promise);
        }

        const results = await Promise.all(promises);
        return results.flat();

    } catch (error) {
        console.error("Error fetching users by IDs:", error);
        return [];
    }
}

export async function getAllUsers(): Promise<UserDbProfile[]> {
    if (!firebaseEnabled || !db) return [];
    
    try {
        const usersRef = collection(db, "users");
        const q = query(usersRef, orderBy("username"));
        const querySnapshot = await getDocs(q);
        
        return querySnapshot.docs.map(doc => serializeUserProfile(doc.data(), doc.id));

    } catch (error) {
        console.error("Error fetching all users:", error);
        return [];
    }
}
