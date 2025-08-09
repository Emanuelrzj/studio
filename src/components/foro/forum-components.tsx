"use client";

import * as React from 'react';
import { useFormStatus } from 'react-dom';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { createThreadAction, createPostAction, getUserMentionSuggestions } from '@/app/foro/actions';
import { LogIn, MessageSquare, Loader2, ImageIcon, Trash2, ListOrdered, Plus, X } from 'lucide-react';
import type { Forum, ForumThread, UserDbProfile } from '@/lib/types';
import Link from 'next/link';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Card, CardContent } from '../ui/card';
import { Separator } from '../ui/separator';
import NextImage from 'next/image';
import { Textarea } from '../ui/textarea';
import { cn } from '@/lib/utils';
import { Input } from '../ui/input';
import { Label } from '../ui/label';


function SubmitButton({ children, ...props }: React.ComponentProps<typeof Button>) {
    const { pending } = useFormStatus();
    return (
        <Button type="submit" disabled={pending} {...props}>
            {pending ? (
                <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Publicando...
                </>
            ) : (
                children
            )}
        </Button>
    )
}

export function AuthGate({ children, message }: { children: React.ReactNode, message: string }) {
    const { profile, loading } = useAuth();

    if (loading) {
        return <div className="text-sm text-muted-foreground">Cargando...</div>;
    }

    if (!profile) {
        return (
            <div className="text-center p-4 border-2 border-dashed rounded-lg flex flex-col items-center gap-4">
                <MessageSquare className="h-8 w-8 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">{message}</p>
                <Button asChild>
                    <Link href="/login">
                         <LogIn className="mr-2 h-4 w-4" />
                        Iniciar Sesión para participar
                    </Link>
                </Button>
            </div>
        )
    }
    
    return <>{children}</>;
}


