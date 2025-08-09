'use client';

import * as React from 'react';
import type { Report } from '@/lib/types';
import Link from 'next/link';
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
import { ShieldCheck, Trash2, Link as LinkIcon, FileText } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { handleReportAction } from '@/app/admin/dashboard/actions';
import { Badge } from '@/components/ui/badge';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';

interface ReportManagementProps {
  reports: Report[];
}

const TimeAgo = ({ dateString }: { dateString: string }) => {
  const [timeAgo, setTimeAgo] = React.useState('');
  
  React.useEffect(() => {
    if (dateString) {
      setTimeAgo(formatDistanceToNow(new Date(dateString), { locale: es, addSuffix: true }));
    }
  }, [dateString]);
  
  return <>{timeAgo}</>;
};

export default function ReportManagement({ reports: initialReports }: ReportManagementProps) {
  const [reports, setReports] = React.useState(initialReports);
  const { toast } = useToast();

  const handleAction = async (report: Report, actionType: 'dismiss' | 'resolve') => {
    const formData = new FormData();
    formData.append('reportId', report.id);
    formData.append('threadId', report.threadId);
    formData.append('forumSlug', report.threadForumSlug);
    formData.append('actionType', actionType);
    
    const result = await handleReportAction(formData);

    if (result.success) {
      toast({
        title: 'Acción completada',
        description: `La denuncia ha sido ${actionType === 'dismiss' ? 'desestimada' : 'resuelta'}.`,
      });
      // Optimistically remove from UI
      setReports(prev => prev.filter(r => r.id !== report.id));
    } else {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: (result.error as any)?.formErrors?.join(', ') || 'No se pudo completar la acción.',
      });
    }
  };

  const pendingReports = reports.filter(r => r.status === 'pending');

  return (
    <div className="border rounded-lg">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Publicación Denunciada</TableHead>
            <TableHead>Motivo</TableHead>
            <TableHead className="hidden md:table-cell">Denunciado por</TableHead>
            <TableHead className="hidden lg:table-cell">Fecha</TableHead>
            <TableHead>Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {pendingReports.length > 0 ? (
            pendingReports.map((report) => (
              <TableRow key={report.id}>
                <TableCell className="font-medium max-w-xs">
                  <div className='flex items-center gap-2'>
                    <p className='truncate italic'>"{report.threadContentPreview}..."</p>
                    <Button variant="ghost" size="icon" className="h-7 w-7 flex-shrink-0" asChild>
                      <Link href={`/foro/${report.threadForumSlug}/${report.threadId}`} target="_blank" rel="noopener noreferrer" title="Ver publicación">
                        <LinkIcon className="h-4 w-4" />
                      </Link>
                    </Button>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{report.reason}</Badge>
                </TableCell>
                <TableCell className="hidden md:table-cell">{report.reporterUsername}</TableCell>
                <TableCell className="hidden lg:table-cell">
                  <TimeAgo dateString={report.createdAt} />
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-2">
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="outline" size="sm" className="bg-green-500/10 text-green-700 border-green-500/20 hover:bg-green-500/20 hover:text-green-800">
                            <ShieldCheck className="mr-2 h-4 w-4" />
                            Desestimar
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>¿Desestimar esta denuncia?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Esto marcará la denuncia como revisada y la quitará de la lista de pendientes. La publicación original no será afectada.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleAction(report, 'dismiss')}>
                            Confirmar
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>

                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                         <Button variant="destructive" size="sm">
                            <Trash2 className="mr-2 h-4 w-4" />
                            Eliminar Publicación
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>¿Eliminar la publicación y resolver?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Esta acción eliminará permanentemente la publicación denunciada y todas sus respuestas. Esta acción no se puede deshacer.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleAction(report, 'resolve')}>
                            Confirmar y Eliminar
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </TableCell>
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={5} className="h-24 text-center">
                No hay denuncias pendientes.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
