'use client';

import * as React from 'react';
import { useAuth } from '@/hooks/use-auth';
import type { Message, Conversation, UserDbProfile } from '@/lib/types';
import { sendMessageAction } from '@/app/messages/actions';
import { db, firebaseEnabled } from '@/lib/firebase';
import { doc, onSnapshot, collection, query, orderBy, Timestamp, writeBatch } from 'firebase/firestore';
import { getUsersByIds } from '@/lib/users';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Send, Loader2, ArrowLeft, Users } from 'lucide-react';
import Link from 'next/link';
import { useMediaQuery } from '@/hooks/use-media-query';
import ChatMessage from './chat-message';
import { isSameDay, format, isToday, isYesterday } from 'date-fns';
import { es } from 'date-fns/locale';

function MessageInput({ conversationId, senderId }: { conversationId: string, senderId: string }) {
    const formRef = React.useRef<HTMLFormElement>(null);
    const inputRef = React.useRef<HTMLInputElement>(null);
    const [isPending, startTransition] = React.useTransition();

    const handleSendMessage = async (formData: FormData) => {
        if (!formData.get('content')?.toString().trim()) {
            return;
        }
        startTransition(async () => {
            await sendMessageAction(formData);
            formRef.current?.reset();
            inputRef.current?.focus();
        });
    };

    return (
        <form ref={formRef} action={handleSendMessage} className="flex items-center gap-2 p-4 border-t bg-background">
            <input type="hidden" name="conversationId" value={conversationId} />
            <input type="hidden" name="senderId" value={senderId} />
            <Input
                ref={inputRef}
                name="content"
                placeholder="Escribe un mensaje..."
                autoComplete="off"
                required
                disabled={isPending}
            />
            <Button type="submit" size="icon" disabled={isPending}>
                {isPending ? <Loader2 className="h-4 w-4 animate-spin"/> : <Send className="h-4 w-4" />}
                <span className="sr-only">Enviar</span>
            </Button>
        </form>
    );
}

function ChatHeader({ conversation, isMobile }: { conversation: Conversation; isMobile: boolean; }) {
    const otherParticipant = !conversation.isGroup ? conversation.participants?.[0] : null;
    const participantNames = conversation.isGroup ? conversation.participants?.map(p => p.displayName).join(', ') : '';

    return (
        <div className="flex items-center gap-4 p-3 border-b bg-background flex-shrink-0">
            {isMobile && (
                <Button asChild variant="ghost" size="icon" className="-ml-2">
                    <Link href="/messages"><ArrowLeft /></Link>
                </Button>
            )}
            <Avatar>
                <AvatarImage src={conversation.isGroup ? conversation.groupAvatar || '' : otherParticipant?.photoURL || ''} alt={conversation.groupName || otherParticipant?.displayName || 'Avatar'} />
                <AvatarFallback>
                    {conversation.isGroup ? <Users /> : (otherParticipant?.displayName ? otherParticipant.displayName.charAt(0).toUpperCase() : 'U')}
                </AvatarFallback>
            </Avatar>
            <div>
                <h3 className="font-bold">{conversation.isGroup ? conversation.groupName : otherParticipant?.displayName || 'Usuario'}</h3>
                {conversation.isGroup ? (
                     <p className="text-xs text-muted-foreground truncate max-w-xs">{participantNames}</p>
                ) : (
                     <p className="text-sm text-muted-foreground">@{otherParticipant?.username || '...'}</p>
                )}
            </div>
        </div>
    );
}

function DateSeparator({ date }: { date: Date }) {
    let formattedDate: string;
    if (isToday(date)) {
        formattedDate = 'Hoy';
    } else if (isYesterday(date)) {
        formattedDate = 'Ayer';
    } else {
        formattedDate = format(date, 'eeee, d MMMM yyyy', { locale: es });
    }

    return (
        <div className="relative text-center my-4">
            <div className="absolute inset-0 flex items-center" aria-hidden="true">
                <span className="w-full border-t"></span>
            </div>
            <span className="relative bg-background px-3 text-xs text-muted-foreground uppercase">{formattedDate}</span>
        </div>
    );
}


