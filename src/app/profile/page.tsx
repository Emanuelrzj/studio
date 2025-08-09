'use client';
import * as React from 'react';
import { useRouter } from 'next/navigation';

// This page just redirects to the setup page.
// It exists to provide a clean entry point /profile.
export default function ProfilePage() {
    const router = useRouter();
    React.useEffect(() => {
        router.replace('/profile/setup');
    }, [router]);

    return (
        <div className="flex items-center justify-center h-full">
            <p>Redirigiendo...</p>
        </div>
    );
}
