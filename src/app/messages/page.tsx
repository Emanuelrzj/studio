import { MessageSquare } from 'lucide-react';

export default function MessagesPage() {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground p-8">
      <MessageSquare className="h-16 w-16 mb-4" />
      <h2 className="text-xl font-semibold text-foreground">Selecciona una conversación</h2>
      <p>Elige una conversación de la lista para ver los mensajes o inicia una nueva desde el perfil de un usuario.</p>
    </div>
  );
}
