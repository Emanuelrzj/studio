'use client';

import * as React from 'react';

interface TwitchChatProps {
  channel: string;
}

export default function TwitchChat({ channel }: TwitchChatProps) {
  const [parentDomain, setParentDomain] = React.useState('');

  React.useEffect(() => {
    // This runs only on the client, after the component mounts
    setParentDomain(window.location.hostname);
  }, []);

  if (!parentDomain) {
    // Render nothing on the server and during the initial client render
    return <div className="w-full h-full bg-muted/20 animate-pulse rounded-lg"></div>;
  }
  
  const src = `https://www.twitch.tv/embed/${channel}/chat?parent=${parentDomain}&darkpopout`;

  return (
    <div className="w-full h-full rounded-lg">
      <iframe
        src={src}
        height="100%"
        width="100%"
        className='border-none'
        title={`Twitch Chat for ${channel}`}
      ></iframe>
    </div>
  );
}
