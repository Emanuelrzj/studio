'use client';
import Link from 'next/link';
import type { Mention } from '@/lib/types';
import React from 'react';

interface PostContentProps {
  content: string;
  mentions?: Mention[];
}

export default function PostContent({ content, mentions }: PostContentProps) {
  if (!mentions || mentions.length === 0) {
    return <p className="text-foreground whitespace-pre-wrap">{content}</p>;
  }
  
  // Create a map for quick lookups
  const mentionMap = new Map(mentions.map(m => [m.username, m.uid]));
  
  // This regex is safer and handles more edge cases
  const mentionRegex = /@([a-zA-Z0-9_]{3,20})\b/g;

  // Split the content by the regex, keeping the delimiters
  const parts = content.split(mentionRegex);

  const renderedContent = parts.map((part, index) => {
    // Every second part in the resulting array from split() with a capturing group is the match
    if (index % 2 === 1) {
      const username = part;
      const uid = mentionMap.get(username);
      
      if (uid) {
        return (
          <Link
            key={index}
            href={`/profile/${uid}`}
            className="text-primary hover:underline font-medium"
            onClick={(e) => e.stopPropagation()}
          >
            @{username}
          </Link>
        );
      }
      return `@${username}`; // It looked like a mention but wasn't a valid user
    }
    return part; // This is a regular text part
  });

  return (
    <p className="text-foreground whitespace-pre-wrap">
      {renderedContent.map((el, i) => <React.Fragment key={i}>{el}</React.Fragment>)}
    </p>
  );
}
