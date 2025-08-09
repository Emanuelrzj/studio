

'use server';

import { db, firebaseEnabled } from './firebase';
import { 
  collection, 
  getDocs, 
  getDoc,
  doc,
  addDoc,
  updateDoc,
  query, 
  where,
  increment,
  Timestamp,
  writeBatch,
  deleteDoc,
  runTransaction,
  arrayUnion,
  arrayRemove,
  orderBy,
  startAfter,
  limit,
  type DocumentSnapshot,
  collectionGroup,
} from 'firebase/firestore';
import type { ForumPost, ForumThread, Mention, UserDbProfile } from './types';
import { findUserByUsername, getUserProfile } from './users';


async function processMentions(content: string, authorId: string): Promise<{ mentions: Mention[], mentionedUsers: UserDbProfile[] }> {
    const mentionRegex = /@([a-zA-Z0-9_]{3,20})/g;
    const mentionedUsernames = new Set(Array.from(content.matchAll(mentionRegex), m => m[1]));

    const mentions: Mention[] = [];
    const mentionedUsers: UserDbProfile[] = [];

    for (const username of mentionedUsernames) {
        const user = await findUserByUsername(username);
        // Ensure user exists and is not the author mentioning themselves
        if (user && user.uid !== authorId) {
            mentions.push({ uid: user.uid, username: user.username });
            mentionedUsers.push(user);
        }
    }
    return { mentions, mentionedUsers };
}

// Helper to consistently serialize a Firestore document into a ForumThread object
const serializeThread = (doc: DocumentSnapshot): ForumThread => {
    const data = doc.data()!;
    // Handles both Firestore Timestamps and existing ISO strings
    const createdAt = data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date(data.createdAt || 0).toISOString();
    const lastActivity = data.lastActivity?.toDate ? data.lastActivity.toDate().toISOString() : new Date(data.lastActivity || 0).toISOString();
    return {
      id: doc.id,
      ...data,
      createdAt,
      lastActivity,
    } as ForumThread;
};

// Helper to consistently serialize a Firestore document into a ForumPost object
const serializePost = (doc: DocumentSnapshot): ForumPost => {
    const data = doc.data()!;
    const createdAt = data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date(data.createdAt || 0).toISOString();
    return {
      id: doc.id,
      ...data,
      createdAt,
    } as ForumPost;
};


// Threads
export async function getThreadsByForum(forumSlug: string): Promise<ForumThread[]> {
  if (!firebaseEnabled || !db) return [];
  
  try {
    const threadsRef = collection(db, 'threads');
    const q = query(threadsRef, where('forumSlug', '==', forumSlug));
    const snapshot = await getDocs(q);
    
    const threads = snapshot.docs.map(serializeThread);
    // Sort by pinned status first, then by most recent activity.
    threads.sort((a, b) => {
        if (a.isPinned && !b.isPinned) return -1;
        if (!a.isPinned && b.isPinned) return 1;
        return new Date(b.lastActivity).getTime() - new Date(a.lastActivity).getTime();
    });
    return threads;

  } catch (error) {
    console.error("Error fetching threads:", error);
    return [];
  }
}

// Can be called with or without slug now
export async function getThreadById(threadId: string, forumSlug?: string): Promise<ForumThread | null> {
    if (!firebaseEnabled || !db) return null;
    try {
        const threadRef = doc(db, 'threads', threadId); // Flat
        const snapshot = await getDoc(threadRef);
        if (snapshot.exists()) {
            return serializeThread(snapshot);
        }
        return null;
    } catch (error) {
        console.error("Error fetching thread:", error);
        return null;
    }
}