export default function ChatWindow({ conversationId }: { conversationId: string; }) {
  const { user } = useAuth();
  const [messages, setMessages] = React.useState<Message[]>([]);
  const [conversation, setConversation] = React.useState<Conversation | null>(null);
  const [participantsMap, setParticipantsMap] = React.useState<Map<string, UserDbProfile>>(new Map());
  const [isLoading, setIsLoading] = React.useState(true);
  const scrollContainerRef = React.useRef<HTMLDivElement>(null);
  const isMobile = useMediaQuery("(max-width: 768px)");

  React.useEffect(() => {
    if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  }, [messages]);

  // Effect to listen for conversation details and participants
  React.useEffect(() => {
    if (!user || !firebaseEnabled || !db) {
        setIsLoading(false);
        return;
    };

    const convoRef = doc(db, 'conversations', conversationId);
    const unsubscribeConvo = onSnapshot(convoRef, async (docSnap) => {
        try {
            if (docSnap.exists()) {
                const data = docSnap.data();
                if (data && Array.isArray(data.participantIds) && data.participantIds.includes(user.uid)) {
                    const participantProfiles = await getUsersByIds(data.participantIds);
                    const newParticipantsMap = new Map(participantProfiles.map(p => [p.uid, p]));
                    setParticipantsMap(newParticipantsMap);
                    
                    const otherParticipants = participantProfiles.filter(p => p.uid !== user.uid);
                
                    setConversation({
                        id: docSnap.id,
                        ...data,
                        createdAt: data.createdAt?.toDate().toISOString() || new Date(0).toISOString(),
                        lastActivity: data.lastActivity?.toDate().toISOString() || new Date(0).toISOString(),
                        lastMessage: data.lastMessage && data.lastMessage.createdAt ? {
                            ...data.lastMessage,
                            createdAt: data.lastMessage.createdAt.toDate().toISOString(),
                        } : null,
                        participants: otherParticipants,
                    } as Conversation);
                } else {
                    setConversation(null);
                }
            } else {
                setConversation(null);
            }
        } catch (e) {
            console.error("Error processing conversation snapshot:", e);
            setConversation(null);
        } finally {
            setIsLoading(false);
        }
    }, (error) => {
        console.error("Error listening to conversation:", error);
        setConversation(null);
        setIsLoading(false);
    });

    return () => unsubscribeConvo();
  }, [conversationId, user]);

  // Effect to listen for messages and mark them as read
  React.useEffect(() => {
    if (!conversationId || !firebaseEnabled || !db || !user) return;

    const messagesRef = collection(db, 'conversations', conversationId, 'messages');
    const q = query(messagesRef, orderBy('createdAt', 'asc'));

    const unsubscribeMessages = onSnapshot(q, (snapshot) => {
        const newMessages: Message[] = [];
        const batch = writeBatch(db);
        let hasUnread = false;

        snapshot.docs.forEach(doc => {
            const msgData = doc.data() as Omit<Message, 'id' | 'createdAt'> & { createdAt: Timestamp };
            const readBy = msgData.readBy || [];

            if (!readBy.includes(user.uid)) {
                batch.update(doc.ref, { readBy: [...readBy, user.uid] });
                hasUnread = true;
            }
            
            newMessages.push({
                id: doc.id,
                ...msgData,
                createdAt: msgData.createdAt?.toDate().toISOString() || new Date(0).toISOString(),
            } as Message);
        });

        if (hasUnread) {
            batch.commit().catch(e => console.error("Error marking messages as read:", e));
        }

        setMessages(newMessages);
    }, (error) => {
        console.error("Error listening to messages:", error);
    });

    return () => unsubscribeMessages();
  }, [conversationId, user]);

  const messageElements = React.useMemo(() => {
    if (!user || !conversation) return [];

    let lastDate: Date | null = null;
    return messages.map((msg) => {
        const currentDate = new Date(msg.createdAt);
        const showDateSeparator = !lastDate || !isSameDay(lastDate, currentDate);
        lastDate = currentDate;

        return (
            <React.Fragment key={msg.id}>
                {showDateSeparator && <DateSeparator date={currentDate} />}
                <ChatMessage 
                    message={msg} 
                    isOwnMessage={msg.senderId === user.uid}
                    author={participantsMap.get(msg.senderId)}
                    isGroupChat={conversation.isGroup}
                />
            </React.Fragment>
        );
    });
}, [messages, user, participantsMap, conversation]);
  
  if (isLoading) {
    return <div className="flex items-center justify-center h-full w-full"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }

  if (!user) {
    return <div className="flex items-center justify-center h-full w-full"><p>Inicia sesión para ver los mensajes.</p></div>
  }
  
  if (!conversation) {
    return <div className="flex items-center justify-center h-full w-full"><p>No se pudo cargar la conversación.</p></div>
  }

  return (
    <div className="flex flex-col h-full w-full">
        <ChatHeader conversation={conversation} isMobile={isMobile} />

        <div ref={scrollContainerRef} className="flex-1 overflow-y-auto p-4 space-y-2 scrollbar-hide bg-background">
            {messageElements}
        </div>
        <MessageInput conversationId={conversationId} senderId={user.uid} />
    </div>
  );
}
