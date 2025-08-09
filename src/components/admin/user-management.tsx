'use client';

import * as React from 'react';
import type { UserDbProfile, Role } from '@/lib/types';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Ban, CheckCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { toggleUserBanAction, updateUserRoleAction } from '@/app/admin/dashboard/actions';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Dialog } from '@/components/ui/dialog';
import UserDetailDialog from './user-detail-dialog';

interface UserManagementProps {
  users: UserDbProfile[];
}

export default function UserManagement({ users }: UserManagementProps) {
  const { toast } = useToast();
  const [selectedUser, setSelectedUser] = React.useState<UserDbProfile | null>(null);

  const handleToggleBan = async (userId: string, currentStatus: boolean) => {
    const formData = new FormData();
    formData.append('userId', userId);
    formData.append('currentStatus', String(currentStatus));
    
    const result = await toggleUserBanAction(formData);

    if (result.success) {
      toast({
        title: `Usuario ${currentStatus ? 'desbaneado' : 'baneado'}`,
      });
    } else {
      toast({
        variant: 'destructive',
        title: 'Error al cambiar el estado del usuario',
        description: (result.error as any)?.formErrors?.join(', ') || 'Ocurrió un error.',
      });
    }
  };

  const handleRoleChange = async (userId: string, role: Role) => {
    const formData = new FormData();
    formData.append('userId', userId);
    formData.append('role', role);

    const result = await updateUserRoleAction(formData);

    if (result.success) {
      toast({ title: 'Rol de usuario actualizado' });
    } else {
      toast({
        variant: 'destructive',
        title: 'Error al actualizar el rol',
        description: (result.error as any)?.formErrors?.join(', ') || 'Ocurrió un error.',
      });
    }
  };

  return (
    <>
      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Usuario</TableHead>
              <TableHead className="hidden lg:table-cell text-center">Estado</TableHead>
              <TableHead className="hidden lg:table-cell text-center">Rol</TableHead>
              <TableHead>Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => (
              <TableRow key={user.uid}>
                <TableCell>
                  <button
                    onClick={() => setSelectedUser(user)}
                    className="flex items-center gap-3 text-left hover:bg-secondary/50 p-1 -m-1 rounded-md transition-colors w-full"
                  >
                    <Avatar className="h-9 w-9">
                        <AvatarImage src={user.photoURL || ''} alt={user.username} />
                        <AvatarFallback>{user.username ? user.username.charAt(0).toUpperCase() : 'U'}</AvatarFallback>
                    </Avatar>
                    <div className="grid gap-0.5">
                        <p className="font-semibold">{user.displayName}</p>
                        <p className="text-sm text-muted-foreground">@{user.username}</p>
                    </div>
                  </button>
                </TableCell>
                <TableCell className="hidden lg:table-cell text-center">
                  {user.isBanned ? (
                      <Badge variant="destructive">Baneado</Badge>
                  ) : (
                      <Badge variant="secondary">Activo</Badge>
                  )}
                </TableCell>
                <TableCell className="hidden lg:table-cell text-center">
                  <Badge variant="secondary" className={cn(
                      "capitalize",
                      user.role === 'admin' && 'bg-destructive text-destructive-foreground',
                      user.role === 'mod' && 'bg-blue-500 text-white',
                      user.role === 'vip' && 'bg-yellow-500 text-black'
                  )}>
                      {user.role || 'user'}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap items-center gap-2">
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant={user.isBanned ? 'secondary' : 'destructive'} size="sm">
                          {user.isBanned ? <CheckCircle className="mr-2 h-4 w-4" /> : <Ban className="mr-2 h-4 w-4" />}
                          {user.isBanned ? 'Desbanear' : 'Banear'}
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                          <AlertDialogDescription>
                            {user.isBanned 
                                ? "Esto permitirá que el usuario vuelva a acceder a la plataforma."
                                : "Esto impedirá que el usuario acceda a la plataforma. No se borrarán sus datos."
                            }
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleToggleBan(user.uid, user.isBanned || false)}>
                            Confirmar
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                    <Select defaultValue={user.role || 'user'} onValueChange={(value) => handleRoleChange(user.uid, value as Role)}>
                        <SelectTrigger className="w-[120px] h-9">
                            <SelectValue placeholder="Cambiar rol" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="user">Usuario</SelectItem>
                            <SelectItem value="vip">VIP</SelectItem>
                            <SelectItem value="mod">Mod</SelectItem>
                            <SelectItem value="admin">Admin</SelectItem>
                        </SelectContent>
                    </Select>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!selectedUser} onOpenChange={(open) => !open && setSelectedUser(null)}>
        {selectedUser && (
          <UserDetailDialog user={selectedUser} />
        )}
      </Dialog>
    </>
  );
}