export async function addThread(data: Omit<ForumThread, 'id' | 'createdAt' | 'lastActivity' | 'postCount' | 'likes' | 'dislikes' | 'repostedBy' | 'mentions' | 'isPinned' | 'replyAuthors'> & { imageUrl: string }): Promise<ForumThread | null> {
    if (!firebaseEnabled || !db) {
        console.error("Firebase not configured. Cannot add thread.");
        return null;
    }
    try {
        const timestamp = Timestamp.now();
        const { mentions, mentionedUsers } = await processMentions(data.content, data.author.uid);
        
        const threadPayload = {
            ...data, // includes forumSlug
            postCount: 0,
            createdAt: timestamp,
            lastActivity: timestamp,
            likes: [],
            dislikes: [],
            repostedBy: [],
            replyAuthors: [],
            mentions,
            isPinned: false,
        };

        const threadsRef = collection(db, 'threads'); // Flat
        const docRef = await addDoc(threadsRef, threadPayload);
        
        const batch = writeBatch(db);
        for (const user of mentionedUsers) {
            if (user.notificationPreferences?.mentions !== false) {
                const notificationRef = doc(collection(db, 'notifications'));
                batch.set(notificationRef, {
                  recipientId: user.uid,
                  actorId: data.author.uid,
                  actorUsername: data.author.username,
                  type: 'mention',
                  threadId: docRef.id,
                  threadContentPreview: data.content.substring(0, 50),
                  read: false,
                  createdAt: timestamp,
                  href: `/foro/${data.forumSlug}/${docRef.id}`
                });
            }
        }
        await batch.commit();
        
        const newThreadData = await getDoc(docRef);
        if(!newThreadData.exists()) return null;

        return serializeThread(newThreadData);

    } catch (error) {
        console.error("Error adding thread:", error);
        return null;
    }
}


