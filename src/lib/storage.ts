import type { MediaItem } from '../types';

const STORAGE_KEY = 'kinoarchive_library_v1';

export function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatRuDate(isoDate: string | null): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(date.getTime())) return isoDate;

  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function loadLibrary(): MediaItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidMediaItem);
  } catch {
    return [];
  }
}

export function saveLibrary(items: MediaItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch (err) {
    console.error('Failed to save library to localStorage:', err);
  }
}

function isValidMediaItem(value: unknown): value is MediaItem {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.uid === 'string' &&
    typeof v.tmdbId === 'number' &&
    (v.mediaType === 'movie' || v.mediaType === 'tv') &&
    typeof v.title === 'string' &&
    (v.status === 'watched' || v.status === 'watchlist')
  );
}

export function exportLibraryJson(items: MediaItem[]): void {
  const watched = items
    .filter((it) => it.status === "watched")
    .sort((a, b) => Number(Boolean(b.isFavorite)) - Number(Boolean(a.isFavorite)));

  const lines = watched.map((it, idx) => {
    const ratingStr = it.rating ? ` — ${it.rating}/10` : "";
    const favStr = it.isFavorite ? " ❤️" : "";
    return `${idx + 1}. ${it.title}${ratingStr}${favStr}`;
  });

  const text = lines.length > 0
    ? lines.join("\n")
    : "Список просмотренных фильмов пока пуст.";

  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `filmy-${new Date().toISOString().slice(0, 10)}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseImportedJson(text: string): MediaItem[] {
  const parsed = JSON.parse(text) as unknown;

  let rawItems: unknown[] = [];
  if (Array.isArray(parsed)) {
    rawItems = parsed;
  } else if (
    parsed &&
    typeof parsed === 'object' &&
    Array.isArray((parsed as { items?: unknown[] }).items)
  ) {
    rawItems = (parsed as { items: unknown[] }).items;
  } else {
    throw new Error('Неверный формат файла резервной копии');
  }

  const validItems: MediaItem[] = [];
  const nowIso = new Date().toISOString();

  for (const raw of rawItems) {
    if (!isValidMediaItem(raw)) continue;
    const item = raw as MediaItem;
    validItems.push({
      uid: item.uid || `${item.mediaType}-${item.tmdbId}`,
      tmdbId: item.tmdbId,
      mediaType: item.mediaType,
      title: item.title,
      originalTitle: typeof item.originalTitle === 'string' ? item.originalTitle : item.title,
      year: typeof item.year === 'string' ? item.year : '',
      posterPath: typeof item.posterPath === 'string' ? item.posterPath : null,
      tmdbRating: typeof item.tmdbRating === 'number' ? item.tmdbRating : 0,
      overview: typeof item.overview === 'string' ? item.overview : '',
      status: item.status,
      rating:
        typeof item.rating === 'number' && item.rating >= 1 && item.rating <= 10
          ? Math.round(item.rating)
          : null,
      note: typeof item.note === 'string' ? item.note : '',
      watchedAt:
        item.status === 'watched'
          ? typeof item.watchedAt === 'string' && item.watchedAt
            ? item.watchedAt
            : getTodayIsoDate()
          : null,
      addedAt: typeof item.addedAt === 'string' ? item.addedAt : nowIso,
      updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : nowIso,
    });
  }

  if (rawItems.length > 0 && validItems.length === 0) {
    throw new Error('В файле не найдено корректных записей фильмов или сериалов');
  }

  return validItems;
}