export function CreatePostBox({ activeForum, onSuccess }: { activeForum: Forum, onSuccess?: (newPost: ForumThread) => void }) {
    const { profile } = useAuth();
    const { toast } = useToast();
    const formRef = React.useRef<HTMLFormElement>(null);
    const textareaRef = React.useRef<HTMLTextAreaElement>(null);
    const fileInputRef = React.useRef<HTMLInputElement>(null);
    const [content, setContent] = React.useState('');
    const [imageUrl, setImageUrl] = React.useState('');

    const [mentionQuery, setMentionQuery] = React.useState<string | null>(null);
    const [mentionSuggestions, setMentionSuggestions] = React.useState<UserDbProfile[]>([]);
    const [loadingSuggestions, setLoadingSuggestions] = React.useState(false);

    // Poll State
    const [showPollCreator, setShowPollCreator] = React.useState(false);
    const [pollQuestion, setPollQuestion] = React.useState('');
    const [pollOptions, setPollOptions] = React.useState(['', '']);

    const canCreatePoll = profile?.role === 'admin' || profile?.role === 'mod' || profile?.role === 'vip';

    const isPostEmpty = !content.trim() && !imageUrl.trim() && (!showPollCreator || !pollQuestion.trim() || pollOptions.filter(o => !!o.trim()).length < 2);


    const handleCreatePost = async (formData: FormData) => {
        if (!profile) {
            toast({ variant: "destructive", title: "Debes iniciar sesión para publicar." });
            return;
        }
        
        formData.set('content', content);

        const author = { uid: profile.uid, username: profile.username, image: profile.photoURL || '', role: profile.role };
        formData.append('author', JSON.stringify(author));
        formData.append('forumSlug', activeForum.slug);
        formData.append('imageUrl', imageUrl);

        if (showPollCreator && pollQuestion.trim() && canCreatePoll) {
            const poll = {
                question: pollQuestion,
                options: pollOptions.filter(o => o.trim()).map(o => ({ text: o, votes: 0 })),
            };
            if (poll.options.length >= 2) {
                formData.append('poll', JSON.stringify(poll));
            }
        }

        const result = await createThreadAction(formData);

        if (result.success && result.thread) {
            toast({ title: "Publicación creada con éxito" });
            formRef.current?.reset();
            setContent('');
            handleRemoveImage();
            setShowPollCreator(false);
            setPollQuestion('');
            setPollOptions(['', '']);
            onSuccess?.(result.thread as ForumThread);
        } else {
            const errorMsg = result.error?.fieldErrors?.content?.[0] || result.error?.fieldErrors?.imageUrl?.[0] || result.error?.formErrors?.[0] || 'Ocurrió un error.';
            toast({ variant: "destructive", title: "Error al publicar", description: errorMsg });
        }
    }

    const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const value = e.target.value;
        setContent(value);

        const cursorPosition = e.target.selectionStart;
        const textBeforeCursor = value.substring(0, cursorPosition);
        const mentionMatch = textBeforeCursor.match(/@(\w*)$/);

        if (mentionMatch) {
            setMentionQuery(mentionMatch[1]);
        } else {
            setMentionQuery(null);
        }
    };

    React.useEffect(() => {
        if (mentionQuery === null) {
            setMentionSuggestions([]);
            return;
        }
    
        setLoadingSuggestions(true);
        const debounce = setTimeout(() => {
            getUserMentionSuggestions(mentionQuery).then(users => {
                if (Array.isArray(users)) {
                    setMentionSuggestions(users);
                }
            }).finally(() => {
                setLoadingSuggestions(false);
            });
        }, 300);

        return () => clearTimeout(debounce);
    }, [mentionQuery]);

    const handleMentionSelect = (username: string) => {
        const textarea = textareaRef.current;
        if (!textarea) return;
    
        const cursorPosition = textarea.selectionStart;
        const textBeforeCursor = content.substring(0, cursorPosition);
        
        const newContent = textBeforeCursor.replace(/@(\w*)$/, `@${username} `) + content.substring(cursorPosition);
        
        setContent(newContent);
        setMentionQuery(null);
        setMentionSuggestions([]);
    
        setTimeout(() => {
            if(textareaRef.current){
                textareaRef.current.focus();
                const newCursorPosition = textBeforeCursor.replace(/@(\w*)$/, `@${username} `).length;
                textareaRef.current.setSelectionRange(newCursorPosition, newCursorPosition);
            }
        }, 0);
    };

    const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        if (file.size > 1 * 1024 * 1024) {
            toast({
                variant: "destructive",
                title: "Imagen demasiado grande",
                description: "Por favor, elige una imagen de menos de 1MB.",
            });
            return;
        }

        const reader = new FileReader();
        reader.onloadend = () => {
            setImageUrl(reader.result as string);
        };
        reader.readAsDataURL(file);
    };

    const handleRemoveImage = () => {
        setImageUrl('');
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    };

    // Poll handlers
    const handleAddOption = () => {
        if (pollOptions.length < 10) {
            setPollOptions([...pollOptions, '']);
        }
    };
    
    const handleRemoveOption = (index: number) => {
        if (pollOptions.length > 2) {
            setPollOptions(pollOptions.filter((_, i) => i !== index));
        }
    };
    
    const handleOptionChange = (index: number, value: string) => {
        const newOptions = [...pollOptions];
        newOptions[index] = value;
        setPollOptions(newOptions);
    };

    if (!profile || !activeForum) return null;

    return (
        <Card>
            <CardContent className="p-4">
                <form ref={formRef} action={handleCreatePost} className="space-y-4">
                    <div className="flex gap-4">
                        <Avatar>
                            <AvatarImage src={profile.photoURL || ''} alt={profile.username || 'Avatar'} />
                            <AvatarFallback>{profile.username?.charAt(0) || 'U'}</AvatarFallback>
                        </Avatar>
                        <div className="flex-grow space-y-2 relative">
                             <Textarea
                                ref={textareaRef}
                                name="content"
                                value={content}
                                onChange={handleContentChange}
                                placeholder={`Publicando en ${activeForum.name}... ¿Qué estás pensando, ${profile.username || 'crack'}?`}
                                className="!bg-transparent !border-0 !p-0 !text-base !shadow-none !outline-none !ring-0 focus:!ring-0 min-h-[60px] md:!text-sm !resize-none text-foreground placeholder:text-muted-foreground"
                                maxLength={500}
                            />

                            {(mentionQuery !== null && (loadingSuggestions || mentionSuggestions.length > 0)) && (
                                <Card className="absolute z-10 w-full mt-1 shadow-lg max-h-48 overflow-y-auto">
                                    <CardContent className="p-1">
                                        {loadingSuggestions && (
                                            <div className="p-2 text-sm text-muted-foreground text-center flex items-center justify-center gap-2">
                                                <Loader2 className="h-4 w-4 animate-spin" />
                                                Buscando...
                                            </div>
                                        )}
                                        {!loadingSuggestions && mentionSuggestions.length > 0 && (
                                            <ul className="space-y-1">
                                                {mentionSuggestions.map(user => (
                                                    <li key={user.uid}>
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            className="w-full h-auto justify-start p-2 gap-2"
                                                            onClick={() => handleMentionSelect(user.username)}
                                                        >
                                                            <Avatar className="h-6 w-6">
                                                                <AvatarImage src={user.photoURL || ''} alt={user.username} />
                                                                <AvatarFallback>{user.username.charAt(0)}</AvatarFallback>
                                                            </Avatar>
                                                            <div className="text-left">
                                                                <p className="font-semibold text-sm">{user.displayName}</p>
                                                                <p className="text-xs text-muted-foreground">@{user.username}</p>
                                                            </div>
                                                        </Button>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                    </CardContent>
                                </Card>
                            )}

                            {imageUrl && (
                                <div className="relative mt-2 group w-full max-w-xs">
                                    <div className="relative aspect-video rounded-lg overflow-hidden border">
                                        <NextImage src={imageUrl} alt="Vista previa de imagen" fill className="object-cover" />
                                    </div>
                                    <Button 
                                        type="button" 
                                        variant="destructive" 
                                        size="icon" 
                                        className="absolute top-1 right-1 h-6 w-6 z-10 opacity-0 group-hover:opacity-100 transition-opacity"
                                        onClick={handleRemoveImage}
                                    >
                                        <Trash2 className="h-3 w-3" />
                                        <span className="sr-only">Eliminar imagen</span>
                                    </Button>
                                </div>
                            )}

                             {showPollCreator && (
                                <div className="space-y-3 p-3 border rounded-lg bg-secondary/30 mt-2">
                                    <div>
                                        <Label htmlFor="poll-question">Pregunta de la Encuesta</Label>
                                        <Input id="poll-question" value={pollQuestion} onChange={(e) => setPollQuestion(e.target.value)} placeholder="Ej: ¿Quién ganará?" maxLength={200} />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Opciones</Label>
                                        {pollOptions.map((option, index) => (
                                            <div key={index} className="flex items-center gap-2">
                                                <Input value={option} onChange={(e) => handleOptionChange(index, e.target.value)} placeholder={`Opción ${index + 1}`} maxLength={100} />
                                                {pollOptions.length > 2 && (
                                                    <Button type="button" variant="ghost" size="icon" onClick={() => handleRemoveOption(index)}>
                                                        <X className="h-4 w-4" />
                                                    </Button>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                    {pollOptions.length < 10 && (
                                        <Button type="button" variant="outline" size="sm" onClick={handleAddOption}>
                                            <Plus className="h-4 w-4 mr-1" /> Añadir Opción
                                        </Button>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                    <Separator />
                    <div className="flex justify-between items-center">
                        <div className="flex items-center">
                            <input type="file" ref={fileInputRef} onChange={handleFileSelect} accept="image/*" className="hidden" />
                            <Button type="button" variant="ghost" size="icon" aria-label="Añadir imagen" onClick={() => fileInputRef.current?.click()}>
                                <ImageIcon className="text-muted-foreground" />
                            </Button>
                            {canCreatePoll && (
                                <Button type="button" variant="ghost" size="icon" aria-label="Añadir encuesta" onClick={() => setShowPollCreator(!showPollCreator)}>
                                    <ListOrdered className={cn("text-muted-foreground", showPollCreator && "text-primary")} />
                                </Button>
                            )}
                        </div>

                        <div className="flex items-center gap-4">
                            <span className="text-sm text-muted-foreground">{content.length} / 500</span>
                            <SubmitButton disabled={isPostEmpty}>Publicar</SubmitButton>
                        </div>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}

export function CreateReplyForm({ threadId, forumSlug, parentId, onSuccess, isNested = false }: { threadId: string, forumSlug: string, parentId?: string | null, onSuccess?: () => void, isNested?: boolean }) {
    const { profile } = useAuth();
    const { toast } = useToast();
    const formRef = React.useRef<HTMLFormElement>(null);
    const textareaRef = React.useRef<HTMLTextAreaElement>(null);
    const [content, setContent] = React.useState('');

    const [mentionQuery, setMentionQuery] = React.useState<string | null>(null);
    const [mentionSuggestions, setMentionSuggestions] = React.useState<UserDbProfile[]>([]);
    const [loadingSuggestions, setLoadingSuggestions] = React.useState(false);

    const handleCreatePost = async (formData: FormData) => {
        if (!profile) {
            toast({ variant: "destructive", title: "Debes iniciar sesión para responder." });
            return;
        }

        formData.set('content', content);
        if (parentId) {
            formData.append('parentId', parentId);
        }

        const author = { uid: profile.uid, username: profile.username, image: profile.photoURL || '', role: profile.role };
        formData.append('author', JSON.stringify(author));
        formData.append('threadId', threadId);
        formData.append('forumSlug', forumSlug);
        
        const result = await createPostAction(formData);

        if (result.success) {
            formRef.current?.reset();
            setContent('');
            onSuccess?.();
        } else {
            toast({ variant: "destructive", title: "Error al responder", description: result.error?.fieldErrors?.content?.[0] || 'Ocurrió un error.' });
        }
    }

    const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const value = e.target.value;
        setContent(value);

        const cursorPosition = e.target.selectionStart;
        const textBeforeCursor = value.substring(0, cursorPosition);
        const mentionMatch = textBeforeCursor.match(/@(\w*)$/);

        if (mentionMatch) {
            setMentionQuery(mentionMatch[1]);
        } else {
            setMentionQuery(null);
        }
    };

    React.useEffect(() => {
        if (mentionQuery === null) {
            setMentionSuggestions([]);
            return;
        }
    
        setLoadingSuggestions(true);
        const debounce = setTimeout(() => {
            getUserMentionSuggestions(mentionQuery).then(users => {
                if (Array.isArray(users)) {
                    setMentionSuggestions(users);
                }
            }).finally(() => {
                setLoadingSuggestions(false);
            });
        }, 300);

        return () => clearTimeout(debounce);
    }, [mentionQuery]);

    const handleMentionSelect = (username: string) => {
        const textarea = textareaRef.current;
        if (!textarea) return;
    
        const cursorPosition = textarea.selectionStart;
        const textBeforeCursor = content.substring(0, cursorPosition);
        
        const newContent = textBeforeCursor.replace(/@(\w*)$/, `@${username} `) + content.substring(cursorPosition);
        
        setContent(newContent);
        setMentionQuery(null);
        setMentionSuggestions([]);
    
        setTimeout(() => {
            if(textareaRef.current){
                textareaRef.current.focus();
                const newCursorPosition = textBeforeCursor.replace(/@(\w*)$/, `@${username} `).length;
                textareaRef.current.setSelectionRange(newCursorPosition, newCursorPosition);
            }
        }, 0);
    };
    
    return (
        <AuthGate message="Inicia sesión para responder.">
            <form ref={formRef} action={handleCreatePost} className="flex gap-4 items-start">
                 {!isNested && (
                    <Avatar className="h-8 w-8">
                        <AvatarImage src={profile?.photoURL || ''} alt={profile?.username || 'Avatar'}/>
                        <AvatarFallback>{profile?.username?.charAt(0) || 'U'}</AvatarFallback>
                    </Avatar>
                 )}
                <div className={cn("flex-grow space-y-2 relative", isNested && "w-full")}>
                    <Textarea
                        ref={textareaRef}
                        name="content"
                        value={content}
                        onChange={handleContentChange}
                        placeholder="Escribe tu respuesta..."
                        required
                        className="!bg-transparent !border-0 !p-0 !text-base !shadow-none !outline-none !ring-0 focus:!ring-0 min-h-[40px] md:!text-sm !resize-none text-foreground placeholder:text-muted-foreground"
                    />
                    {parentId && <input type="hidden" name="parentId" value={parentId} />}


                    {(mentionQuery !== null && (loadingSuggestions || mentionSuggestions.length > 0)) && (
                        <Card className="absolute z-10 w-full bottom-full mb-1 shadow-lg max-h-48 overflow-y-auto">
                            <CardContent className="p-1">
                                {loadingSuggestions && (
                                    <div className="p-2 text-sm text-muted-foreground text-center flex items-center justify-center gap-2">
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                        Buscando...
                                    </div>
                                )}
                                {!loadingSuggestions && mentionSuggestions.length > 0 && (
                                    <ul className="space-y-1">
                                        {mentionSuggestions.map(user => (
                                            <li key={user.uid}>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    className="w-full h-auto justify-start p-2 gap-2"
                                                    onClick={() => handleMentionSelect(user.username)}
                                                >
                                                    <Avatar className="h-6 w-6">
                                                        <AvatarImage src={user.photoURL || ''} alt={user.username} />
                                                        <AvatarFallback>{user.username.charAt(0)}</AvatarFallback>
                                                    </Avatar>
                                                    <div className="text-left">
                                                        <p className="font-semibold text-sm">{user.displayName}</p>
                                                        <p className="text-xs text-muted-foreground">@{user.username}</p>
                                                    </div>
                                                </Button>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </CardContent>
                        </Card>
                    )}

                    <div className="flex justify-end gap-2">
                        {isNested && <Button type="button" variant="ghost" size="sm" onClick={onSuccess}>Cancelar</Button>}
                        <SubmitButton size="sm">Responder</SubmitButton>
                    </div>
                </div>
            </form>
        </AuthGate>
    )
}