// Posts
export async function getPostsByThread(threadId: string, forumSlug?: string): Promise<ForumPost[]> {
  if (!firebaseEnabled || !db) return [];

  try {
    const postsRef = collection(db, 'threads', threadId, 'posts'); // Flat
    const q = query(postsRef, orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    const posts = snapshot.docs.map(serializePost);
    return posts;
  } catch (error) {
    console.error("Error fetching posts:", error);
    return [];
  }
}


export async function addPost(data: Omit<ForumPost, 'id' | 'createdAt' | 'mentions' | 'likes' | 'dislikes' | 'repostedBy'>): Promise<ForumPost | null> {
    if (!firebaseEnabled || !db) {
        console.error("Firebase not configured. Cannot add post.");
        return null;
    }
    try {
        const timestamp = Timestamp.now();
        const { mentions, mentionedUsers } = await processMentions(data.content, data.author.uid);

        const batch = writeBatch(db);

        const postRef = doc(collection(db, 'threads', data.threadId, 'posts'));

        batch.set(postRef, {
            ...data,
            mentions,
            likes: [],
            dislikes: [],
            repostedBy: [],
            createdAt: timestamp,
        });

        const threadRef = doc(db, 'threads', data.threadId);
        batch.update(threadRef, {
            lastActivity: timestamp,
            postCount: increment(1),
            replyAuthors: arrayUnion(data.author.uid),
        });

        for (const user of mentionedUsers) {
            if (user.notificationPreferences?.mentions !== false) {
                const notificationRef = doc(collection(db, 'notifications'));
                batch.set(notificationRef, {
                  recipientId: user.uid,
                  actorId: data.author.uid,
                  actorUsername: data.author.username,
                  type: 'mention',
                  threadId: data.threadId,
                  threadContentPreview: data.content.substring(0, 50),
                  read: false,
                  createdAt: timestamp,
                  href: `/foro/${data.forumSlug}/${data.threadId}`
                });
            }
        }

        await batch.commit();

        const newPostData = await getDoc(postRef);
        if (!newPostData.exists()) return null;
        
        return serializePost(newPostData);

    } catch (error) {
        console.error("Error adding post:", error);
        return null;
    }
}

export async function deletePost(postId: string, threadId: string, actorId: string): Promise<boolean> {
    if (!firebaseEnabled || !db) return false;
    
    try {
        const postRef = doc(db, 'threads', threadId, 'posts', postId);
        const postSnap = await getDoc(postRef);
        if (!postSnap.exists()) return false;

        const postData = postSnap.data();
        const actorProfile = await getUserProfile(actorId);

        const isAuthor = postData.author.uid === actorId;
        const isMod = actorProfile?.role === 'admin' || actorProfile?.role === 'mod';

        if (!isAuthor && !isMod) {
            console.warn(`Permission denied: User ${actorId} cannot delete post ${postId}.`);
            return false;
        }

        const threadRef = doc(db, 'threads', threadId);

        const batch = writeBatch(db);
        batch.delete(postRef);
        batch.update(threadRef, { postCount: increment(-1) });
        await batch.commit();

        return true;
    } catch (error) {
        console.error("Error deleting post:", error);
        return false;
    }
}

export async function deleteThreadWithPosts(threadId: string, actorId: string): Promise<boolean> {
    if (!firebaseEnabled || !db) return false;
    
    try {
        const threadRef = doc(db, 'threads', threadId);
        const threadSnap = await getDoc(threadRef);
        if (!threadSnap.exists()) return false;

        const threadData = threadSnap.data();
        const actorProfile = await getUserProfile(actorId);
        
        const isAuthor = threadData.author.uid === actorId;
        const isMod = actorProfile?.role === 'admin' || actorProfile?.role === 'mod';
        
        if (!isAuthor && !isMod) {
            console.warn(`Permission denied: User ${actorId} cannot delete thread ${threadId}.`);
            return false;
        }

        const batch = writeBatch(db);
        
        batch.delete(threadRef);

        const postsQuery = query(collection(db, 'threads', threadId, 'posts'));
        const postsSnapshot = await getDocs(postsQuery);
        postsSnapshot.forEach(postDoc => {
            batch.delete(postDoc.ref);
        });

        await batch.commit();
        return true;
    } catch (error) {
        console.error("Error deleting thread with posts:", error);
        return false;
    }
}

export async function getThreadsByAuthor(authorId: string): Promise<ForumThread[]> {
    if (!firebaseEnabled || !db) return [];
    try {
        const threadsRef = collection(db, 'threads');
        const q = query(threadsRef, where('author.uid', '==', authorId));
        const snapshot = await getDocs(q);
        const threads = snapshot.docs.map(serializeThread);
        // Sort in code to avoid needing a composite index
        threads.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        return threads;
    } catch (error) {
        console.error(`Error fetching threads for author ${authorId}.`, error);
        return [];
    }
}

export async function getRepliesByAuthor(authorId: string): Promise<ForumPost[]> {
    if (!firebaseEnabled || !db) return [];
    try {
        // This is the most efficient way to get replies without needing a collectionGroup query,
        // which would require a custom Firestore index. This relies on the `replyAuthors`
        // array being populated when a reply is made.
        const threadsRef = collection(db, 'threads');
        const threadsQuery = query(threadsRef, where('replyAuthors', 'array-contains', authorId));
        const threadsSnapshot = await getDocs(threadsQuery);

        if (threadsSnapshot.empty) {
            return [];
        }

        const allReplies: ForumPost[] = [];

        // For each thread the user has replied in, get their specific posts.
        const postPromises = threadsSnapshot.docs.map(async (threadDoc) => {
            const postsRef = collection(db, 'threads', threadDoc.id, 'posts');
            const postsQuery = query(postsRef, where('author.uid', '==', authorId));
            const postsSnapshot = await getDocs(postsQuery);
            
            postsSnapshot.forEach(postDoc => {
                const reply = serializePost(postDoc);
                // Enrich the reply with the forumSlug from its parent thread document.
                reply.forumSlug = threadDoc.data().forumSlug;
                allReplies.push(reply);
            });
        });

        await Promise.all(postPromises);
        
        // Sort all found replies by date, descending
        allReplies.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        
        return allReplies.slice(0, 50); // Return the 50 most recent replies
    } catch (error) {
        console.error(`Error fetching replies for author ${authorId}.`, error);
        return [];
    }
}


export async function getRepostsByAuthor(authorId: string): Promise<ForumThread[]> {
    if (!firebaseEnabled || !db) return [];
    try {
        const threadsRef = collection(db, 'threads');
        const q = query(threadsRef, where('repostedBy', 'array-contains', authorId));
        const snapshot = await getDocs(q);
        const reposts = snapshot.docs.map(serializeThread);
        
        reposts.sort((a, b) => new Date(b.lastActivity).getTime() - new Date(a.lastActivity).getTime());

        return reposts;
    } catch (error) {
        console.error(`Error fetching reposts for author ${authorId}.`, error);
        return [];
    }
}

export async function toggleReaction(threadId: string, userId: string, reactionType: 'like' | 'dislike', actorUsername: string, forumSlug: string) {
    if (!firebaseEnabled || !db) return { success: false, error: 'Database not configured' };
    const threadRef = doc(db, 'threads', threadId);

    try {
        await runTransaction(db, async (transaction) => {
            const threadDoc = await transaction.get(threadRef);
            if (!threadDoc.exists()) throw new Error("Document does not exist!");

            const data = threadDoc.data() as Partial<ForumThread>;
            const likes = data.likes || [];
            const dislikes = data.dislikes || [];
            const hasLiked = likes.includes(userId);
            const hasDisliked = dislikes.includes(userId);

            if (reactionType === 'like') {
                if (hasLiked) {
                    transaction.update(threadRef, { likes: arrayRemove(userId) });
                } else {
                    transaction.update(threadRef, { 
                        likes: arrayUnion(userId),
                        lastActivity: Timestamp.now(),
                    });
                    if (hasDisliked) {
                        transaction.update(threadRef, { dislikes: arrayRemove(userId) });
                    }
                    if (data.author?.uid && data.author.uid !== userId) {
                        const authorProfileDoc = await transaction.get(doc(db, 'users', data.author.uid));
                        if(authorProfileDoc.exists()){
                            const authorProfile = authorProfileDoc.data() as UserDbProfile;
                             if(authorProfile.notificationPreferences?.likes !== false){
                                const notificationRef = doc(collection(db, 'notifications'));
                                transaction.set(notificationRef, {
                                recipientId: data.author.uid,
                                actorId: userId,
                                actorUsername,
                                type: 'like',
                                threadId: threadDoc.id,
                                threadContentPreview: data.content?.substring(0, 50) || '',
                                read: false,
                                createdAt: Timestamp.now(),
                                href: `/foro/${forumSlug}/${threadDoc.id}`
                                });
                            }
                        }
                    }
                }
            } else { // 'dislike'
                if (hasDisliked) {
                    transaction.update(threadRef, { dislikes: arrayRemove(userId) });
                } else {
                    transaction.update(threadRef, { 
                        dislikes: arrayUnion(userId),
                        lastActivity: Timestamp.now(),
                    });
                    if (hasLiked) {
                        transaction.update(threadRef, { likes: arrayRemove(userId) });
                    }
                }
            }
        });
        const updatedDoc = await getDoc(threadRef);
        if (!updatedDoc.exists()) throw new Error("Document disappeared after transaction.");
        const updatedThread = serializeThread(updatedDoc);
        return { success: true, updatedThread };
    } catch (e) {
        console.error("Reaction transaction failed: ", e);
        const message = e instanceof Error ? e.message : "Ocurrió un error desconocido.";
        return { success: false, error: message };
    }
}

export async function toggleRepost(threadId: string, userId: string, actorUsername: string, forumSlug: string) {
    if (!firebaseEnabled || !db) return { success: false, error: 'Database not configured' };
    const threadRef = doc(db, 'threads', threadId);

    try {
        await runTransaction(db, async (transaction) => {
            const threadDoc = await transaction.get(threadRef);
            if (!threadDoc.exists()) throw new Error("Post not found");
            
            const data = threadDoc.data() as Partial<ForumThread>;
            const hasReposted = data.repostedBy?.includes(userId);

            if (hasReposted) {
                transaction.update(threadRef, { repostedBy: arrayRemove(userId) });
            } else {
                transaction.update(threadRef, { 
                    repostedBy: arrayUnion(userId),
                    lastActivity: Timestamp.now(),
                });
                if (data.author?.uid && data.author.uid !== userId) {
                     const authorProfileDoc = await transaction.get(doc(db, 'users', data.author.uid));
                    if(authorProfileDoc.exists()){
                        const authorProfile = authorProfileDoc.data() as UserDbProfile;
                        if(authorProfile.notificationPreferences?.reposts !== false){
                            const notificationRef = doc(collection(db, 'notifications'));
                            transaction.set(notificationRef, {
                                recipientId: data.author.uid,
                                actorId: userId,
                                actorUsername,
                                type: 'repost',
                                threadId: threadDoc.id,
                                threadContentPreview: data.content?.substring(0, 50) || '',
                                read: false,
                                createdAt: Timestamp.now(),
                                href: `/foro/${forumSlug}/${threadDoc.id}`
                            });
                        }
                    }
                }
            }
        });
        const updatedDoc = await getDoc(threadRef);
        if (!updatedDoc.exists()) throw new Error("Document disappeared after transaction.");
        const updatedThread = serializeThread(updatedDoc);
        return { success: true, updatedThread };
    } catch (e) {
        console.error("Repost transaction failed: ", e);
        const message = e instanceof Error ? e.message : "An unknown error occurred.";
        return { success: false, error: message };
    }
}

export async function togglePostReaction(postId: string, threadId: string, userId: string, reactionType: 'like' | 'dislike', actorUsername: string, forumSlug: string) {
    if (!firebaseEnabled || !db) return { success: false, error: 'Database not configured' };
    const postRef = doc(db, 'threads', threadId, 'posts', postId);

    try {
        await runTransaction(db, async (transaction) => {
            const postDoc = await transaction.get(postRef);
            if (!postDoc.exists()) throw new Error("Post does not exist!");

            const data = postDoc.data() as Partial<ForumPost>;
            const likes = data.likes || [];
            const dislikes = data.dislikes || [];
            const hasLiked = likes.includes(userId);
            const hasDisliked = dislikes.includes(userId);

            if (reactionType === 'like') {
                if (hasLiked) {
                    transaction.update(postRef, { likes: arrayRemove(userId) });
                } else {
                    transaction.update(postRef, { likes: arrayUnion(userId) });
                    if (hasDisliked) {
                        transaction.update(postRef, { dislikes: arrayRemove(userId) });
                    }
                    if (data.author?.uid && data.author.uid !== userId) {
                        const authorProfileDoc = await transaction.get(doc(db, 'users', data.author.uid));
                        if(authorProfileDoc.exists()){
                            const authorProfile = authorProfileDoc.data() as UserDbProfile;
                             if(authorProfile.notificationPreferences?.likes !== false){
                                const notificationRef = doc(collection(db, 'notifications'));
                                transaction.set(notificationRef, {
                                    recipientId: data.author.uid,
                                    actorId: userId,
                                    actorUsername,
                                    type: 'like',
                                    threadId: threadId,
                                    threadContentPreview: data.content?.substring(0, 50) || '',
                                    read: false,
                                    createdAt: Timestamp.now(),
                                    href: `/foro/${forumSlug}/${threadId}`
                                });
                            }
                        }
                    }
                }
            } else { // 'dislike'
                if (hasDisliked) {
                    transaction.update(postRef, { dislikes: arrayRemove(userId) });
                } else {
                    transaction.update(postRef, { dislikes: arrayUnion(userId) });
                    if (hasLiked) {
                        transaction.update(postRef, { likes: arrayRemove(userId) });
                    }
                }
            }
        });
        const updatedDoc = await getDoc(postRef);
        if (!updatedDoc.exists()) throw new Error("Document disappeared after transaction.");
        const updatedPost = serializePost(updatedDoc);
        return { success: true, updatedPost };
    } catch (e) {
        console.error("Post reaction transaction failed: ", e);
        const message = e instanceof Error ? e.message : "An unknown error occurred.";
        return { success: false, error: message };
    }
}

export async function togglePostRepost(postId: string, threadId: string, userId: string, actorUsername: string, forumSlug: string) {
    if (!firebaseEnabled || !db) return { success: false, error: 'Database not configured' };
    const postRef = doc(db, 'threads', threadId, 'posts', postId);

    try {
        await runTransaction(db, async (transaction) => {
            const postDoc = await transaction.get(postRef);
            if (!postDoc.exists()) throw new Error("Post not found");
            
            const data = postDoc.data() as Partial<ForumPost>;
            const hasReposted = data.repostedBy?.includes(userId);

            if (hasReposted) {
                transaction.update(postRef, { repostedBy: arrayRemove(userId) });
            } else {
                transaction.update(postRef, { 
                    repostedBy: arrayUnion(userId),
                });
                if (data.author?.uid && data.author.uid !== userId) {
                     const authorProfileDoc = await transaction.get(doc(db, 'users', data.author.uid));
                    if(authorProfileDoc.exists()){
                        const authorProfile = authorProfileDoc.data() as UserDbProfile;
                        if(authorProfile.notificationPreferences?.reposts !== false){
                            const notificationRef = doc(collection(db, 'notifications'));
                            transaction.set(notificationRef, {
                                recipientId: data.author.uid,
                                actorId: userId,
                                actorUsername,
                                type: 'repost',
                                threadId: threadId,
                                threadContentPreview: data.content?.substring(0, 50) || '',
                                read: false,
                                createdAt: Timestamp.now(),
                                href: `/foro/${forumSlug}/${threadId}`
                            });
                        }
                    }
                }
            }
        });
        const updatedDoc = await getDoc(postRef);
        if (!updatedDoc.exists()) throw new Error("Document disappeared after transaction.");
        const updatedPost = serializePost(updatedDoc);
        return { success: true, updatedPost };
    } catch (e) {
        console.error("Repost post transaction failed: ", e);
        const message = e instanceof Error ? e.message : "An unknown error occurred.";
        return { success: false, error: message };
    }
}


export async function getAllThreads(): Promise<ForumThread[]> {
  if (!firebaseEnabled || !db) return [];
  try {
    const threadsRef = collection(db, 'threads');
    const q = query(threadsRef, orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(serializeThread);
  } catch (error) {
    console.error("Error fetching all threads:", error);
    return [];
  }
}

export async function togglePinStatus(threadId: string, actorId: string): Promise<{ success: boolean; updatedThread?: ForumThread | null, error?: string }> {
    if (!firebaseEnabled || !db) return { success: false, error: 'Database not configured' };
    
    const actorProfile = await getUserProfile(actorId);
    if (!actorProfile || (actorProfile.role !== 'admin' && actorProfile.role !== 'mod')) {
        return { success: false, error: 'Permission denied.' };
    }

    const threadRef = doc(db, 'threads', threadId);
    try {
        const threadSnap = await getDoc(threadRef);
        if (!threadSnap.exists()) return { success: false, error: 'Thread not found.' };

        const currentPinStatus = threadSnap.data().isPinned || false;
        await updateDoc(threadRef, { isPinned: !currentPinStatus });

        const updatedDoc = await getDoc(threadRef);
        if (!updatedDoc.exists()) throw new Error("Document disappeared after transaction.");
        
        const updatedThread = serializeThread(updatedDoc);
        return { success: true, updatedThread };
    } catch (e) {
        const message = e instanceof Error ? e.message : "An unknown error occurred.";
        return { success: false, error: message };
    }
}
