'use client';

import Link from "next/link";
import Image from "next/image";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowUpRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Ad } from "@/lib/types";
import { cn } from "@/lib/utils";

interface AdCardProps {
    ad: Ad;
}

export default function AdCard({ ad }: AdCardProps) {
  const isDataUrl = ad.imageUrl.startsWith('data:image');
  const objectFitClass = `object-${ad.objectFit || 'cover'}`;

  return (
    <Card className="w-[320px] flex-shrink-0 overflow-hidden text-left transition-all duration-300 ease-in-out hover:shadow-xl hover:-translate-y-1 flex flex-col border-dashed border-primary/50 bg-primary/5">
      <CardHeader className="flex-grow p-4">
        <div className="relative aspect-video w-full mb-4 bg-muted/20">
          <Badge 
            variant="outline"
            className="absolute top-2 left-2 z-10 bg-background/80"
          >
            Publicidad
          </Badge>
          <Image
            src={ad.imageUrl}
            alt={`Anuncio: ${ad.title}`}
            fill
            className={cn("rounded-md", objectFitClass)}
            data-ai-hint="advertisement banner"
            unoptimized={isDataUrl}
          />
        </div>
        <CardTitle className="font-headline">{ad.title}</CardTitle>
        <CardDescription>{ad.description}</CardDescription>
      </CardHeader>
      <CardFooter className="p-4 pt-0">
        <Button asChild className="group w-full" variant="outline">
          <Link href={ad.linkUrl} target="_blank" rel="noopener noreferrer">
            Saber Más <ArrowUpRight className="ml-2 h-4 w-4 transition-transform duration-200 group-hover:rotate-45" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
