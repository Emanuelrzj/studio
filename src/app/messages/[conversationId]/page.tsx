import ChatWindow from '@/components/messages/chat-window';

interface ChatPageProps {
  params: {
    conversationId: string;
  };
}

export default async function ChatPage({ params }: ChatPageProps) {
  const { conversationId } = params;

  // The page now only needs to pass the ID.
  // ChatWindow will handle all data fetching and real-time updates.
  return (
    <ChatWindow
      conversationId={conversationId}
    />
  );
}
