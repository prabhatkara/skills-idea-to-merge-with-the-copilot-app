import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BOOKMARKS_STORAGE_KEY,
  createSlug,
  formatBookmark,
  loadBookmarks,
  normalizeUrl,
} from '../src/lib/bookmarks.ts';

function storageWith(value) {
  return {
    getItem(key) {
      assert.equal(key, BOOKMARKS_STORAGE_KEY);
      return value;
    },
    setItem() {},
    removeItem() {},
  };
}

test('normalizes URLs with and without https to the same saved value', () => {
  assert.equal(normalizeUrl('https://www.example.com'), normalizeUrl('www.example.com'));
  assert.equal(normalizeUrl(' www.example.com/path '), 'https://www.example.com/path');
});

test('recovers from empty, corrupted, legacy, and non-array storage values', () => {
  for (const value of ['', '{', '"legacy bookmarks"', '{"url":"https://example.com"}', '42']) {
    assert.deepEqual(loadBookmarks(storageWith(value)).bookmarks, []);
  }

  assert.deepEqual(loadBookmarks(storageWith(null)).bookmarks, []);
  assert.deepEqual(
    loadBookmarks({
      ...storageWith(null),
      getItem() {
        throw new Error('Storage access denied');
      },
    }),
    { bookmarks: [], recovered: false, storageError: true },
  );
});

test('drops malformed saved records and normalizes valid legacy URLs', () => {
  const loaded = loadBookmarks(
    storageWith(
      JSON.stringify([
        { url: 'www.example.com', slug: 'mona-7fk2' },
        { url: 'javascript:alert(1)', slug: 'mona-7fk3' },
        { url: 'https://example.org', slug: 'not-a-slug' },
        { url: 'https://duplicate.example', slug: 'mona-7fk2' },
      ]),
    ),
  );

  assert.deepEqual(loaded, {
    bookmarks: [{ url: 'https://www.example.com/', slug: 'mona-7fk2' }],
    recovered: true,
    storageError: false,
  });
});

test('generates a short unique base62 slug', () => {
  const first = createSlug([], () => 0.5);
  const second = createSlug([{ url: 'https://example.com/', slug: first }], () => 0.5);

  assert.match(first, /^mona-[0-9A-Za-z]{4}$/);
  assert.notEqual(first, second);
});

test('formats a saved bookmark with the exact visible separator', () => {
  assert.equal(
    formatBookmark({ url: 'https://www.example.com/', slug: 'mona-7fk2' }),
    'https://www.example.com/ :: mona-7fk2',
  );
});
