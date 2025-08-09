
import { getAdminEvents } from '@/lib/events';
import { getCategories } from '@/lib/categories';
import { getAds } from '@/lib/ads';
import { getAllThreads } from '@/lib/forum';
import { getReports } from '@/lib/reports';
import { getAllUsers } from '@/lib/users';
import { getSuggestions } from '@/lib/suggestions';
import { firebaseEnabled } from '@/lib/firebase';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Terminal } from 'lucide-react';
import { getCommunityEvents } from '@/lib/community';
import { getForums } from '@/lib/teams';
import { getAllAnnouncements } from '@/lib/announcements';
import type { UserDbProfile } from '@/lib/types';
import DashboardClient from '@/components/admin/dashboard-client';
import { Separator } from '@/components/ui/separator';
import { isPast, addHours, differenceInHours, parseISO } from 'date-fns';

export default async function AdminDashboardPage() {
  const [rawAllEvents, categoriesData, ads, allThreads, reports, allUsers, suggestions, communityEvents, allAnnouncements, allForums] = await Promise.all([
    getAdminEvents(),
    getCategories(),
    getAds(),
    getAllThreads(),
    getReports(),
    getAllUsers(),
    getSuggestions(),
    getCommunityEvents(),
    getAllAnnouncements(),
    getForums(),
  ]);

  // Filter out events that ended more than 10 hours ago
  const now = new Date();
  const allEvents = rawAllEvents.filter(event => {
    if (!event.dateTime) return true; // Keep events without a date so they can be fixed
    try {
        const eventEnd = event.endDateTime 
            ? parseISO(event.endDateTime) 
            : addHours(parseISO(event.dateTime), 2); // Assume 2h duration if no end time

        if (isPast(eventEnd) && differenceInHours(now, eventEnd) > 10) {
            return false;
        }
        return true;
    } catch (e) {
        // Keep events with invalid dates so they can be seen and fixed in the admin panel
        return true;
    }
  });


  // --- STATS CALCULATIONS ---
  const totalEvents = allEvents.length;
  const upcomingEvents = allEvents.filter(e => new Date(e.dateTime) > new Date()).length;
  const totalCategories = categoriesData.length;
  const eventsByCategory = categoriesData
    .map(category => ({
      name: category.name,
      value: allEvents.filter(event => event.category === category.name).length,
    }))
    .filter(c => c.value > 0);
  
  const userPostCounts = allThreads.reduce((acc, thread) => {
    acc[thread.author.uid] = (acc[thread.author.uid] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const activeUsers = Object.entries(userPostCounts)
    .sort(([, countA], [, countB]) => countB - countA)
    .slice(0, 5)
    .map(([uid, count]) => {
      const user = allUsers.find(u => u.uid === uid);
      return {
        name: user?.username || 'Desconocido',
        value: count,
      };
    });

  const forumPostCounts = allThreads.reduce((acc, thread) => {
    acc[thread.forumSlug] = (acc[thread.forumSlug] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const activeForums = Object.entries(forumPostCounts)
    .sort(([, countA], [, countB]) => countB - countA)
    .slice(0, 5)
    .map(([slug, count]) => {
      const forum = allForums.find(f => f.slug === slug);
      return {
        name: forum?.name || slug,
        value: count,
      };
    });

  const postingActivityByHour = Array(24).fill(0).map((_, i) => ({
    hour: `${i.toString().padStart(2, '0')}:00`,
    posts: 0,
  }));

  allThreads.forEach(thread => {
    try {
      const hour = new Date(thread.createdAt).getHours();
      if(hour >= 0 && hour <= 23){
         postingActivityByHour[hour].posts += 1;
      }
    } catch (e) {
      // Ignore invalid dates
    }
  });

  const usersWithStats: UserDbProfile[] = allUsers.map(user => {
    const userThreads = allThreads.filter(t => t.author.uid === user.uid);
    const lastActivity = userThreads.length > 0 
      ? userThreads.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0].createdAt
      : null;

    return {
      ...user,
      threadCount: userThreads.length,
      reportsMadeCount: reports.filter(r => r.reporterId === user.uid).length,
      reportsReceivedCount: reports.filter(r => r.threadAuthorId === user.uid).length,
      lastActivity: lastActivity,
    };
  });

  const stats = {
    totalEvents,
    upcomingEvents,
    totalCategories,
    eventsByCategory,
    activeUsers,
    activeForums,
    postingActivity: postingActivityByHour,
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Panel de Administración</h1>
        <p className="text-muted-foreground mt-2">
          Aquí puedes gestionar el contenido del sitio. 
          {firebaseEnabled ? " Los cambios se guardarán en la base de datos." : " Los cambios no se guardarán porque la base de datos no está configurada."}
        </p>
        {!firebaseEnabled && (
          <Alert variant="destructive" className="mt-6">
            <Terminal className="h-4 w-4" />
            <AlertTitle>¡Atención!</AlertTitle>
            <AlertDescription>
              La conexión con la base de datos (Firebase) no está configurada. Para habilitarla,
              debes añadir tus credenciales en un archivo `.env.local` en la raíz del proyecto. Mientras tanto, los datos mostrados son de prueba y los cambios no se guardarán.
            </AlertDescription>
          </Alert>
        )}
      </div>

      <Separator />

      <DashboardClient
        allEvents={allEvents}
        categoriesData={categoriesData}
        ads={ads}
        allThreads={allThreads}
        reports={reports}
        allUsers={usersWithStats}
        suggestions={suggestions}
        communityEvents={communityEvents}
        allAnnouncements={allAnnouncements}
        allForums={allForums}
        stats={stats}
      />
    </div>
  );
}
