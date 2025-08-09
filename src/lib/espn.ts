
'use server';
import type { SportEvent, TeamStats } from './types';
import { format } from 'date-fns';

// Tipos simplificados para la respuesta de la API de ESPN
interface EspnEvent {
  id: string;
  date: string;
  name: string;
  shortName: string;
  competitions: {
    competitors: {
      team?: { // team can be optional for sports like F1
        displayName: string;
        logo: string;
      };
      athlete?: { // athlete can be present for sports like F1
        displayName: string;
        headshot: string;
      }
      homeAway: 'home' | 'away';
      score?: string;
      statistics?: {
        name: string;
        label: string;
        displayValue: string;
      }[];
    }[];
    status?: {
      type: {
        name: 'STATUS_SCHEDULED' | 'STATUS_IN_PROGRESS' | 'STATUS_FINAL' | 'STATUS_POSTPONED' | 'STATUS_CANCELED';
        description: string;
      };
    };
  }[];
  status: {
    type: {
        name: 'STATUS_SCHEDULED' | 'STATUS_IN_PROGRESS' | 'STATUS_FINAL' | 'STATUS_POSTPONED' | 'STATUS_CANCELED';
        description: string;
    };
  };
}

const transformEspnEvent = (event: EspnEvent, category: string): SportEvent | null => {
  // Asegurarse de que hay competidores y una competición
  if (!event.competitions || !event.competitions[0] || !event.competitions[0].competitors) {
    return null;
  }
  
  const competition = event.competitions[0];
  const competitors = competition.competitors;

  // Helper functions to safely get competitor info
  const getCompetitorName = (c: any) => c.team?.displayName || c.athlete?.displayName || '';
  const getCompetitorLogo = (c: any) => c.team?.logo || c.athlete?.headshot;

  const homeTeam = competitors.find(c => c.homeAway === 'home');
  const awayTeam = competitors.find(c => c.homeAway === 'away');
  
  // Use a more robust way to get a thumbnail
  let thumbnailUrl = 'https://placehold.co/600x400.png';
  if (homeTeam && getCompetitorLogo(homeTeam)) {
    thumbnailUrl = getCompetitorLogo(homeTeam);
  } else if (awayTeam && getCompetitorLogo(awayTeam)) {
    thumbnailUrl = getCompetitorLogo(awayTeam);
  } else if (competitors.length > 0 && getCompetitorLogo(competitors[0])) {
    thumbnailUrl = getCompetitorLogo(competitors[0]);
  }

  const statusDescription = competition.status?.type?.description || event.status.type.description;

  // Extraer el marcador
  let score: string | undefined = undefined;
  if (homeTeam?.score && awayTeam?.score) {
    score = `${homeTeam.score} - ${awayTeam.score}`;
  } else if (competitors.length === 2 && (competitors[0].score || competitors[1].score)) {
    score = `${competitors[0].score || '0'} - ${competitors[1].score || '0'}`;
  }

  // Extraer estadísticas detalladas
  const teamStats: TeamStats[] = competitors.map(c => ({
    name: getCompetitorName(c),
    logo: getCompetitorLogo(c),
    stats: (c.statistics || []).map(s => ({
        name: s.label,
        value: s.displayValue
    })).filter(s => s.name && s.value) // Filtrar stats sin nombre o valor
  })).filter(ts => ts.name); // Filter out competitors with no name

  return {
    id: event.id,
    title: event.shortName,
    description: statusDescription,
    score,
    dateTime: event.date,
    category: category,
    thumbnailUrl: thumbnailUrl,
    isMulticam: false,
    cameras: [{ name: 'Principal', url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4' }],
    teamStats: teamStats.some(ts => ts.stats.length > 0) ? teamStats : undefined,
    source: 'api',
    twitchChannel: undefined,
  };
};

export async function fetchEventsFromEspn(sport: string, league: string, category: string, dates: string): Promise<SportEvent[]> {
  try {
    const todayStr = format(new Date(), 'yyyyMMdd');
    
    // Check if the date range includes today or a future date.
    const lastDateStr = dates.length > 8 ? dates.split('-')[1] : dates;
    const rangeIncludesFuture = lastDateStr >= todayStr;
    
    // Revalidate frequently for ranges including today/future, less for past-only ranges.
    const revalidateInSeconds = rangeIncludesFuture ? 60 : 86400; // 1 minute for current/future, 24 hours for past

    const leaguePath = league ? `/${league}` : '';
    const url = `https://site.api.espn.com/apis/site/v2/sports/${sport}${leaguePath}/scoreboard?limit=100&dates=${dates}`;
    
    const response = await fetch(url, { next: { revalidate: revalidateInSeconds } });
    if (!response.ok) {
      // No lanzar error, solo registrarlo y devolver array vacío para no romper la página
      console.warn(`Could not fetch ESPN data for ${sport}/${league} on ${dates}: ${response.statusText}`);
      return [];
    }

    const data = await response.json();
    const espnEvents: EspnEvent[] = data.events || [];
    
    // Transformar y filtrar eventos nulos
    return espnEvents.map(event => transformEspnEvent(event, category)).filter(event => event !== null) as SportEvent[];
  } catch (error) {
    console.error(`Error processing ESPN data for ${sport}/${league}:`, error);
    return [];
  }
}
