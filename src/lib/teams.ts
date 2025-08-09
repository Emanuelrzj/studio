import { db, firebaseEnabled } from './firebase';
import { collection, getDocs, query, orderBy, where, limit } from 'firebase/firestore';

export interface Forum {
  id?: string;
  name: string;
  slug: string;
  category: string;
}

const staticForums: Forum[] = [
  // --- General ---
  { name: 'General', slug: 'general', category: 'Discusión General' },

  // --- FÚTBOL ---
  // Argentina
  { name: 'River Plate', slug: 'river-plate', category: 'Fútbol' },
  { name: 'Boca Juniors', slug: 'boca-juniors', category: 'Fútbol' },
  { name: 'Independiente', slug: 'independiente', category: 'Fútbol' },
  { name: 'Racing Club', slug: 'racing-club', category: 'Fútbol' },
  { name: 'San Lorenzo', slug: 'san-lorenzo', category: 'Fútbol' },
  { name: 'Estudiantes de La Plata', slug: 'estudiantes-lp', category: 'Fútbol' },
  { name: 'Vélez Sarsfield', slug: 'velez-sarsfield', category: 'Fútbol' },
  // España
  { name: 'Real Madrid', slug: 'real-madrid', category: 'Fútbol' },
  { name: 'FC Barcelona', slug: 'fc-barcelona', category: 'Fútbol' },
  { name: 'Atlético de Madrid', slug: 'atletico-madrid', category: 'Fútbol' },
  { name: 'Sevilla FC', slug: 'sevilla-fc', category: 'Fútbol' },
  { name: 'Valencia CF', slug: 'valencia-cf', category: 'Fútbol' },
  { name: 'Real Betis', slug: 'real-betis', category: 'Fútbol' },
  // Inglaterra
  { name: 'Manchester United', slug: 'manchester-united', category: 'Fútbol' },
  { name: 'Liverpool FC', slug: 'liverpool-fc', category: 'Fútbol' },
  { name: 'Manchester City', slug: 'manchester-city', category: 'Fútbol' },
  { name: 'Chelsea FC', slug: 'chelsea-fc', category: 'Fútbol' },
  { name: 'Arsenal FC', slug: 'arsenal-fc', category: 'Fútbol' },
  { name: 'Tottenham Hotspur', slug: 'tottenham-hotspur', category: 'Fútbol' },
  // Italia
  { name: 'Juventus', slug: 'juventus', category: 'Fútbol' },
  { name: 'AC Milan', slug: 'ac-milan', category: 'Fútbol' },
  { name: 'Inter Milan', slug: 'inter-milan', category: 'Fútbol' },
  { name: 'AS Roma', slug: 'as-roma', category: 'Fútbol' },
  { name: 'Napoli', slug: 'napoli', category: 'Fútbol' },
  // Alemania
  { name: 'Bayern Munich', slug: 'bayern-munich', category: 'Fútbol' },
  { name: 'Borussia Dortmund', slug: 'borussia-dortmund', category: 'Fútbol' },
  { name: 'RB Leipzig', slug: 'rb-leipzig', category: 'Fútbol' },

  // --- FÓRMULA 1 ---
  // Pilotos
  { name: 'Max Verstappen', slug: 'max-verstappen', category: 'Fórmula 1' },
  { name: 'Sergio Pérez', slug: 'sergio-perez', category: 'Fórmula 1' },
  { name: 'Charles Leclerc', slug: 'charles-leclerc', category: 'Fórmula 1' },
  { name: 'Carlos Sainz Jr.', slug: 'carlos-sainz-jr', category: 'Fórmula 1' },
  { name: 'Lando Norris', slug: 'lando-norris', category: 'Fórmula 1' },
  { name: 'Oscar Piastri', slug: 'oscar-piastri', category: 'Fórmula 1' },
  { name: 'Lewis Hamilton', slug: 'lewis-hamilton', category: 'Fórmula 1' },
  { name: 'George Russell', slug: 'george-russell', category: 'Fórmula 1' },
  { name: 'Fernando Alonso', slug: 'fernando-alonso', category: 'Fórmula 1' },
  { name: 'Lance Stroll', slug: 'lance-stroll', category: 'Fórmula 1' },
  { name: 'Esteban Ocon', slug: 'esteban-ocon', category: 'Fórmula 1' },
  { name: 'Pierre Gasly', slug: 'pierre-gasly', category: 'Fórmula 1' },
  { name: 'Yuki Tsunoda', slug: 'yuki-tsunoda', category: 'Fórmula 1' },
  { name: 'Daniel Ricciardo', slug: 'daniel-ricciardo', category: 'Fórmula 1' },
  { name: 'Valtteri Bottas', slug: 'valtteri-bottas', category: 'Fórmula 1' },
  { name: 'Zhou Guanyu', slug: 'zhou-guanyu', category: 'Fórmula 1' },
  { name: 'Kevin Magnussen', slug: 'kevin-magnussen', category: 'Fórmula 1' },
  { name: 'Nico Hülkenberg', slug: 'nico-hulkenberg', category: 'Fórmula 1' },
  { name: 'Alexander Albon', slug: 'alexander-albon', category: 'Fórmula 1' },
  { name: 'Franco Colapinto', slug: 'franco-colapinto', category: 'Fórmula 1' },
  
  // --- BÁSQUET (NBA) ---
  // Conferencia Este
  { name: 'Boston Celtics', slug: 'boston-celtics', category: 'Básquet' },
  { name: 'Brooklyn Nets', slug: 'brooklyn-nets', category: 'Básquet' },
  { name: 'New York Knicks', slug: 'new-york-knicks', category: 'Básquet' },
  { name: 'Philadelphia 76ers', slug: 'philadelphia-76ers', category: 'Básquet' },
  { name: 'Toronto Raptors', slug: 'toronto-raptors', category: 'Básquet' },
  { name: 'Chicago Bulls', slug: 'chicago-bulls', category: 'Básquet' },
  { name: 'Cleveland Cavaliers', slug: 'cleveland-cavaliers', category: 'Básquet' },
  { name: 'Detroit Pistons', slug: 'detroit-pistons', category: 'Básquet' },
  { name: 'Indiana Pacers', slug: 'indiana-pacers', category: 'Básquet' },
  { name: 'Milwaukee Bucks', slug: 'milwaukee-bucks', category: 'Básquet' },
  { name: 'Atlanta Hawks', slug: 'atlanta-hawks', category: 'Básquet' },
  { name: 'Charlotte Hornets', slug: 'charlotte-hornets', category: 'Básquet' },
  { name: 'Miami Heat', slug: 'miami-heat', category: 'Básquet' },
  { name: 'Orlando Magic', slug: 'orlando-magic', category: 'Básquet' },
  { name: 'Washington Wizards', slug: 'washington-wizards', category: 'Básquet' },
  // Conferencia Oeste
  { name: 'Denver Nuggets', slug: 'denver-nuggets', category: 'Básquet' },
  { name: 'Minnesota Timberwolves', slug: 'minnesota-timberwolves', category: 'Básquet' },
  { name: 'Oklahoma City Thunder', slug: 'oklahoma-city-thunder', category: 'Básquet' },
  { name: 'Portland Trail Blazers', slug: 'portland-trail-blazers', category: 'Básquet' },
  { name: 'Utah Jazz', slug: 'utah-jazz', category: 'Básquet' },
  { name: 'Golden State Warriors', slug: 'golden-state-warriors', category: 'Básquet' },
  { name: 'LA Clippers', slug: 'la-clippers', category: 'Básquet' },
  { name: 'Los Angeles Lakers', slug: 'los-angeles-lakers', category: 'Básquet' },
  { name: 'Phoenix Suns', slug: 'phoenix-suns', category: 'Básquet' },
  { name: 'Sacramento Kings', slug: 'sacramento-kings', category: 'Básquet' },
  { name: 'Dallas Mavericks', slug: 'dallas-mavericks', category: 'Básquet' },
  { name: 'Houston Rockets', slug: 'houston-rockets', category: 'Básquet' },
  { name: 'Memphis Grizzlies', slug: 'memphis-grizzlies', category: 'Básquet' },
  { name: 'New Orleans Pelicans', slug: 'new-orleans-pelicans', category: 'Básquet' },
  { name: 'San Antonio Spurs', slug: 'san-antonio-spurs', category: 'Básquet' },
];

