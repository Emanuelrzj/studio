'use client';

import * as React from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, ChevronDown } from "lucide-react";
import EventCarousel from "@/components/event-carousel";
import type { SportEvent, Ad } from "@/lib/types";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { isToday, parseISO, isPast, addHours, differenceInHours } from 'date-fns';

interface HomePageClientProps {
  allEvents: SportEvent[];
  categories: string[];
  ads: Ad[];
}

export default function HomePageClient({ allEvents, categories, ads }: HomePageClientProps) {
  const [searchTerm, setSearchTerm] = React.useState("");
  const [selectedCategory, setSelectedCategory] = React.useState<string>('Todos');
  const [filteredEvents, setFilteredEvents] = React.useState<SportEvent[]>([]);

  React.useEffect(() => {
    const now = new Date();
    const newFilteredEvents = allEvents
      .filter(event => {
        if (!event.dateTime) return false;
        try {
          const eventStart = parseISO(event.dateTime);
          
          // Only show events from today
          if (!isToday(eventStart)) return false;

          // Hide events that finished more than 10 hours ago
          const eventEnd = event.endDateTime ? parseISO(event.endDateTime) : addHours(eventStart, 2); // Assume 2h duration if no end time
          if (isPast(eventEnd) && differenceInHours(now, eventEnd) > 10) {
              return false;
          }
          
          return true;
        } catch (e) {
          return false; // Error parsing date, filter out
        }
      })
      .filter(event => 
        selectedCategory === 'Todos' || event.category === selectedCategory || !event.category
      )
      .filter(event =>
        event.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        event.description.toLowerCase().includes(searchTerm.toLowerCase())
      );
      
      setFilteredEvents(newFilteredEvents);
  }, [searchTerm, selectedCategory, allEvents]);


  return (
    <div className="flex flex-col items-center text-center space-y-12">
      <section className="space-y-4 mt-16">
        <h1 className="text-4xl md:text-6xl font-headline font-bold tracking-tighter">
          Bienvenido a <span className="text-primary">SegundoTiempo</span>
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Tu lugar para ver los eventos deportivos más emocionantes en vivo y sin interrupciones.
        </p>
      </section>

      <section className="w-full max-w-2xl space-y-4">
        <div className="flex w-full flex-col gap-2 sm:flex-row sm:space-x-2">
          <Input 
            type="search" 
            placeholder="Buscar un evento..." 
            className="flex-1"
            aria-label="Buscar eventos"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="w-full sm:w-auto">
                {selectedCategory === 'Todos' ? 'Categorías' : selectedCategory}
                <ChevronDown className="ml-2 h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="max-h-60 overflow-y-auto scrollbar-hide">
              <DropdownMenuRadioGroup
                value={selectedCategory}
                onValueChange={(value) => setSelectedCategory(value)}
              >
                {['Todos', ...categories].map((category) => (
                  <DropdownMenuRadioItem key={category} value={category}>
                    {category}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button type="submit" size="icon" aria-label="Buscar" className="hidden sm:inline-flex">
            <Search className="h-4 w-4" />
          </Button>
        </div>
      </section>

      <section className="w-full">
        <h2 className="text-3xl font-bold mb-6">Eventos de Hoy</h2>
        <div className="flex justify-center">
          <EventCarousel events={filteredEvents} ads={ads} />
        </div>
        {filteredEvents.length === 0 && (
          <p className="text-muted-foreground mt-6">
            No se encontraron eventos para hoy con los filtros seleccionados.
          </p>
        )}
      </section>
    </div>
  );
}
