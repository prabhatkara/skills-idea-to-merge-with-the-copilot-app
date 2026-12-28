export const BOOKMARKS_STORAGE_KEY = 'mona-bookmarks';

const BASE62_ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const SLUG_SPACE = BASE62_ALPHABET.length ** 4;
const SLUG_PATTERN = /^mona-[0-9A-Za-z]{1,8}$/;

export type Bookmark = {
  url: string;
  slug: string;
};

export type StorageLike = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

export type BookmarkLoadResult = {
  bookmarks: Bookmark[];
  recovered: boolean;
  storageError: boolean;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toBookmark(value: unknown): Bookmark | undefined {
  if (!isRecord(value) || typeof value.url !== 'string' || typeof value.slug !== 'string') {
    return undefined;
  }

  if (!SLUG_PATTERN.test(value.slug)) return undefined;

  try {
    return { url: normalizeUrl(value.url), slug: value.slug };
  } catch {
    return undefined;
  }
}

export function normalizeUrl(value: string): string {
  const input = value.trim();
  if (!input) throw new TypeError('A URL is required.');

  const hasScheme = /^[a-z][a-z\d+.-]*:\/\//i.test(input);
  const candidate = input.startsWith('//')
    ? `https:${input}`
    : hasScheme
      ? input
      : `https://${input}`;
  const url = new URL(candidate);

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new TypeError('Only HTTP and HTTPS URLs are supported.');
  }

  return url.href;
}

export function loadBookmarks(storage: StorageLike): BookmarkLoadResult {
  let raw: string | null;
  try {
    raw = storage.getItem(BOOKMARKS_STORAGE_KEY);
  } catch {
    return { bookmarks: [], recovered: false, storageError: true };
  }

  if (raw === null) return { bookmarks: [], recovered: false, storageError: false };
  if (!raw.trim()) return { bookmarks: [], recovered: true, storageError: false };

  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return { bookmarks: [], recovered: true, storageError: false };
  }

  if (!Array.isArray(value)) {
    return { bookmarks: [], recovered: true, storageError: false };
  }

  const bookmarks: Bookmark[] = [];
  const slugs = new Set<string>();
  let recovered = false;

  for (const entry of value) {
    const bookmark = toBookmark(entry);
    if (!bookmark || slugs.has(bookmark.slug)) {
      recovered = true;
      continue;
    }

    if (!isRecord(entry) || entry.url !== bookmark.url) recovered = true;
    bookmarks.push(bookmark);
    slugs.add(bookmark.slug);
  }

  return { bookmarks, recovered, storageError: false };
}

function encodeBase62(value: number): string {
  let remaining = value;
  let encoded = '';

  do {
    encoded = BASE62_ALPHABET[remaining % BASE62_ALPHABET.length] + encoded;
    remaining = Math.floor(remaining / BASE62_ALPHABET.length);
  } while (remaining > 0);

  return encoded.padStart(4, '0');
}

export function createSlug(bookmarks: readonly Bookmark[], random = Math.random): string {
  const used = new Set(bookmarks.map(({ slug }) => slug));
  if (used.size >= SLUG_SPACE) throw new RangeError('All short slugs are in use.');

  const sample = random();
  if (!Number.isFinite(sample) || sample < 0 || sample >= 1) {
    throw new RangeError('The slug random source must return a value from 0 to less than 1.');
  }

  const start = Math.floor(sample * SLUG_SPACE);
  for (let offset = 0; offset <= used.size; offset += 1) {
    const slug = `mona-${encodeBase62((start + offset) % SLUG_SPACE)}`;
    if (!used.has(slug)) return slug;
  }

  throw new RangeError('Could not generate an unused short slug.');
}

export function formatBookmark(bookmark: Bookmark): string {
  return `${bookmark.url} :: ${bookmark.slug}`;
}

export function saveBookmarks(storage: StorageLike, bookmarks: readonly Bookmark[]): boolean {
  try {
    storage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(bookmarks));
    return true;
  } catch {
    return false;
  }
}
