import { db, firebaseEnabled } from './firebase';
import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import { defaultCategories } from './types';

export interface CategoryData {
  id: string;
  name: string;
}

export async function getCategories(): Promise<CategoryData[]> {
  if (!firebaseEnabled || !db) {
    return Promise.resolve(defaultCategories.map(name => ({ id: name.toLowerCase().replace(/\s/g, '-'), name })));
  }
  try {
    const categoriesCollection = collection(db, "categories");
    const q = query(categoriesCollection, orderBy("name"));
    const querySnapshot = await getDocs(q);
    const categories: CategoryData[] = [];
    querySnapshot.forEach((doc) => {
      categories.push({ id: doc.id, ...(doc.data() as { name: string }) });
    });
    
    if (categories.length === 0) {
      console.log("No categories found in Firestore, using default categories.");
      return defaultCategories.map(name => ({ id: name.toLowerCase().replace(/\s/g, '-'), name }));
    }

    return categories;
  } catch (error) {
    console.error("Error fetching categories, falling back to default data: ", error);
    return defaultCategories.map(name => ({ id: name.toLowerCase().replace(/\s/g, '-'), name }));
  }
}
