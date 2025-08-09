import { db, firebaseEnabled } from './firebase';
import { collection, getDocs, doc, getDoc, query, orderBy } from 'firebase/firestore';
import type { SportEvent } from './types';
import { mockEvents } from './mock-data';
import { fetchEventsFromEspn } from './espn';
import { format, subDays, addDays } from 'date-fns';

export async function getManualEvents(): Promise<SportEvent[]> {
  if (!firebaseEnabled || !db) {
    return Promise.resolve(mockEvents.map(e => ({ ...e, source: 'manual' })));
  }
  try {
    const eventsCollection = collection(db, "events");
    const q = query(eventsCollection, orderBy("dateTime", "desc"));
    const querySnapshot = await getDocs(q);
    const events: SportEvent[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      if (data && data.dateTime) {
        // Handle both Timestamp objects from Firestore and ISO strings.
        const dateTimeString = typeof data.dateTime.toDate === 'function' 
          ? data.dateTime.toDate().toISOString() 
          : data.dateTime;
        
        const endDateTimeString = data.endDateTime 
            ? (typeof data.endDateTime.toDate === 'function' 
                ? data.endDateTime.toDate().toISOString() 
                : data.endDateTime)
            : null;

        events.push({ 
          id: doc.id,
          ...data, 
          source: 'manual',
          dateTime: dateTimeString,
          endDateTime: endDateTimeString,
        } as SportEvent);
      }
    });
    return events;
  } catch (error) {
    console.error("Error fetching manual events from Firestore, falling back to mock data: ", error);
    return mockEvents.map(e => ({ ...e, source: 'manual' }));
  }
}

async function fetchAllEvents(): Promise<SportEvent[]> {
  // Reduced the number of sources to improve stability and prevent network errors.
  const sources = [
    { sport: 'soccer', league: 'arg.1', category: 'Fútbol' }, // Argentine Primera División
    { sport: 'soccer', league: 'uefa.champions', category: 'Fútbol' }, // UEFA Champions League
    { sport: 'basketball', league: 'nba', category: 'Básquet' },
    { sport: 'racing', league: 'f1', category: 'Fórmula 1' },
  ];
  
  const today = new Date();
  const startDate = format(subDays(today, 3), 'yyyyMMdd');
  const endDate = format(addDays(today, 3), 'yyyyMMdd');
  const dateRange = `${startDate}-${endDate}`;

  const apiPromises = sources.map(source => 
    fetchEventsFromEspn(source.sport, source.league, source.category, dateRange)
  );
  
  const manualEventsPromise = getManualEvents();

  const [apiResults, manualEvents] = await Promise.all([
      Promise.allSettled(apiPromises),
      manualEventsPromise
  ]);

  const allEspnEvents = apiResults
    .filter((result): result is PromiseFulfilledResult<SportEvent[]> => {
      if (result.status === 'rejected') {
        console.error("A source from ESPN API failed to fetch:", result.reason);
        return false;
      }
      return true;
    })
    .flatMap(result => result.value);
  
  const uniqueEventsMap = new Map<string, SportEvent>();
  [...allEspnEvents, ...manualEvents].forEach(event => {
      if (!event.id) return;
      uniqueEventsMap.set(event.id, event);
  });

  const allEvents = Array.from(uniqueEventsMap.values());
  
  return allEvents.sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime());
}


export async function getEvents(): Promise<SportEvent[]> {
  const allEvents = await fetchAllEvents();
  const publicEvents = allEvents.filter(event => !event.isPrivate);
  return publicEvents;
}

export async function getAdminEvents(): Promise<SportEvent[]> {
  return fetchAllEvents();
}

export async function getEventById(id: string): Promise<SportEvent | null> {
  const allEvents = await getEvents();
  const event = allEvents.find(event => event.id === id) || null;
  return event;
}