export async function getForums(): Promise<Forum[]> {
  if (!firebaseEnabled || !db) {
    return Promise.resolve(staticForums);
  }
  try {
    const forumsCollection = collection(db, "forums");
    const q = query(forumsCollection);
    const querySnapshot = await getDocs(q);
    
    if (querySnapshot.empty) {
        console.log("No forums found in Firestore, using static forums as fallback.");
        return staticForums;
    }
    
    const forumsFromDb = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Forum));

    forumsFromDb.sort((a, b) => {
        if (a.category < b.category) return -1;
        if (a.category > b.category) return 1;
        if (a.name < b.name) return -1;
        if (a.name > b.name) return 1;
        return 0;
    });

    return forumsFromDb;

  } catch (error) {
    console.error("Error fetching forums from Firestore, using static data: ", error);
    return staticForums;
  }
}

export async function getForumBySlug(slug: string): Promise<Forum | null> {
    if (!firebaseEnabled || !db) {
        return staticForums.find(forum => forum.slug === slug) || null;
    }
    try {
        const forumsRef = collection(db, 'forums');
        const q = query(forumsRef, where("slug", "==", slug), limit(1));
        const snapshot = await getDocs(q);
        if (snapshot.empty) {
            // Fallback to static if not found in DB
            return staticForums.find(forum => forum.slug === slug) || null;
        }
        return { id: snapshot.docs[0].id, ...snapshot.docs[0].data() } as Forum;
    } catch (error) {
        console.error(`Error fetching forum by slug ${slug}, falling back to static:`, error);
        return staticForums.find(forum => forum.slug === slug) || null;
    }
}
