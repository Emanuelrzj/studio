
'use client';

import * as React from 'react';
import type { Message, UserDbProfile } from '@/lib/types';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';

const FormattedTime = ({ dateString }: { dateString: string }) => {
    const [time, setTime] = React.useState('');
    React.useEffect(() => {
        if (dateString) {
            setTime(format(new Date(dateString), 'p', { locale: es }));
        }
    }, [dateString]);
    return <>{time}</>;
}

interface ChatMessageProps {
    message: Message;
    isOwnMessage: boolean;
    author?: UserDbProfile;
    isGroupChat?: boolean;
}

export default function ChatMessage({ message, isOwnMessage, author, isGroupChat }: ChatMessageProps) {
    
    const authorAvatar = author?.photoURL || '';
    const authorUsername = author?.displayName || 'Usuario';
    const authorFallback = authorUsername ? authorUsername.charAt(0).toUpperCase() : '?';

    return (
        <div className={cn("w-full flex", isOwnMessage ? "justify-end" : "justify-start")}>
            <div className={cn("flex items-end gap-2", "max-w-[80%]", "max-w-2xl")}>
                {!isOwnMessage && (
                    <Avatar className="h-8 w-8 flex-shrink-0">
                        <AvatarImage src={authorAvatar} alt={authorUsername} />
                        <AvatarFallback>{authorFallback}</AvatarFallback>
                    </Avatar>
                )}
                <div className="flex flex-col">
                    {!isOwnMessage && isGroupChat && (
                        <p className="text-xs text-muted-foreground ml-3 mb-0.5">{authorUsername}</p>
                    )}
                    <div className={cn(
                        "px-3 py-2 rounded-lg shadow-sm relative min-w-[50px]",
                        isOwnMessage ? "bg-primary text-primary-foreground rounded-br-none" : "bg-secondary rounded-bl-none"
                    )}>
                        <p className="whitespace-pre-wrap text-sm break-all">{message.content}</p>
                        <p className={cn("text-xs mt-1 text-right", isOwnMessage ? "text-primary-foreground/70" : "text-muted-foreground")}>
                            <FormattedTime dateString={message.createdAt} />
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}