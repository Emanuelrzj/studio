'use client';

import * as React from 'react';
import type { SportEvent } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { BarChart3, Calendar, FileText } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';

interface StatsPageClientProps {
  event: SportEvent;
}

export default function StatsPageClient({ event }: StatsPageClientProps) {
  const formattedDate = format(parseISO(event.dateTime), "eeee d 'de' MMMM, yyyy", { locale: es });
  const { teamStats } = event;
  
  const hasDetailedStats = teamStats && teamStats.length > 0 && teamStats.some(t => t.stats && t.stats.length > 0);
  const team1 = teamStats?.[0];
  const team2 = teamStats?.[1];

  const statNames = React.useMemo(() => {
    if (!hasDetailedStats) return [];
    const allStatNames = new Set<string>();
    teamStats.forEach(team => {
      team.stats?.forEach(stat => {
        allStatNames.add(stat.name);
      });
    });
    return Array.from(allStatNames);
  }, [teamStats, hasDetailedStats]);


  return (
    <div className="container mx-auto py-10 space-y-8 max-w-4xl">
        <header className="text-center space-y-2">
            <h1 className="text-4xl md:text-5xl font-headline font-bold tracking-tighter">
            Estadísticas del Partido
            </h1>
            <p className="text-lg text-muted-foreground">
                {event.title}
            </p>
        </header>
        
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center justify-between flex-wrap gap-2">
                    <span>{event.title}</span>
                    {event.score && (
                        <span className="text-primary text-2xl font-bold">{event.score}</span>
                    )}
                </CardTitle>
                <CardDescription className="flex items-center flex-wrap gap-x-4 gap-y-1 pt-1">
                    <span className='flex items-center gap-1.5'><Calendar className="h-4 w-4" /> {formattedDate}</span>
                    <span className='flex items-center gap-1.5'><FileText className="h-4 w-4" /> {event.description}</span>
                </CardDescription>
            </CardHeader>
        </Card>
        
        {hasDetailedStats ? (
             <Card>
                <CardHeader>
                    <CardTitle>Estadísticas del Partido</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="text-left font-semibold">Estadística</TableHead>
                                {team1 && <TableHead className="text-center font-semibold w-[35%]">{team1.name}</TableHead>}
                                {team2 && <TableHead className="text-center font-semibold w-[35%]">{team2.name}</TableHead>}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {statNames.map((statName) => {
                                const team1Stat = team1?.stats.find(s => s.name === statName);
                                const team2Stat = team2?.stats.find(s => s.name === statName);
                                return (
                                    <TableRow key={statName}>
                                        <TableCell className="font-medium text-left">{statName}</TableCell>
                                        {team1 && <TableCell className="text-center font-bold text-lg">{team1Stat?.value || '-'}</TableCell>}
                                        {team2 && <TableCell className="text-center font-bold text-lg">{team2Stat?.value || '-'}</TableCell>}
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        ) : (
            <Card>
                <CardHeader>
                    <CardTitle>Estadísticas Detalladas</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col items-center justify-center p-10 text-center border-2 border-dashed rounded-lg">
                        <BarChart3 className="h-12 w-12 text-muted-foreground mb-4" />
                        <p className="text-muted-foreground">Las estadísticas detalladas para este evento no están disponibles.</p>
                    </div>
                </CardContent>
            </Card>
        )}
    </div>
  );
}
