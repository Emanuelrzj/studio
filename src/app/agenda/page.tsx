import { getEvents } from '@/lib/events';
import AgendaView from '@/components/agenda-view';

export const dynamic = 'force-dynamic';

export default async function AgendaPage() {
  const events = await getEvents();

  return (
    <div className="container mx-auto py-10">
      <div className="text-center mb-12">
        <h1 className="text-4xl md:text-6xl font-headline font-bold tracking-tighter">
          Agenda de Eventos
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto mt-4">
          Navega por los días para ver todos los eventos programados.
        </p>
      </div>

      <AgendaView allEvents={events} />
    </div>
  );
}
