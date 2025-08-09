'use server';

import { db, firebaseEnabled } from './firebase';
import { 
  collection, 
  getDocs, 
  query, 
  orderBy 
} from 'firebase/firestore';
import type { Report } from './types';

export async function getReports(): Promise<Report[]> {
  if (!firebaseEnabled || !db) return [];
  
  try {
    const reportsRef = collection(db, 'reports');
    const q = query(reportsRef, orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    const reports = snapshot.docs.map(doc => {
        const data = doc.data();
        return { 
          id: doc.id,
          ...data,
          createdAt: data.createdAt.toDate().toISOString(),
        } as Report;
    });

    return reports;

  } catch (error) {
    console.error("Error fetching reports:", error);
    return [];
  }
}
