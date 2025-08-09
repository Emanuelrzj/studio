
'use client';

import * as React from 'react';
import { useAuth } from '@/hooks/use-auth';
import type { Poll, ForumThread } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { voteOnPollAction } from '@/app/foro/actions';
import { usePathname } from 'next/navigation';
import { useFormStatus } from 'react-dom';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTransition } from 'react';

interface PollDisplayProps {
  thread: ForumThread;
  onUpdate?: (updatedThread: ForumThread) => void;
}

function PollSubmitButton() {
    const { pending } = useFormStatus();
    return (
        <Button type="submit" disabled={pending} size="sm" className="mt-2">
            {pending ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Votando...</> : 'Votar'}
        </Button>
    )
}

export default function PollDisplay({ thread, onUpdate }: PollDisplayProps) {
    const { user, profile, loading } = useAuth();
    const pathname = usePathname();
    const { toast } = useToast();
    const [isPending, startTransition] = useTransition();
    const [selectedOption, setSelectedOption] = React.useState<string | undefined>(undefined);
    
    if (!thread.poll) return null;

    const poll = thread.poll;
    const totalVotes = poll.options.reduce((acc, option) => acc + option.votes, 0);
    const userHasVoted = user && poll.votedBy?.includes(user.uid);

    const handleVoteSubmit = async (formData: FormData) => {
        if (!user || !profile) {
            toast({ variant: 'destructive', title: 'Debes iniciar sesión para votar.' });
            return;
        }
        if (selectedOption === undefined) {
            toast({ variant: 'destructive', title: 'Selecciona una opción para votar.' });
            return;
        }

        formData.append('threadId', thread.id);
        formData.append('optionIndex', selectedOption);
        formData.append('userId', user.uid);
        formData.append('currentPath', pathname);

        startTransition(async () => {
            const result = await voteOnPollAction(formData);
            if (result.success && result.updatedThread) {
                toast({ title: "¡Voto registrado!" });
                if (onUpdate) {
                    onUpdate(result.updatedThread);
                }
            } else {
                toast({ variant: 'destructive', title: "Error al votar", description: result.error || 'Ocurrió un error.' });
            }
        });
    };

    return (
        <div className="p-4 border rounded-lg bg-card mt-4">
            <h3 className="font-bold mb-2">{poll.question}</h3>
            {userHasVoted || !user ? (
                // Results view
                <div className="space-y-3">
                    {poll.options.map((option, index) => {
                        const percentage = totalVotes > 0 ? (option.votes / totalVotes) * 100 : 0;
                        return (
                            <div key={index}>
                                <div className="flex justify-between items-center mb-1 text-sm gap-4">
                                    <p className="font-medium truncate">{option.text}</p>
                                    <p className="text-muted-foreground flex-shrink-0">{Math.round(percentage)}% ({option.votes})</p>
                                </div>
                                <Progress value={percentage} className="h-2" />
                            </div>
                        )
                    })}
                </div>
            ) : (
                // Voting view
                <form action={handleVoteSubmit}>
                    <RadioGroup value={selectedOption} onValueChange={setSelectedOption}>
                        <div className="space-y-2">
                            {poll.options.map((option, index) => (
                                <Label key={index} htmlFor={`option-${index}`} className="flex items-center gap-3 p-2 border rounded-md cursor-pointer hover:bg-accent has-[:checked]:bg-accent has-[:checked]:border-primary">
                                    <RadioGroupItem value={String(index)} id={`option-${index}`} />
                                    <span>{option.text}</span>
                                </Label>
                            ))}
                        </div>
                    </RadioGroup>
                    <PollSubmitButton />
                </form>
            )}
            <p className="text-xs text-muted-foreground mt-3">{totalVotes} {totalVotes === 1 ? 'voto' : 'votos'} en total.</p>
        </div>
    );
}
