'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import { ArrowUp } from 'lucide-react';

export default function ScrollToTopButton() {
    const [showButton, setShowButton] = React.useState(false);

    React.useEffect(() => {
        const handleScroll = () => {
            setShowButton(window.scrollY > 400);
        };

        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const scrollToTop = () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    if (!showButton) {
        return null;
    }

    return (
        <Button
            onClick={scrollToTop}
            className="fixed bottom-8 right-8 z-50 h-12 w-12 rounded-full shadow-lg"
            size="icon"
            aria-label="Volver arriba"
        >
            <ArrowUp className="h-6 w-6" />
        </Button>
    );
}
