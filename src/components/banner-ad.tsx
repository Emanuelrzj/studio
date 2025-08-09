'use client';

import Link from "next/link";
import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowUpRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Ad } from "@/lib/types";
import { cn } from "@/lib/utils";

interface BannerAdProps {
    ad: Ad;
}

export default function BannerAd({ ad }: BannerAdProps) {
  const isDataUrl = ad.imageUrl.startsWith('data:image');
  const objectFitClass = `object-${ad.objectFit || 'cover'}`;

  return (
    <Card className="w-full border-dashed border-primary/50 bg-primary/5">
      <CardContent className="p-4 flex flex-col md:flex-row items-center gap-6">
        <div className="relative w-full md:w-1/3 aspect-video md:aspect-[4/3] rounded-md overflow-hidden flex-shrink-0 bg-muted/20">
          <Badge 
            variant="secondary"
            className="absolute top-2 left-2 z-10"
          >
            Publicidad
          </Badge>
          <Image
            src={ad.imageUrl}
            alt={`Anuncio: ${ad.title}`}
            fill
            className={cn(objectFitClass)}
            data-ai-hint="advertisement banner"
            unoptimized={isDataUrl}
          />
        </div>
        <div className="text-left flex-grow">
          <h3 className="text-xl font-bold font-headline">{ad.title}</h3>
          <p className="text-sm text-primary-foreground/80 mt-1 mb-4">{ad.description}</p>
          <Button asChild className="group" variant="secondary">
            <Link href={ad.linkUrl} target="_blank" rel="noopener noreferrer">
              Saber Más <ArrowUpRight className="ml-2 h-4 w-4 transition-transform duration-200 group-hover:rotate-45" />
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
