'use client';

import * as React from 'react';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { useRouter, usePathname } from 'next/navigation';
import { UserCog } from 'lucide-react';

export default function AdminViewToggle() {
    const { profile } = useAuth();
    const router = useRouter();
    const pathname = usePathname();
    const [isViewingAsUser, setIsViewingAsUser] = React.useState(false);

    const isAdmin = profile?.role === 'admin';

    React.useEffect(() => {
        // This effect runs on the client and will re-sync on navigation
        if (typeof window !== 'undefined') {
            const viewingAsUser = sessionStorage.getItem('isAdminViewingAsUser') === 'true';
            setIsViewingAsUser(viewingAsUser);
        }
    }, [pathname]); // Re-check when path changes

    const handleReturnToAdmin = () => {
        sessionStorage.removeItem('isAdminViewingAsUser');
        setIsViewingAsUser(false);
        router.push('/admin/dashboard');
    };

    if (!isAdmin || !isViewingAsUser) {
        return null;
    }

    return (
        <div className="fixed bottom-4 right-4 z-50">
            <Button onClick={handleReturnToAdmin} variant="secondary" className="shadow-lg animate-pulse">
                <UserCog className="mr-2 h-4 w-4" />
                Volver al Panel de Admin
            </Button>
        </div>
    );
}
