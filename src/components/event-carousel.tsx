"use client";

import * as React from "react";
import type { SportEvent, Ad } from "@/lib/types";
import EventCard from "./event-card";
import AdCard from "./ad-card";
import { Button } from "./ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface EventCarouselProps {
  events: SportEvent[];
  ads: Ad[];
}

export default function EventCarousel({ events, ads }: EventCarouselProps) {
  const scrollContainerRef = React.useRef<HTMLDivElement>(null);
  const [isScrollable, setIsScrollable] = React.useState(false);

  // This effect checks if scrolling is possible and updates the state for arrow visibility.
  React.useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const checkScrollability = () => {
      const hasScrollableContent = container.scrollWidth > container.clientWidth;
      setIsScrollable(hasScrollableContent);
    };
    
    // Check after a short delay to ensure the DOM is painted.
    const timer = setTimeout(checkScrollability, 100);
    window.addEventListener("resize", checkScrollability);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", checkScrollability);
    };
  }, [events, ads]);

  const scroll = (direction: "left" | "right") => {
    const container = scrollContainerRef.current;
    if (container) {
      const scrollAmount = 320 + 16; // Each scroll action moves the carousel by one card width + the gap.
      const { scrollLeft, scrollWidth, clientWidth } = container;

      if (direction === "left") {
        // If we are at the beginning, scroll to the end (loop)
        if (scrollLeft <= 5) {
          container.scrollTo({ left: scrollWidth, behavior: "smooth" });
        } else {
          container.scrollBy({ left: -scrollAmount, behavior: "smooth" });
        }
      } else { // direction === "right"
        // If we are near the end, scroll to the beginning (loop)
        if (scrollLeft + clientWidth >= scrollWidth - 5) {
          container.scrollTo({ left: 0, behavior: "smooth" });
        } else {
          container.scrollBy({ left: scrollAmount, behavior: "smooth" });
        }
      }
    }
  };
  
  const itemsToRender: (
    | { type: 'event'; data: SportEvent }
    | { type: 'ad'; data: Ad }
  )[] = [];

  if (events.length === 0 && ads.length > 0) {
    // If no events, just show all ads
    itemsToRender.push(...ads.map(ad => ({ type: 'ad' as const, data: ad })));
  } else if (ads.length > 0 && events.length > 0) {
    const AD_INTERVAL = 5; // Show an ad every 5 events
    let adIndex = 0;
    
    for (let i = 0; i < events.length; i++) {
        itemsToRender.push({ type: 'event', data: events[i] });
        
        // After every AD_INTERVAL events, insert an ad
        if ((i + 1) % AD_INTERVAL === 0) {
            // Cycle through available ads
            const adToInsert = ads[adIndex % ads.length];
            itemsToRender.push({ type: 'ad', data: adToInsert });
            adIndex++;
        }
    }

    // If no ad was inserted (because there are less than 5 events), insert one.
    if (adIndex === 0) {
        const adToInsert = ads[0];
        const insertPosition = Math.min(events.length, 3); // Insert after the 3rd event, or at the end if fewer events
        itemsToRender.splice(insertPosition, 0, { type: 'ad', data: adToInsert });
    }
    
  } else {
      // No ads, just show events
      itemsToRender.push(...events.map(event => ({ type: 'event' as const, data: event })));
  }


  return (
    <div className="relative w-full group">
      <div
        ref={scrollContainerRef}
        className="overflow-x-auto py-4 scroll-smooth scrollbar-hide"
      >
        <div className="flex w-max space-x-4 px-4 mx-auto">
          {itemsToRender.map((item, index) => {
            if (item.type === 'ad') {
              return <AdCard key={`ad-${item.data.id}-${index}`} ad={item.data} />;
            }
            return <EventCard key={item.data.id} event={item.data} />;
          })}
        </div>
      </div>
      
      {/* Navigation buttons are only shown on desktop and when there's content to scroll. */}
      {isScrollable && (
        <>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => scroll("left")}
            aria-label="Scroll left"
            className="absolute left-2 top-1/2 -translate-y-1/2 z-10 rounded-full h-12 w-12 bg-background/60 backdrop-blur-sm hover:bg-background/80 hidden md:flex items-center justify-center transition-opacity duration-300 group-hover:opacity-100"
          >
            <ChevronLeft className="h-6 w-6" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => scroll("right")}
            aria-label="Scroll right"
            className="absolute right-2 top-1/2 -translate-y-1/2 z-10 rounded-full h-12 w-12 bg-background/60 backdrop-blur-sm hover:bg-background/80 hidden md:flex items-center justify-center transition-opacity duration-300 group-hover:opacity-100"
          >
            <ChevronRight className="h-6 w-6" />
          </Button>
        </>
      )}
    </div>
  );
}
