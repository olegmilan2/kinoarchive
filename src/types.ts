export type MediaType = 'movie' | 'tv';

export type LibraryStatus = 'watched' | 'watchlist';

export interface TmdbSearchResult {
  id: number;
  media_type: 'movie' | 'tv' | 'person';
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  release_date?: string;
  first_air_date?: string;
  poster_path: string | null;
  backdrop_path?: string | null;
  vote_average: number;
  overview?: string;
}

export interface MediaItem {
  /** Composite key: `${mediaType}-${tmdbId}` */
  uid: string;
  tmdbId: number;
  mediaType: MediaType;
  title: string;
  originalTitle: string;
  year: string;
  posterPath: string | null;
  tmdbRating: number;
  overview: string;
  status: LibraryStatus;
  /** Personal rating 1..10, or null if not yet rated */
  rating: number | null;
  note: string;
  isFavorite?: boolean;
  runtimeMinutes?: number;
  /** YYYY-MM-DD for watched items */
  watchedAt: string | null;
  addedAt: string;
  updatedAt: string;
}

export interface ArchiveBackup {
  version: number;
  exportedAt: string;
  items: MediaItem[];
}
