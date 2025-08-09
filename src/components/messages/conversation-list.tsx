'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import type { Conversation, UserDbProfile } from '@/lib/types';
import { getUsersByIds } from '@/lib/users';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { MessageSquare, Search, Loader2, Users, PlusCircle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Separator } from '../ui/separator';
import { collection, query, where, orderBy, onSnapshot, Timestamp } from 'firebase/firestore';
import { db, firebaseEnabled } from '@/lib/firebase';
import { Dialog, DialogTrigger } from '@/components/ui/dialog';
import CreateGroupDialog from './create-group-dialog';
import { Button } from '../ui/button';

const TimeAgo = ({ dateString }: { dateString: string }) => {
    const [timeAgo, setTimeAgo] = React.useState('');
    React.useEffect(() => {
        if (dateString) {
            setTimeAgo(formatDistanceToNow(new Date(dateString), { locale: es, addSuffix: true }));
        }
    }, [dateString]);
    return <>{timeAgo}</>;
};

function ConversationListItem({ conversation, currentUserId }: { conversation: Conversation; currentUserId: string }) {
    const pathname = usePathname();
    const isActive = pathname === `/messages/${conversation.id}`;
    const [otherParticipant, setOtherParticipant] = React.useState<UserDbProfile | null>(null);
    const [lastMessageSender, setLastMessageSender] = React.useState<string>("");

    React.useEffect(() => {
      if (!conversation.isGroup) {
        setOtherParticipant(conversation.participants?.find(p => p.uid !== currentUserId) || null);
      } else if (conversation.lastMessage?.senderId) {
          const sender = conversation.participants?.find(p => p.uid === conversation.lastMessage!.senderId);
          if (sender && sender.uid !== currentUserId) {
            setLastMessageSender(`${sender.displayName}: `);
          } else {
            setLastMessageSender("");
          }
      }
    }, [conversation, currentUserId]);

    const getAvatarFallback = () => {
        if (conversation.isGroup) return <Users className="h-5 w-5" />;
        return otherParticipant?.displayName ? otherParticipant.displayName.charAt(0).toUpperCase() : 'U';
    };

    const getDisplayName = () => {
        if (conversation.isGroup) return conversation.groupName || 'Grupo sin nombre';
        return otherParticipant?.displayName || 'Usuario Desconocido';
    };
    
    const getAvatarUrl = () => {
        if (conversation.isGroup) return conversation.groupAvatar;
        return otherParticipant?.photoURL;
    }

    const lastMessageText = () => {
        if (!conversation.lastMessage) return "Inicia la conversación.";
        const { content, senderId } = conversation.lastMessage;
        const prefix = senderId === currentUserId ? "Tú: " : (conversation.isGroup ? lastMessageSender : "");
        return `${prefix}${content}`;
    }

    return (
        <Link href={`/messages/${conversation.id}`} className={cn(
            "block p-3 hover:bg-secondary/50 transition-colors",
            isActive && "bg-secondary"
        )}>
            <div className="flex items-center gap-3">
                <Avatar>
                    <AvatarImage src={getAvatarUrl() || ''} alt={getDisplayName() || 'Avatar'}/>
                    <AvatarFallback>{getAvatarFallback()}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center">
                        <p className="font-semibold truncate">{getDisplayName()}</p>
                        {conversation.lastMessage && (
                            <p className="text-xs text-muted-foreground flex-shrink-0 ml-2">
                                <TimeAgo dateString={conversation.lastMessage.createdAt} />
                            </p>
                        )}
                    </div>
                    <p className="text-sm text-muted-foreground truncate">
                        {lastMessageText()}
                    </p>
                </div>
            </div>
        </Link>
    );
}

