import { useState } from 'react';
import { Film, Tv } from 'lucide-react';
import type { MediaType } from '../types';
import { getPosterUrl } from '../lib/tmdb';

interface PosterImageProps {
  posterPath: string | null | undefined;
  title: string;
  mediaType?: MediaType;
  size?: 'w185' | 'w342' | 'w500';
  className?: string;
}

export function PosterImage({
  posterPath,
  title,
  mediaType = 'movie',
  size = 'w342',
  className = '',
}: PosterImageProps) {
  const [hasError, setHasError] = useState(false);
  const url = getPosterUrl(posterPath, size);

  if (!url || hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-zinc-800 to-zinc-950 text-zinc-500 p-2 text-center select-none ${className}`}
      >
        {mediaType === 'tv' ? (
          <Tv className="w-6 h-6 mb-1 opacity-60" />
        ) : (
          <Film className="w-6 h-6 mb-1 opacity-60" />
        )}
        <span className="text-[10px] leading-tight line-clamp-2 opacity-70">{title}</span>
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={title}
      loading="lazy"
      decoding="async"
      onError={() => setHasError(true)}
      className={`object-cover bg-zinc-900 ${className}`}
    />
  );
}
