import { searchUsers } from '@/lib/users';
import { getForums } from '@/lib/teams';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { User, Shield, Search } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export const dynamic = 'force-dynamic';

export default async function ForumSearchPage({ searchParams }: { searchParams?: { q?: string } }) {
    const query = searchParams?.q || '';
    
    if (!query) {
        return (
            <div className="text-center py-16 text-muted-foreground flex flex-col items-center gap-4">
                <Search className="h-12 w-12" />
                <p className="text-lg font-medium">Realiza una búsqueda</p>
                <p>Usa la barra de búsqueda en el feed del foro para encontrar usuarios o temas.</p>
            </div>
        );
    }
    
    const allForums = await getForums();
    const [userResults, forumResults] = await Promise.all([
        searchUsers(query),
        Promise.resolve(allForums.filter(forum => 
            forum.name.toLowerCase().includes(query.toLowerCase())
        ))
    ]);

    const hasResults = userResults.length > 0 || forumResults.length > 0;

    const UserResultsList = () => (
        <section className="space-y-4">
            <div className="space-y-2">
                {userResults.map(user => (
                    <Link key={user.uid} href={`/profile/${user.uid}`}>
                        <Card className="hover:bg-secondary/50 transition-colors">
                            <CardHeader className="flex flex-row items-center gap-4 p-4">
                                <Avatar className="h-10 w-10">
                                    <AvatarImage src={user.photoURL || ''} alt={user.username} />
                                    <AvatarFallback>{user.username ? user.username.charAt(0).toUpperCase() : 'U'}</AvatarFallback>
                                </Avatar>
                                <div>
                                    <CardTitle className="text-base">{user.displayName}</CardTitle>
                                    <CardDescription>@{user.username}</CardDescription>
                                </div>
                            </CardHeader>
                        </Card>
                    </Link>
                ))}
            </div>
        </section>
    );

    const ForumResultsList = () => (
        <section className="space-y-4">
            <div className="space-y-2">
                {forumResults.map(forum => (
                     <Link key={forum.slug} href={`/foro/${forum.slug}`}>
                        <Card className="hover:bg-secondary/50 transition-colors">
                            <CardHeader className="p-4">
                                <CardTitle className="text-base">{forum.name}</CardTitle>
                                <CardDescription>Categoría: {forum.category}</CardDescription>
                            </CardHeader>
                        </Card>
                    </Link>
                ))}
            </div>
        </section>
    );


    return (
        <div className="container mx-auto py-10 space-y-8 max-w-4xl">
            <header>
                <p className="text-muted-foreground">Resultados de búsqueda para:</p>
                <h1 className="text-3xl font-bold font-headline">"{query}"</h1>
            </header>

            {!hasResults ? (
                <div className="text-center py-16 text-muted-foreground flex flex-col items-center gap-4">
                    <Search className="h-12 w-12" />
                    <p className="text-lg font-medium">No se encontraron resultados</p>
                    <p>Intenta con otra búsqueda.</p>
                </div>
            ) : (
                <Tabs defaultValue="all" className="w-full">
                    <TabsList className="grid w-full grid-cols-3">
                        <TabsTrigger value="all">Todos ({userResults.length + forumResults.length})</TabsTrigger>
                        <TabsTrigger value="users">Usuarios ({userResults.length})</TabsTrigger>
                        <TabsTrigger value="forums">Foros ({forumResults.length})</TabsTrigger>
                    </TabsList>
                    <TabsContent value="all" className="mt-6">
                        <div className="space-y-8">
                            {userResults.length > 0 && (
                                <section>
                                    <h2 className="text-xl font-bold flex items-center gap-2 mb-4"><User className="h-5 w-5"/> Usuarios</h2>
                                    <UserResultsList />
                                </section>
                            )}
                            {forumResults.length > 0 && (
                                <section>
                                    <h2 className="text-xl font-bold flex items-center gap-2 mb-4"><Shield className="h-5 w-5"/> Foros</h2>
                                    <ForumResultsList />
                                </section>
                            )}
                        </div>
                    </TabsContent>
                    <TabsContent value="users" className="mt-6">
                         {userResults.length > 0 ? <UserResultsList /> : <p className="text-muted-foreground text-center py-8">No se encontraron usuarios.</p>}
                    </TabsContent>
                    <TabsContent value="forums" className="mt-6">
                        {forumResults.length > 0 ? <ForumResultsList /> : <p className="text-muted-foreground text-center py-8">No se encontraron foros.</p>}
                    </TabsContent>
                </Tabs>
            )}
        </div>
    );
}
