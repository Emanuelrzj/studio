'use server';

import { db, firebaseEnabled } from './firebase';
import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import type { Suggestion } from './types';

export async function getSuggestions(): Promise<Suggestion[]> {
  if (!firebaseEnabled || !db) {
    return [];
  }
  try {
    const suggestionsCollection = collection(db, "suggestions");
    const q = query(suggestionsCollection, orderBy("createdAt", "desc"));
    const querySnapshot = await getDocs(q);
    const suggestions: Suggestion[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      suggestions.push({ 
          id: doc.id,
          ...data,
          createdAt: data.createdAt.toDate().toISOString(),
        } as Suggestion);
    });
    return suggestions;
  } catch (error) {
    console.error("Error fetching suggestions: ", error);
    return [];
  }
}
