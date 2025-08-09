'use client';

import * as React from 'react';
import type { SportEvent, Ad, ForumThread, Report, UserDbProfile, Suggestion, CommunityEvent, Announcement } from '@/lib/types';
import type { CategoryData } from '@/lib/categories';
import type { Forum } from '@/lib/teams';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import {
  BarChart2,
  Calendar,
  MessageSquare,
  Megaphone,
  Tags,
  ShieldAlert,
  Users,
  Lightbulb,
  Users2,
  Bell,
  Eye,
} from 'lucide-react';
import { isToday, parseISO } from 'date-fns';
import { useRouter } from 'next/navigation';

import AdminStats from '@/components/admin/admin-stats';
import EventManagement from '@/components/admin/event-management';
import CommunityEventManagement from '@/components/admin/community-event-management';
import ForumManagement from '@/components/admin/forum-management';
import ReportManagement from '@/components/admin/report-management';
import UserManagement from '@/components/admin/user-management';
import SuggestionManagement from '@/components/admin/suggestion-management';
import AnnouncementManagement from '@/components/admin/announcement-management';
import AdManagement from '@/components/admin/ad-management';
import CategoryManagement from '@/components/admin/category-management';
import EventCarousel from '@/components/event-carousel';

// Props interface for all the data passed from the server component
interface DashboardClientProps {
  allEvents: SportEvent[];
  categoriesData: CategoryData[];
  ads: Ad[];
  allThreads: ForumThread[];
  reports: Report[];
  allUsers: UserDbProfile[];
  suggestions: Suggestion[];
  communityEvents: CommunityEvent[];
  allAnnouncements: Announcement[];
  allForums: Forum[];
  stats: {
    totalEvents: number;
    upcomingEvents: number;
    totalCategories: number;
    eventsByCategory: { name: string; value: number }[];
    activeUsers: { name: string; value: number }[];
    activeForums: { name: string; value: number }[];
    postingActivity: { hour: string; posts: number }[];
  };
}

type View =
  | 'stats'
  | 'events'
  | 'community-events'
  | 'forum'
  | 'reports'
  | 'users'
  | 'suggestions'
  | 'announcements'
  | 'ads'
  | 'categories';

export default function DashboardClient({
  allEvents,
  categoriesData,
  ads,
  allThreads,
  reports,
  allUsers,
  suggestions,
  communityEvents,
  allAnnouncements,
  allForums,
  stats,
}: DashboardClientProps) {
  const [activeView, setActiveView] = React.useState<View>('stats');
  const pendingReportsCount = reports.filter(r => r.status === 'pending').length;
  const router = useRouter();

  const handleViewAsUser = () => {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('isAdminViewingAsUser', 'true');
      router.push('/');
    }
  };

  const todayEvents = React.useMemo(() => {
    return allEvents.filter(event => {
      try {
        return isToday(parseISO(event.dateTime));
      } catch (e) {
        return false;
      }
    });
  }, [allEvents]);

  const navItems = [
    { id: 'stats', label: 'Estadísticas', icon: BarChart2 },
    { id: 'events', label: 'Eventos', icon: Calendar },
    { id: 'community-events', label: 'Comunidad', icon: Users2 },
    { id: 'forum', label: 'Foro', icon: MessageSquare, count: pendingReportsCount },
    { id: 'reports', label: 'Denuncias', icon: ShieldAlert, count: pendingReportsCount },
    { id: 'users', label: 'Usuarios', icon: Users },
    { id: 'suggestions', label: 'Sugerencias', icon: Lightbulb },
    { id: 'announcements', label: 'Globales', icon: Bell },
    { id: 'ads', label: 'Anuncios', icon: Megaphone },
    { id: 'categories', label: 'Categorías', icon: Tags },
  ];

  const renderContent = () => {
    switch (activeView) {
      case 'stats':
        return <AdminStats {...stats} />;
      case 'events':
        return (
            <div className="space-y-12">
                <EventManagement events={allEvents} categories={categoriesData.map(c => c.name)} />
                <Separator />
                <div className="space-y-4">
                    <div className="text-center">
                        <h2 className="text-2xl font-bold">Vista Previa del Carrusel (Eventos de Hoy)</h2>
                        <p className="text-muted-foreground">
                        Así es como los usuarios verán los eventos y anuncios de hoy en la página de inicio.
                        </p>
                    </div>
                    <div className="flex justify-center pt-4">
                        <EventCarousel events={todayEvents.filter(e => !e.isPrivate)} ads={ads} />
                    </div>
                </div>
            </div>
        );
      case 'community-events':
        return <CommunityEventManagement events={communityEvents} />;
      case 'forum':
        return <ForumManagement threads={allThreads} forums={allForums} />;
      case 'reports':
        return <ReportManagement reports={reports} />;
      case 'users':
        return <UserManagement users={allUsers} />;
      case 'suggestions':
        return <SuggestionManagement suggestions={suggestions} />;
      case 'announcements':
        return <AnnouncementManagement announcements={allAnnouncements} />;
      case 'ads':
        return <AdManagement ads={ads} />;
      case 'categories':
        return <CategoryManagement categories={categoriesData} />;
      default:
        return <AdminStats {...stats} />;
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-[280px_1fr] gap-8">
      <aside>
        <nav className="flex flex-col gap-1">
          {navItems.map(item => (
            <Button
              key={item.id}
              variant={activeView === item.id ? 'secondary' : 'ghost'}
              className="justify-start"
              onClick={() => setActiveView(item.id as View)}
            >
              <item.icon className="mr-2 h-4 w-4" />
              {item.label}
              {item.count !== undefined && item.count > 0 && (
                 <span className="ml-auto inline-flex h-6 w-6 items-center justify-center rounded-full bg-destructive text-destructive-foreground text-xs">
                    {item.count}
                 </span>
              )}
            </Button>
          ))}
        </nav>
        <Separator className="my-4" />
        <Button
          variant="outline"
          className="w-full justify-start"
          onClick={handleViewAsUser}
        >
          <Eye className="mr-2 h-4 w-4" />
          Ver como Usuario
        </Button>
      </aside>
      <main className="min-w-0">
        {renderContent()}
      </main>
    </div>
  );
}
