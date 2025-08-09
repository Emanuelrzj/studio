'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import type { Announcement } from '@/lib/types';
import { Megaphone, X, Info, CheckCircle, AlertTriangle } from 'lucide-react';
import { Button } from './ui/button';
import { cn } from '@/lib/utils';

interface GlobalBannerProps {
  announcement: Announcement | null;
}

const bannerConfig = {
  info: {
    icon: Info,
    classes: 'bg-blue-500/10 border-blue-500/20 text-blue-700 dark:text-blue-300'
  },
  success: {
    icon: CheckCircle,
    classes: 'bg-green-500/10 border-green-500/20 text-green-700 dark:text-green-300'
  },
  warning: {
    icon: AlertTriangle,
    classes: 'bg-yellow-500/10 border-yellow-500/20 text-yellow-700 dark:text-yellow-300'
  },
  destructive: {
    icon: Megaphone,
    classes: 'bg-destructive/10 border-destructive/20 text-destructive dark:text-destructive/80'
  },
};

export default function GlobalBanner({ announcement }: GlobalBannerProps) {
    const [isVisible, setIsVisible] = React.useState(false);
    const pathname = usePathname();
    const isAdminPage = pathname.startsWith('/admin');

    React.useEffect(() => {
        if (announcement && !isAdminPage) {
            const dismissed = sessionStorage.getItem(`announcement-dismissed-${announcement.id}`);
            if (!dismissed) {
                setIsVisible(true);
            }
        } else {
            setIsVisible(false);
        }
    }, [announcement, isAdminPage]);

    const handleDismiss = () => {
        if (announcement) {
            sessionStorage.setItem(`announcement-dismissed-${announcement.id}`, 'true');
            setIsVisible(false);
        }
    };
    
    if (!announcement || !isVisible || isAdminPage) {
        return null;
    }
    
    const config = bannerConfig[announcement.type] || bannerConfig.info;
    const Icon = config.icon;

    return (
        <div className="container mx-auto px-4 pt-4">
            <div
                className={cn(
                    "relative w-full rounded-lg border p-4 flex items-center gap-4",
                    config.classes
                )}
            >
                <Icon className="h-5 w-5 flex-shrink-0" />
                <div className="flex-grow">
                    <p className="font-bold">{announcement.title}</p>
                    <p className="text-sm opacity-90">{announcement.message}</p>
                </div>
                <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-7 w-7 flex-shrink-0"
                    onClick={handleDismiss}
                    aria-label="Cerrar anuncio"
                >
                    <X className="h-4 w-4" />
                </Button>
            </div>
        </div>
    );
}
