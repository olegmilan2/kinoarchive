import type { MediaType, TmdbSearchResult } from '../types';

const TMDB_API_KEY = import.meta.env.VITE_TMDB_API_KEY;
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p';

export function getPosterUrl(
  posterPath: string | null | undefined,
  size: 'w185' | 'w342' | 'w500' = 'w342'
): string | null {
  if (!posterPath) return null;
  return `${TMDB_IMAGE_BASE}/${size}${posterPath}`;
}

export interface NormalizedTmdbItem {
  uid: string;
  tmdbId: number;
  mediaType: MediaType;
  title: string;
  originalTitle: string;
  year: string;
  posterPath: string | null;
  tmdbRating: number;
  overview: string;
}

export function normalizeTmdbResult(item: TmdbSearchResult): NormalizedTmdbItem | null {
  if (item.media_type !== 'movie' && item.media_type !== 'tv') {
    return null;
  }

  const title = (item.title || item.name || '').trim();
  if (!title) return null;

  const originalTitle = (item.original_title || item.original_name || title).trim();
  const dateStr = item.release_date || item.first_air_date || '';
  const year = dateStr.length >= 4 ? dateStr.slice(0, 4) : '';

  return {
    uid: `${item.media_type}-${item.id}`,
    tmdbId: item.id,
    mediaType: item.media_type,
    title,
    originalTitle,
    year,
    posterPath: item.poster_path ?? null,
    tmdbRating: typeof item.vote_average === 'number' ? Math.round(item.vote_average * 10) / 10 : 0,
    overview: (item.overview || '').trim(),
  };
}

export async function searchTmdbMulti(
  query: string,
  signal?: AbortSignal
): Promise<NormalizedTmdbItem[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  if (!TMDB_API_KEY) {
    throw new Error('Отсутствует переменная окружения VITE_TMDB_API_KEY');
  }

  const params = new URLSearchParams({
    api_key: TMDB_API_KEY,
    language: 'ru-RU',
    query: trimmed,
    include_adult: 'false',
    page: '1',
  });

  const response = await fetch(`${TMDB_BASE_URL}/search/multi?${params.toString()}`, {
    signal,
  });

  if (!response.ok) {
    throw new Error(`TMDB API error: ${response.status}`);
  }

  const data = (await response.json()) as { results?: TmdbSearchResult[] };
  const results = Array.isArray(data.results) ? data.results : [];

  const normalized: NormalizedTmdbItem[] = [];
  for (const raw of results) {
    const item = normalizeTmdbResult(raw);
    if (item) normalized.push(item);
    if (normalized.length >= 10) break;
  }

  return normalized;
}

export async function fetchSimilarMedia(
  tmdbId: number,
  mediaType: MediaType,
  signal?: AbortSignal
): Promise<NormalizedTmdbItem[]> {
  if (!TMDB_API_KEY || !tmdbId) return [];

  const params = new URLSearchParams({
    api_key: TMDB_API_KEY,
    language: 'ru-RU',
    page: '1',
  });

  const endpoint = `${TMDB_BASE_URL}/${mediaType}/${tmdbId}/recommendations?${params.toString()}`;
  const res = await fetch(endpoint, { signal });
  if (!res.ok) return [];

  const data = await res.json();
  const raw: TmdbSearchResult[] = Array.isArray(data?.results) ? data.results : [];

  const normalized: NormalizedTmdbItem[] = [];
  for (const r of raw) {
    const title = (r.title || r.name || '').trim();
    if (!title) continue;
    const originalTitle = (r.original_title || r.original_name || title).trim();
    const dateStr = r.release_date || r.first_air_date || '';
    const year = dateStr.length >= 4 ? dateStr.slice(0, 4) : '';
    normalized.push({
      uid: `${mediaType}-${r.id}`,
      tmdbId: r.id,
      mediaType,
      title,
      originalTitle,
      year,
      posterPath: r.poster_path ?? null,
      tmdbRating: typeof r.vote_average === 'number' ? Math.round(r.vote_average * 10) / 10 : 0,
      overview: (r.overview || '').trim(),
    });
    if (normalized.length >= 10) break;
  }
  return normalized;
}


export async function fetchMediaRuntime(tmdbId: number, mediaType: MediaType): Promise<number> {
  if (!TMDB_API_KEY || !tmdbId) return 0;
  const params = new URLSearchParams({ api_key: TMDB_API_KEY, language: "ru-RU" });
  const res = await fetch(`${TMDB_BASE_URL}/${mediaType}/${tmdbId}?${params.toString()}`);
  if (!res.ok) return 0;
  const data = await res.json();
  if (mediaType === "movie") {
    return typeof data?.runtime === "number" && data.runtime > 0 ? data.runtime : 110;
  }
  const epRun = Array.isArray(data?.episode_run_time) && data.episode_run_time.length > 0 ? data.episode_run_time[0] : 45;
  const episodes = typeof data?.number_of_episodes === "number" && data.number_of_episodes > 0 ? data.number_of_episodes : 10;
  return epRun * episodes;
}
