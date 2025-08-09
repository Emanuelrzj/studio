import { db, firebaseEnabled } from './firebase';
import { collection, getDocs, query } from 'firebase/firestore';
import type { Ad } from './types';
import { mockAds } from './mock-data';

export async function getAds(): Promise<Ad[]> {
  if (!firebaseEnabled || !db) {
    return Promise.resolve(mockAds);
  }
  try {
    const adsCollection = collection(db, "ads");
    const q = query(adsCollection);
    const querySnapshot = await getDocs(q);
    const ads: Ad[] = [];
    querySnapshot.forEach((doc) => {
      ads.push({ id: doc.id, ...doc.data() } as Ad);
    });
    return ads;
  } catch (error) {
    console.error("Error fetching ads, falling back to mock data: ", error);
    return mockAds;
  }
}