export default function ConversationList() {
    const { user, loading: authLoading } = useAuth();
    const [conversations, setConversations] = React.useState<Conversation[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const [searchTerm, setSearchTerm] = React.useState('');
    const [isGroupDialogOpen, setIsGroupDialogOpen] = React.useState(false);
    
    React.useEffect(() => {
        if (!user || !firebaseEnabled || !db) {
            setIsLoading(false);
            setConversations([]);
            return;
        }

        const convosRef = collection(db, 'conversations');
        const q = query(
          convosRef,
          where('participantIds', 'array-contains', user.uid)
        );
        
        const unsubscribe = onSnapshot(q, async (snapshot) => {
            try {
                if (snapshot.empty) {
                    setConversations([]);
                } else {
                    const conversationsData = snapshot.docs.map(doc => {
                        const data = doc.data();
                        return {
                            id: doc.id,
                            ...data,
                            createdAt: data.createdAt?.toDate().toISOString() || new Date(0).toISOString(),
                            lastActivity: data.lastActivity?.toDate().toISOString() || new Date(0).toISOString(),
                            lastMessage: data.lastMessage && data.lastMessage.createdAt ? {
                                ...data.lastMessage,
                                createdAt: data.lastMessage.createdAt.toDate().toISOString(),
                            } : null,
                        }
                    }) as Omit<Conversation, 'participants'>[];
                    
                    const allParticipantIds = new Set<string>();
                    conversationsData.forEach(convo => {
                        convo.participantIds.forEach(id => {
                            allParticipantIds.add(id);
                        });
                    });
            
                    const participantProfiles = await getUsersByIds(Array.from(allParticipantIds));
                    const profilesMap = new Map(participantProfiles.map(p => [p.uid, p]));
            
                    const finalConversations: Conversation[] = conversationsData.map(convo => ({
                        ...convo,
                        participants: convo.participantIds
                            .map(id => profilesMap.get(id))
                            .filter((p): p is UserDbProfile => !!p),
                    }));
                    
                    finalConversations.sort((a, b) => 
                        new Date(b.lastActivity).getTime() - new Date(a.lastActivity).getTime()
                    );
        
                    setConversations(finalConversations);
                }
            } catch (e) {
                console.error("Error processing conversations snapshot:", e);
                setConversations([]);
            } finally {
                setIsLoading(false);
            }
        }, (error) => {
            console.error("Error listening to conversations:", error);
            setConversations([]);
            setIsLoading(false);
        });

        return () => unsubscribe();

    }, [user]);

    const filteredConversations = React.useMemo(() => {
        if (!searchTerm) return conversations;
        return conversations.filter(convo => {
            if (convo.isGroup) {
                return convo.groupName?.toLowerCase().includes(searchTerm.toLowerCase());
            }
            const otherParticipant = convo.participants?.find(p => p.uid !== user?.uid);
            if (!otherParticipant) return false;
            const name = otherParticipant.displayName || '';
            const username = otherParticipant.username || '';
            return name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                   username.toLowerCase().includes(searchTerm.toLowerCase());
        });
    }, [conversations, searchTerm, user]);
    
    if (authLoading || isLoading) {
        return (
            <div className="p-2 space-y-2 h-full">
                <div className="p-4 border-b">
                    <h2 className="text-lg font-bold mb-2">Mensajes</h2>
                    <Skeleton className="h-10 w-full" />
                </div>
                <div className="p-2 space-y-2">
                    {[...Array(5)].map((_, i) => (
                        <div key={i} className="flex items-center gap-3 p-3">
                            <Skeleton className="h-10 w-10 rounded-full" />
                            <div className="flex-1 space-y-2">
                                <Skeleton className="h-4 w-3/4" />
                                <Skeleton className="h-3 w-full" />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    }
    
    return (
        <div className="flex flex-col h-full">
            <div className="p-4 border-b flex-shrink-0">
                <div className="flex justify-between items-center mb-2">
                    <h2 className="text-lg font-bold">Mensajes</h2>
                    <Dialog open={isGroupDialogOpen} onOpenChange={setIsGroupDialogOpen}>
                        <DialogTrigger asChild>
                             <Button variant="ghost" size="icon">
                                <Users className="h-5 w-5" />
                                <span className="sr-only">Crear grupo</span>
                            </Button>
                        </DialogTrigger>
                        <CreateGroupDialog onOpenChange={setIsGroupDialogOpen} />
                    </Dialog>
                </div>
                <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input 
                        placeholder="Buscar conversación..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-8"
                    />
                </div>
            </div>
            
            <div className="flex-grow overflow-y-auto">
              {filteredConversations.length > 0 ? (
                  <div className="divide-y">
                      {filteredConversations.map(convo => (
                          <ConversationListItem key={convo.id} conversation={convo} currentUserId={user!.uid} />
                      ))}
                  </div>
              ) : (
                  <div className="p-8 text-center text-muted-foreground flex h-full flex-col justify-center items-center">
                      <MessageSquare className="h-10 w-10 mx-auto mb-4" />
                      <p className="font-medium">Sin conversaciones</p>
                      <p className="text-sm">Inicia un chat desde el perfil de un usuario o crea un grupo.</p>
                  </div>
              )}
            </div>
        </div>
    );
}
