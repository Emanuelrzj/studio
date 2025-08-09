'use client';

import * as React from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Twitter, Link as LinkIcon, Copy, Check } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import NextLink from 'next/link';

interface SocialShareProps {
  shareUrl: string;
  shareText: string;
  children: React.ReactNode;
}

const WhatsAppIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
        <title>WhatsApp</title>
        <path d="M17.472 14.382c-.297-.149-.88-.436-1.017-.487-.137-.05-.297-.074-.456.074-.16.149-.607.747-.744.896-.137.149-.274.174-.51.05a8.38 8.38 0 0 1-1.467-.863 8.784 8.784 0 0 1-1.01-1.157c-.124-.219-.05-.34.099-.448.125-.11.274-.274.41-.399.137-.125.174-.224.274-.374.099-.149.05-.274-.025-.399s-.51-.623-.707-.846a1.144 1.144 0 0 0-.896-.4A1.94 1.94 0 0 0 9.8 8.16C9.11 8.284 8.21 8.848 8.21 9.873c0 1.023.633 1.99 1.49 2.872.858.882 1.84 1.56 2.853 2.02.399.149.774.224 1.072.274.456.074.832.05 1.139-.099.356-.149.88-.747 1.017-1.498.137-.75.137-1.397.087-1.546-.05-.149-.248-.224-.51-.374zM12 2.02c-5.46 0-9.89 4.43-9.89 9.89 0 1.73.447 3.37.95 4.84l-1.02 3.73 3.81-1.002c1.42.793 3.01.95 4.65.95h.001c5.46 0 9.89-4.43 9.89-9.89s-4.43-9.89-9.89-9.89z" fill="currentColor"/>
    </svg>
);

export default function SocialShare({ shareUrl, shareText, children }: SocialShareProps) {
  const { toast } = useToast();
  const [isCopied, setIsCopied] = React.useState(false);
  
  if (!shareUrl) {
    return <>{children}</>; // Render the trigger but disabled-like behavior
  }

  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedText = encodeURIComponent(shareText.substring(0, 200) + '...');
  
  const twitterUrl = `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedText}`;
  const whatsappUrl = `https://api.whatsapp.com/send?text=${encodedText}%20${encodedUrl}`;
  
  const handleCopyLink = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(shareUrl).then(() => {
        setIsCopied(true);
        toast({ title: 'Enlace copiado al portapapeles.' });
        setTimeout(() => setIsCopied(false), 2000);
    });
  };

  return (
    <Popover>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent className="w-auto p-2">
        <div className="flex flex-col gap-1">
          <Button variant="ghost" asChild className="justify-start gap-2">
            <NextLink href={twitterUrl} target="_blank" rel="noopener noreferrer">
              <Twitter className="h-4 w-4" /> Twitter
            </NextLink>
          </Button>
          <Button variant="ghost" asChild className="justify-start gap-2">
             <NextLink href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                <WhatsAppIcon className="h-4 w-4" /> WhatsApp
            </NextLink>
          </Button>
           <Button variant="ghost" onClick={handleCopyLink} className="justify-start gap-2">
            {isCopied ? <Check className="h-4 w-4 text-green-500" /> : <LinkIcon className="h-4 w-4" />}
            {isCopied ? 'Copiado' : 'Copiar Enlace'}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}