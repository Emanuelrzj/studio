'use client';

import Link from "next/link";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowRight, User } from "lucide-react";
import type { CommunityEvent } from "@/lib/types";
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import * as React from 'react';
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";

interface CommunityEventCardProps {
    event: CommunityEvent;
}

export default function CommunityEventCard({ event }: CommunityEventCardProps) {
  const [timeAgo, setTimeAgo] = React.useState('');

  React.useEffect(() => {
    if (event.createdAt) {
      setTimeAgo(formatDistanceToNow(new Date(event.createdAt), { locale: es, addSuffix: true }));
    }
  }, [event.createdAt]);

  return (
    <Card className="h-full flex flex-col overflow-hidden text-left transition-all duration-300 ease-in-out hover:shadow-xl hover:-translate-y-1">
      <CardHeader>
        <CardTitle className="font-headline">{event.title}</CardTitle>
        <CardDescription>{event.description}</CardDescription>
      </CardHeader>
      <CardContent className="flex-grow">
        <div className="flex items-center text-sm text-muted-foreground">
            <Avatar className="h-6 w-6 mr-2">
                {/* Asumiendo que el autor tiene una foto de perfil en el futuro */}
                <AvatarFallback><User className="h-4 w-4"/></AvatarFallback>
            </Avatar>
            <span>Creado por <strong>{event.author?.username || 'Anónimo'}</strong></span>
        </div>
      </CardContent>
      <CardFooter className="flex justify-between items-center">
        <p className="text-xs text-muted-foreground">
            {timeAgo}
        </p>
        <Button asChild className="group" size="sm">
          <Link href={`/comunidad/${event.id}`}>
            Ver Evento <ArrowRight className="ml-2 h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
