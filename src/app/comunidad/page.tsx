
import Link from 'next/link';
import { getCommunityEvents } from '@/lib/community';
import CommunityEventCard from '@/components/community-event-card';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';
import { cleanupExpiredCommunityEventsAction } from './actions';

export default async function CommunityPage() {
    // Fire-and-forget the cleanup action. No need to await.
    cleanupExpiredCommunityEventsAction();
    
    const events = await getCommunityEvents();

    return (
        <div className="container mx-auto py-10 space-y-8">
            <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="text-center sm:text-left">
                    <h1 className="text-4xl md:text-5xl font-headline font-bold tracking-tighter">
                        Eventos de la Comunidad
                    </h1>
                    <p className="text-lg text-muted-foreground max-w-2xl mt-2">
                        Descubre y comparte eventos de video creados por otros usuarios.
                    </p>
                </div>
                <Button asChild>
                    <Link href="/comunidad/crear">
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Crear Evento
                    </Link>
                </Button>
            </header>

            {events.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {events.map(event => (
                        <CommunityEventCard key={event.id} event={event} />
                    ))}
                </div>
            ) : (
                <p className="text-muted-foreground text-center py-16">No hay eventos creados por la comunidad todavía. ¡Sé el primero!</p>
            )}
        </div>
    );
}
