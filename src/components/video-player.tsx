'use client';

import { PlayCircle } from 'lucide-react';
import * as React from 'react';
import { cn } from "@/lib/utils";

interface VideoPlayerProps {
  src?: string;
}

const VideoPlayer = React.forwardRef<HTMLVideoElement, VideoPlayerProps>(({ src }, ref) => {
  const isDirectVideo = src && (
    src.endsWith('.mp4') || 
    src.endsWith('.webm') || 
    src.endsWith('.ogg')
  );

  return (
    <div className={cn("w-full h-full bg-muted/40 rounded-lg flex items-center justify-center text-muted-foreground relative overflow-hidden")}>
        {src ? (
            isDirectVideo ? (
                <video
                    ref={ref}
                    src={src}
                    className="w-full h-full object-cover"
                    controls
                    autoPlay
                    muted // Mute for autoplay to work reliably
                    playsInline
                />
            ) : (
                <iframe
                    src={src}
                    className="w-full h-full border-0"
                    allow="autoplay; encrypted-media; picture-in-picture"
                    allowFullScreen
                    title="Video Player"
                ></iframe>
            )
        ) : (
            <>
                <PlayCircle className="w-16 h-16" />
                <div className="absolute bottom-4 left-4 text-sm">
                    Video Player
                </div>
            </>
        )}
    </div>
  );
});

VideoPlayer.displayName = 'VideoPlayer';

export default VideoPlayer;
