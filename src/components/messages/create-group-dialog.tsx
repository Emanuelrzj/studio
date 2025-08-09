
'use client';

import * as React from 'react';
import {
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import type { UserDbProfile } from '@/lib/types';
import { searchUsers } from '@/lib/users';
import { ScrollArea } from '../ui/scroll-area';
import { Avatar, AvatarImage, AvatarFallback } from '../ui/avatar';
import { Loader2, UserPlus, X } from 'lucide-react';
import { Badge } from '../ui/badge';
import { createGroupConversationAction } from '@/app/messages/actions';
import { useRouter } from 'next/navigation';

interface CreateGroupDialogProps {
  onOpenChange: (open: boolean) => void;
}

function SuggestionItem({ user, onSelect }: { user: UserDbProfile, onSelect: (user: UserDbProfile) => void }) {
    return (
        <button
            type="button"
            className="w-full text-left p-2 hover:bg-accent rounded-md flex items-center gap-3"
            onClick={() => onSelect(user)}
        >
            <Avatar className="h-8 w-8">
                <AvatarImage src={user.photoURL || ''} alt={user.displayName || 'Avatar'} />
                <AvatarFallback>{user.displayName?.charAt(0).toUpperCase() || 'U'}</AvatarFallback>
            </Avatar>
            <div>
                <p className="font-semibold">{user.displayName}</p>
                <p className="text-sm text-muted-foreground">@{user.username}</p>
            </div>
        </button>
    );
}

export default function CreateGroupDialog({ onOpenChange }: CreateGroupDialogProps) {
  const [groupName, setGroupName] = React.useState('');
  const [searchTerm, setSearchTerm] = React.useState('');
  const [suggestions, setSuggestions] = React.useState<UserDbProfile[]>([]);
  const [selectedUsers, setSelectedUsers] = React.useState<UserDbProfile[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const { toast } = useToast();
  const { user } = useAuth();
  const router = useRouter();

  React.useEffect(() => {
    if (searchTerm.length < 2) {
      setSuggestions([]);
      return;
    }
    const debouncedSearch = setTimeout(() => {
      searchUsers(searchTerm).then(results => {
        // Filter out already selected users and the current user
        const selectedIds = new Set([...selectedUsers.map(u => u.uid), user?.uid]);
        setSuggestions(results.filter(u => !selectedIds.has(u.uid)));
      });
    }, 300);
    return () => clearTimeout(debouncedSearch);
  }, [searchTerm, selectedUsers, user]);

  const handleSelectUser = (userToAdd: UserDbProfile) => {
    setSelectedUsers(prev => [...prev, userToAdd]);
    setSearchTerm('');
    setSuggestions([]);
  };

  const handleRemoveUser = (userToRemove: UserDbProfile) => {
    setSelectedUsers(prev => prev.filter(u => u.uid !== userToRemove.uid));
  };
  
  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setIsLoading(true);

    const formData = new FormData();
    formData.append('creatorId', user.uid);
    formData.append('groupName', groupName);
    formData.append('participantIds', JSON.stringify(selectedUsers.map(u => u.uid)));

    const result = await createGroupConversationAction(formData);
    setIsLoading(false);
    
    if (result.success && result.conversationId) {
        toast({ title: '¡Grupo creado!', description: `Has creado el grupo "${groupName}".` });
        onOpenChange(false);
        router.push(`/messages/${result.conversationId}`);
    } else {
        toast({ variant: 'destructive', title: 'Error al crear el grupo', description: result.error || 'Ocurrió un error.' });
    }
  };


  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Crear Nuevo Grupo</DialogTitle>
        <DialogDescription>
          Añade un nombre y busca miembros para tu nuevo chat grupal.
        </DialogDescription>
      </DialogHeader>
      <form onSubmit={handleCreateGroup}>
        <div className="space-y-4 py-4">
          <div>
            <Label htmlFor="group-name">Nombre del Grupo</Label>
            <Input id="group-name" value={groupName} onChange={e => setGroupName(e.target.value)} required />
          </div>
          <div>
            <Label htmlFor="user-search">Añadir Miembros</Label>
            <Input id="user-search" placeholder="Buscar por nombre de usuario..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
          </div>
          {suggestions.length > 0 && (
            <ScrollArea className="h-40 border rounded-md">
                <div className="p-2">
                    {suggestions.map(u => <SuggestionItem key={u.uid} user={u} onSelect={handleSelectUser} />)}
                </div>
            </ScrollArea>
          )}
          {selectedUsers.length > 0 && (
            <div>
              <p className="text-sm font-medium mb-2">Miembros seleccionados:</p>
              <div className="flex flex-wrap gap-2">
                {selectedUsers.map(u => (
                  <Badge key={u.uid} variant="secondary">
                    {u.username}
                    <button type="button" onClick={() => handleRemoveUser(u)} className="ml-1.5 rounded-full hover:bg-background/20 p-0.5">
                        <X className="h-3 w-3"/>
                    </button>
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="secondary">Cancelar</Button>
          </DialogClose>
          <Button type="submit" disabled={isLoading || selectedUsers.length < 2}>
            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UserPlus className="mr-2 h-4 w-4" />}
            Crear Grupo
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
