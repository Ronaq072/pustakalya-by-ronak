import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Simple bounded LRU caches for catalog queries and full-text books
const CATALOG_CACHE_LIMIT = 120;
const TEXT_CACHE_LIMIT = 24;
const CATALOG_TTL_MS = 1000 * 60 * 30; // 30 min

interface CachedCatalog {
  timestamp: number;
  data: unknown;
}

interface CachedBookText {
  id: number;
  title: string;
  authors: string;
  rawText: string;
  cleanText: string;
  chaptersClean: { title: string; charIndex: number }[];
  chaptersRaw: { title: string; charIndex: number }[];
  sourceUrl: string;
  timestamp: number;
}

const catalogCache = new Map<string, CachedCatalog>();
const bookTextCache = new Map<number, CachedBookText>();
const bookMetaCache = new Map<number, { title: string; authors: string; gutenbergUrl: string }>();

function setCatalogCache(key: string, data: unknown): void {
  if (catalogCache.size >= CATALOG_CACHE_LIMIT) {
    const oldest = catalogCache.keys().next().value;
    if (oldest !== undefined) catalogCache.delete(oldest);
  }
  catalogCache.set(key, { timestamp: Date.now(), data });
}

function setTextCache(id: number, entry: CachedBookText): void {
  if (bookTextCache.has(id)) {
    bookTextCache.delete(id);
  } else if (bookTextCache.size >= TEXT_CACHE_LIMIT) {
    const oldest = bookTextCache.keys().next().value;
    if (oldest !== undefined) bookTextCache.delete(oldest);
  }
  bookTextCache.set(id, entry);
}

// Verified public-domain Project Gutenberg fallback index (used only if live catalog API is unreachable)
const VERIFIED_INDEX: Array<{
  id: number;
  title: string;
  author: string;
  birthYear: number | null;
  deathYear: number | null;
  category: string;
  subjects: string[];
  languages: string[];
  downloadCount: number;
}> = [
  { id: 1342, title: 'Pride and Prejudice', author: 'Austen, Jane', birthYear: 1775, deathYear: 1817, category: 'fiction', subjects: ['England -- Fiction', 'Love stories', 'Courtship -- Fiction'], languages: ['en'], downloadCount: 68500 },
  { id: 2701, title: 'Moby-Dick; or, The Whale', author: 'Melville, Herman', birthYear: 1819, deathYear: 1891, category: 'adventure', subjects: ['Whaling -- Fiction', 'Sea stories', 'Adventure stories'], languages: ['en'], downloadCount: 52000 },
  { id: 84, title: 'Frankenstein; Or, The Modern Prometheus', author: 'Shelley, Mary Wollstonecraft', birthYear: 1797, deathYear: 1851, category: 'horror', subjects: ['Gothic fiction', 'Horror tales', 'Science fiction'], languages: ['en'], downloadCount: 61000 },
  { id: 11, title: "Alice's Adventures in Wonderland", author: 'Carroll, Lewis', birthYear: 1832, deathYear: 1898, category: 'children', subjects: ['Fantasy fiction', 'Children -- Fiction'], languages: ['en'], downloadCount: 49000 },
  { id: 1661, title: 'The Adventures of Sherlock Holmes', author: 'Doyle, Arthur Conan', birthYear: 1859, deathYear: 1930, category: 'mystery', subjects: ['Detective and mystery stories', 'Holmes, Sherlock (Fictitious character)'], languages: ['en'], downloadCount: 42000 },
  { id: 345, title: 'Dracula', author: 'Stoker, Bram', birthYear: 1847, deathYear: 1912, category: 'horror', subjects: ['Horror tales', 'Gothic fiction', 'Vampires -- Fiction'], languages: ['en'], downloadCount: 38000 },
  { id: 174, title: 'The Picture of Dorian Gray', author: 'Wilde, Oscar', birthYear: 1854, deathYear: 1900, category: 'fiction', subjects: ['Gothic fiction', 'Conduct of life -- Fiction'], languages: ['en'], downloadCount: 37500 },
  { id: 98, title: 'A Tale of Two Cities', author: 'Dickens, Charles', birthYear: 1812, deathYear: 1870, category: 'history', subjects: ['Historical fiction', 'France -- History -- Revolution'], languages: ['en'], downloadCount: 36000 },
  { id: 1400, title: 'Great Expectations', author: 'Dickens, Charles', birthYear: 1812, deathYear: 1870, category: 'fiction', subjects: ['Bildungsromans', 'England -- Fiction'], languages: ['en'], downloadCount: 31000 },
  { id: 2600, title: 'War and Peace', author: 'Tolstoy, Leo, graf', birthYear: 1828, deathYear: 1910, category: 'history', subjects: ['Historical fiction', 'Napoleonic Wars -- Fiction'], languages: ['en'], downloadCount: 28000 },
  { id: 2554, title: 'Crime and Punishment', author: 'Dostoyevsky, Fyodor', birthYear: 1821, deathYear: 1881, category: 'psychology', subjects: ['Psychological fiction', 'Murder -- Fiction'], languages: ['en'], downloadCount: 35000 },
  { id: 35, title: 'The Time Machine', author: 'Wells, H. G.', birthYear: 1866, deathYear: 1946, category: 'science fiction', subjects: ['Science fiction', 'Time travel -- Fiction'], languages: ['en'], downloadCount: 22000 },
  { id: 36, title: 'The War of the Worlds', author: 'Wells, H. G.', birthYear: 1866, deathYear: 1946, category: 'science fiction', subjects: ['Science fiction', 'Imaginary wars and battles'], languages: ['en'], downloadCount: 24000 },
  { id: 1184, title: 'The Count of Monte Cristo', author: 'Dumas, Alexandre', birthYear: 1802, deathYear: 1870, category: 'adventure', subjects: ['Adventure stories', 'Revenge -- Fiction'], languages: ['en'], downloadCount: 34000 },
  { id: 1260, title: 'Jane Eyre: An Autobiography', author: 'Brontë, Charlotte', birthYear: 1816, deathYear: 1855, category: 'drama', subjects: ['Romance fiction', 'Gothic fiction'], languages: ['en'], downloadCount: 33000 },
  { id: 768, title: 'Wuthering Heights', author: 'Brontë, Emily', birthYear: 1818, deathYear: 1848, category: 'drama', subjects: ['Domestic fiction', 'Gothic fiction'], languages: ['en'], downloadCount: 27000 },
  { id: 43, title: 'The Strange Case of Dr. Jekyll and Mr. Hyde', author: 'Stevenson, Robert Louis', birthYear: 1850, deathYear: 1894, category: 'mystery', subjects: ['Horror tales', 'Psychological fiction'], languages: ['en'], downloadCount: 29000 },
  { id: 120, title: 'Treasure Island', author: 'Stevenson, Robert Louis', birthYear: 1850, deathYear: 1894, category: 'adventure', subjects: ['Pirates -- Fiction', 'Adventure stories'], languages: ['en'], downloadCount: 25000 },
  { id: 1497, title: 'The Republic', author: 'Plato', birthYear: -428, deathYear: -348, category: 'philosophy', subjects: ['Political science -- Early works to 1800', 'Justice', 'Utopias'], languages: ['en'], downloadCount: 29500 },
  { id: 2680, title: 'Meditations', author: 'Marcus Aurelius, Emperor of Rome', birthYear: 121, deathYear: 180, category: 'philosophy', subjects: ['Ethics', 'Stoics', 'Conduct of life'], languages: ['en'], downloadCount: 39000 },
  { id: 1232, title: 'The Prince', author: 'Machiavelli, Niccolò', birthYear: 1469, deathYear: 1527, category: 'politics', subjects: ['Political science -- Early works to 1800', 'Political ethics'], languages: ['en'], downloadCount: 31000 },
  { id: 1228, title: 'On the Origin of Species', author: 'Darwin, Charles', birthYear: 1809, deathYear: 1882, category: 'science', subjects: ['Evolution (Biology)', 'Natural selection'], languages: ['en'], downloadCount: 21500 },
  { id: 3300, title: 'An Inquiry into the Nature and Causes of the Wealth of Nations', author: 'Smith, Adam', birthYear: 1723, deathYear: 1790, category: 'economics', subjects: ['Economics -- Early works to 1800'], languages: ['en'], downloadCount: 16500 },
  { id: 132, title: 'The Art of War', author: 'Sunzi, active 6th century B.C.', birthYear: null, deathYear: null, category: 'politics', subjects: ['Military art and science -- Early works to 1800'], languages: ['en'], downloadCount: 26000 },
  { id: 1998, title: 'Thus Spake Zarathustra', author: 'Nietzsche, Friedrich Wilhelm', birthYear: 1844, deathYear: 1900, category: 'philosophy', subjects: ['Philosophy, German'], languages: ['en'], downloadCount: 22000 },
  { id: 4280, title: 'The Critique of Pure Reason', author: 'Kant, Immanuel', birthYear: 1724, deathYear: 1804, category: 'philosophy', subjects: ['Knowledge, Theory of', 'Reason'], languages: ['en'], downloadCount: 14200 },
  { id: 1727, title: 'The Odyssey', author: 'Homer', birthYear: null, deathYear: null, category: 'poetry', subjects: ['Epic poetry, Greek -- Translations into English', 'Mythology, Classical'], languages: ['en'], downloadCount: 33000 },
  { id: 6130, title: 'The Iliad', author: 'Homer', birthYear: null, deathYear: null, category: 'poetry', subjects: ['Epic poetry, Greek -- Translations into English', 'Trojan War'], languages: ['en'], downloadCount: 25000 },
  { id: 1322, title: 'Leaves of Grass', author: 'Whitman, Walt', birthYear: 1819, deathYear: 1892, category: 'poetry', subjects: ['Poetry', 'American poetry'], languages: ['en'], downloadCount: 18500 },
  { id: 8800, title: 'The Divine Comedy', author: 'Dante Alighieri', birthYear: 1265, deathYear: 1321, category: 'poetry', subjects: ['Epic poetry, Italian -- Translations into English'], languages: ['en'], downloadCount: 20500 },
  { id: 1513, title: 'Romeo and Juliet', author: 'Shakespeare, William', birthYear: 1564, deathYear: 1616, category: 'drama', subjects: ['Tragedies', 'Drama'], languages: ['en'], downloadCount: 54000 },
  { id: 1524, title: 'Hamlet, Prince of Denmark', author: 'Shakespeare, William', birthYear: 1564, deathYear: 1616, category: 'drama', subjects: ['Tragedies', 'Drama'], languages: ['en'], downloadCount: 39000 },
  { id: 1080, title: 'A Modest Proposal', author: 'Swift, Jonathan', birthYear: 1667, deathYear: 1745, category: 'humor', subjects: ['Satire', 'Essays'], languages: ['en'], downloadCount: 24000 },
  { id: 205, title: 'Walden, and On The Duty Of Civil Disobedience', author: 'Thoreau, Henry David', birthYear: 1817, deathYear: 1862, category: 'science', subjects: ['Natural history', 'Philosophy, American'], languages: ['en'], downloadCount: 27000 },
  { id: 244, title: 'A Study in Scarlet', author: 'Doyle, Arthur Conan', birthYear: 1859, deathYear: 1930, category: 'mystery', subjects: ['Detective and mystery stories'], languages: ['en'], downloadCount: 21000 },
  { id: 730, title: 'Oliver Twist', author: 'Dickens, Charles', birthYear: 1812, deathYear: 1870, category: 'fiction', subjects: ['Social problems -- Fiction', 'Orphans -- Fiction'], languages: ['en'], downloadCount: 23000 },
  { id: 46, title: 'A Christmas Carol in Prose', author: 'Dickens, Charles', birthYear: 1812, deathYear: 1870, category: 'fiction', subjects: ['Ghost stories', 'Christmas stories'], languages: ['en'], downloadCount: 41000 },
  { id: 219, title: 'Heart of Darkness', author: 'Conrad, Joseph', birthYear: 1857, deathYear: 1924, category: 'adventure', subjects: ['Psychological fiction', 'Africa -- Fiction'], languages: ['en'], downloadCount: 22000 },
  { id: 5200, title: 'Metamorphosis', author: 'Kafka, Franz', birthYear: 1883, deathYear: 1924, category: 'short stories', subjects: ['Psychological fiction', 'Short stories'], languages: ['en'], downloadCount: 38000 },
  { id: 16328, title: 'Beowulf', author: 'Unknown', birthYear: null, deathYear: null, category: 'mythology', subjects: ['Epic poetry, English (Old)', 'Monsters -- Poetry'], languages: ['en'], downloadCount: 20000 },
  { id: 2148, title: 'The Works of Edgar Allan Poe — Volume 2', author: 'Poe, Edgar Allan', birthYear: 1809, deathYear: 1849, category: 'short stories', subjects: ['Horror tales', 'Short stories'], languages: ['en'], downloadCount: 19000 },
  { id: 2591, title: "Grimms' Fairy Tales", author: 'Grimm, Jacob & Wilhelm', birthYear: 1785, deathYear: 1863, category: 'children', subjects: ['Fairy tales -- Germany', 'Folklore'], languages: ['en'], downloadCount: 28000 },
  { id: 145, title: 'Middlemarch', author: 'Eliot, George', birthYear: 1819, deathYear: 1880, category: 'fiction', subjects: ['Domestic fiction', 'England -- Fiction'], languages: ['en'], downloadCount: 21500 },
  { id: 28054, title: 'The Brothers Karamazov', author: 'Dostoyevsky, Fyodor', birthYear: 1821, deathYear: 1881, category: 'philosophy', subjects: ['Psychological fiction', 'Fathers and sons -- Fiction'], languages: ['en'], downloadCount: 24500 },
  { id: 514, title: 'Little Women', author: 'Alcott, Louisa May', birthYear: 1832, deathYear: 1888, category: 'children', subjects: ['Domestic fiction', 'Family life -- New England'], languages: ['en'], downloadCount: 27000 },
  { id: 74, title: 'The Adventures of Tom Sawyer', author: 'Twain, Mark', birthYear: 1835, deathYear: 1910, category: 'adventure', subjects: ['Boys -- Fiction', 'Humor'], languages: ['en'], downloadCount: 29000 },
  { id: 76, title: 'Adventures of Huckleberry Finn', author: 'Twain, Mark', birthYear: 1835, deathYear: 1910, category: 'humor', subjects: ['Adventure stories', 'Humor'], languages: ['en'], downloadCount: 26000 },
  { id: 23, title: 'Narrative of the Life of Frederick Douglass', author: 'Douglass, Frederick', birthYear: 1818, deathYear: 1895, category: 'biography', subjects: ['Autobiography', 'Slavery -- United States'], languages: ['en'], downloadCount: 23500 },
  { id: 20203, title: 'Autobiography of Benjamin Franklin', author: 'Franklin, Benjamin', birthYear: 1706, deathYear: 1790, category: 'biography', subjects: ['Autobiography', 'United States -- History'], languages: ['en'], downloadCount: 16500 },
  { id: 21076, title: 'The First Six Books of the Elements of Euclid', author: 'Euclid', birthYear: null, deathYear: null, category: 'mathematics', subjects: ['Geometry -- Early works to 1800', 'Mathematics'], languages: ['en'], downloadCount: 12000 },
  { id: 28233, title: 'Philosophiae Naturalis Principia Mathematica (English)', author: 'Newton, Isaac', birthYear: 1642, deathYear: 1727, category: 'mathematics', subjects: ['Mechanics', 'Physics', 'Mathematics'], languages: ['en'], downloadCount: 11200 },
  { id: 5001, title: 'Relativity: The Special and General Theory', author: 'Einstein, Albert', birthYear: 1879, deathYear: 1955, category: 'science', subjects: ['Relativity (Physics)', 'Space and time'], languages: ['en'], downloadCount: 18800 },
  { id: 10007, title: 'Around the World in Eighty Days', author: 'Verne, Jules', birthYear: 1828, deathYear: 1905, category: 'travel', subjects: ['Voyages around the world -- Fiction', 'Adventure'], languages: ['en'], downloadCount: 14500 },
  { id: 164, title: 'Twenty Thousand Leagues under the Sea', author: 'Verne, Jules', birthYear: 1828, deathYear: 1905, category: 'travel', subjects: ['Science fiction', 'Voyages and travels'], languages: ['en'], downloadCount: 19400 },
  { id: 14591, title: 'The Art of Painting', author: 'Leonardo da Vinci', birthYear: 1452, deathYear: 1519, category: 'art', subjects: ['Painting', 'Art -- Early works to 1800'], languages: ['en'], downloadCount: 9800 },
  { id: 7370, title: 'Second Treatise of Government', author: 'Locke, John', birthYear: 1632, deathYear: 1704, category: 'politics', subjects: ['Political science', 'Liberty'], languages: ['en'], downloadCount: 19000 },
  { id: 8492, title: 'The King in Yellow', author: 'Chambers, Robert W.', birthYear: 1865, deathYear: 1933, category: 'horror', subjects: ['Horror tales', 'Short stories'], languages: ['en'], downloadCount: 17000 },
  { id: 3296, title: 'The Confessions of St. Augustine', author: 'Saint Augustine', birthYear: 354, deathYear: 430, category: 'classical', subjects: ['Christian literature, Early', 'Autobiography'], languages: ['en'], downloadCount: 15800 },
  { id: 1952, title: 'The Yellow Wallpaper', author: 'Gilman, Charlotte Perkins', birthYear: 1860, deathYear: 1935, category: 'short stories', subjects: ['Psychological fiction', 'Short stories'], languages: ['en'], downloadCount: 34000 },
  { id: 2542, title: "A Doll's House", author: 'Ibsen, Henrik', birthYear: 1828, deathYear: 1906, category: 'drama', subjects: ['Norwegian drama -- Translations into English'], languages: ['en'], downloadCount: 20100 },
];

interface GutendexAuthor {
  name: string;
  birth_year?: number | null;
  death_year?: number | null;
}

interface GutendexBook {
  id: number;
  title: string;
  authors?: GutendexAuthor[];
  subjects?: string[];
  bookshelves?: string[];
  languages?: string[];
  download_count?: number;
  formats?: Record<string, string>;
}

function mapGutendexBook(book: GutendexBook, fallbackCategory: string) {
  const formats = book.formats ?? {};
  const textUrl =
    formats['text/plain; charset=utf-8'] ||
    formats['text/plain; charset=us-ascii'] ||
    formats['text/plain'] ||
    `https://www.gutenberg.org/cache/epub/${book.id}/pg${book.id}.txt`;
  const coverUrl = formats['image/jpeg'] || null;

  return {
    id: book.id,
    title: book.title || 'Untitled Volume',
    authors: (book.authors ?? []).map((a) => ({
      name: a.name,
      birthYear: a.birth_year ?? null,
      deathYear: a.death_year ?? null,
    })),
    subjects: (book.subjects ?? []).slice(0, 6),
    bookshelves: (book.bookshelves ?? []).slice(0, 4),
    languages: book.languages ?? ['en'],
    downloadCount: book.download_count ?? 0,
    coverUrl,
    textUrl,
    gutenbergUrl: `https://www.gutenberg.org/ebooks/${book.id}`,
    category: fallbackCategory || (book.bookshelves?.[0] ?? book.subjects?.[0] ?? 'General'),
  };
}

async function fetchWithTimeout(url: string, timeoutMs = 9500): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'AthenaeumLibrary/1.0 (+public-domain-reader)',
        Accept: 'application/json, text/plain, */*',
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

function extractGutenbergBody(rawText: string): string {
  const startMatch = rawText.match(/\*\*\*\s*START OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[^\r\n]*\*\*\*/i);
  const endMatch = rawText.match(/\*\*\*\s*END OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[^\r\n]*\*\*\*/i);

  let start = 0;
  let end = rawText.length;

  if (startMatch && startMatch.index !== undefined) {
    start = startMatch.index + startMatch[0].length;
  }
  if (endMatch && endMatch.index !== undefined && endMatch.index > start) {
    end = endMatch.index;
  }

  return rawText.slice(start, end).replace(/^\s+/, '').replace(/\s+$/, '');
}

function detectChapters(text: string): { title: string; charIndex: number }[] {
  const chapters: { title: string; charIndex: number }[] = [];
  const lines = text.split('\n');
  let offset = 0;
  const pattern = /^(?:(?:CHAPTER|BOOK|PART|ACT|CANTO|LETTER|VOLUME|PROLOGUE|EPILOGUE|INTRODUCTION|PREFACE|SECTION)\b[^\n]{0,70}|[IVXLCDM]+\.\s+[A-Z][^\n]{0,60})$/;

  let lastOffset = -1200;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    if (
      trimmed.length >= 3 &&
      trimmed.length <= 76 &&
      pattern.test(trimmed) &&
      offset - lastOffset >= 900
    ) {
      // Avoid table-of-contents lines packed tightly together
      const nextLine = (lines[i + 1] ?? '').trim();
      const prevLine = (lines[i - 1] ?? '').trim();
      const isSpaced = prevLine === '' || nextLine === '' || /^CHAPTER|^BOOK|^PART|^ACT/i.test(trimmed);
      if (isSpaced) {
        chapters.push({
          title: trimmed.replace(/\s+/g, ' '),
          charIndex: offset,
        });
        lastOffset = offset;
      }
    }
    offset += line.length + 1;
    if (chapters.length >= 160) break;
  }
  return chapters;
}

// Strict allowlist for Gutenberg text mirrors to eliminate SSRF vectors
function getGutenbergTextCandidates(bookId: number): string[] {
  return [
    `https://www.gutenberg.org/cache/epub/${bookId}/pg${bookId}.txt`,
    `https://www.gutenberg.org/files/${bookId}/${bookId}-0.txt`,
    `https://www.gutenberg.org/files/${bookId}/${bookId}.txt`,
    `https://www.gutenberg.org/ebooks/${bookId}.txt.utf-8`,
  ];
}

// GET /api/catalog?topic=...&search=...&languages=en&page=1
app.get('/api/catalog', async (req, res) => {
  const topic = String(req.query.topic ?? '').trim().slice(0, 80);
  const search = String(req.query.search ?? '').trim().slice(0, 120);
  const languages = String(req.query.languages ?? '').trim().replace(/[^a-z,]/gi, '').slice(0, 20);
  const pageRaw = Number.parseInt(String(req.query.page ?? '1'), 10);
  const page = Number.isFinite(pageRaw) && pageRaw >= 1 && pageRaw <= 5000 ? pageRaw : 1;

  const cacheKey = `${topic}|${search}|${languages}|${page}`;
  const cached = catalogCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CATALOG_TTL_MS) {
    res.json(cached.data);
    return;
  }

  const params = new URLSearchParams();
  params.set('page', String(page));
  if (topic && topic !== 'all') params.set('topic', topic);
  if (search) params.set('search', search);
  if (languages) params.set('languages', languages);

  const gutendexUrl = `https://gutendex.com/books/?${params.toString()}`;

  try {
    const upstream = await fetchWithTimeout(gutendexUrl, 16000);
    if (!upstream.ok) {
      throw new Error(`Gutendex responded ${upstream.status}`);
    }
    const payload = (await upstream.json()) as {
      count?: number;
      next?: string | null;
      previous?: string | null;
      results?: GutendexBook[];
    };

    const results = (payload.results ?? []).map((b) => mapGutendexBook(b, topic || 'General'));
    for (const b of results) {
      bookMetaCache.set(b.id, {
        title: b.title,
        authors: b.authors.map((a) => a.name).join('; ') || 'Unknown Author',
        gutenbergUrl: b.gutenbergUrl,
      });
    }

    const responseBody = {
      count: payload.count ?? results.length,
      page,
      hasNext: Boolean(payload.next),
      hasPrevious: Boolean(payload.previous),
      results,
      source: 'gutendex' as const,
    };

    setCatalogCache(cacheKey, responseBody);
    res.json(responseBody);
  } catch {
    // Fallback to verified real Gutenberg index if live catalog endpoint is temporarily unreachable
    const tLow = topic.toLowerCase();
    const sLow = search.toLowerCase();
    const filtered = VERIFIED_INDEX.filter((item) => {
      const matchTopic =
        !tLow ||
        tLow === 'all' ||
        item.category.toLowerCase().includes(tLow) ||
        item.subjects.some((s) => s.toLowerCase().includes(tLow));
      const matchSearch =
        !sLow ||
        item.title.toLowerCase().includes(sLow) ||
        item.author.toLowerCase().includes(sLow);
      return matchTopic && matchSearch;
    });

    const pageSize = 24;
    const slice = filtered.slice((page - 1) * pageSize, page * pageSize);
    const results = slice.map((item) => ({
      id: item.id,
      title: item.title,
      authors: [{ name: item.author, birthYear: item.birthYear, deathYear: item.deathYear }],
      subjects: item.subjects,
      bookshelves: [item.category],
      languages: item.languages,
      downloadCount: item.downloadCount,
      coverUrl: `https://www.gutenberg.org/cache/epub/${item.id}/pg${item.id}.cover.medium.jpg`,
      textUrl: `https://www.gutenberg.org/cache/epub/${item.id}/pg${item.id}.txt`,
      gutenbergUrl: `https://www.gutenberg.org/ebooks/${item.id}`,
      category: item.category,
    }));

    res.json({
      count: filtered.length,
      page,
      hasNext: page * pageSize < filtered.length,
      hasPrevious: page > 1,
      results,
      source: 'archive-index' as const,
    });
  }
});

// GET /api/book/:id/text?page=1&pageSize=6000&raw=0&q=...&download=0
app.get('/api/book/:id/text', async (req, res) => {
  const idRaw = String(req.params.id ?? '');
  if (!/^\d{1,7}$/.test(idRaw)) {
    res.status(400).json({ error: 'Invalid book ID. Must be a positive integer.' });
    return;
  }
  const bookId = Number.parseInt(idRaw, 10);
  if (bookId <= 0) {
    res.status(400).json({ error: 'Invalid book ID.' });
    return;
  }

  let entry = bookTextCache.get(bookId);

  if (!entry) {
    const candidates = getGutenbergTextCandidates(bookId);
    let rawText = '';
    let sourceUrl = candidates[0];

    for (const candidateUrl of candidates) {
      try {
        const resp = await fetchWithTimeout(candidateUrl, 12000);
        if (resp.ok) {
          const text = await resp.text();
          // Ensure we didn't get an HTML error page instead of book plain text
          if (text.length > 200 && !/^\s*<!doctype html/i.test(text)) {
            rawText = text.replace(/\r\n/g, '\n');
            sourceUrl = candidateUrl;
            break;
          }
        }
      } catch {
        // Try next official Gutenberg mirror
      }
    }

    if (!rawText) {
      res.status(502).json({
        error: 'Unable to retrieve the full text from Project Gutenberg right now. Please try another volume or open the direct archive link.',
        sourceUrl: `https://www.gutenberg.org/ebooks/${bookId}`,
      });
      return;
    }

    // Resolve title/authors from cache or Gutenberg header
    let meta = bookMetaCache.get(bookId);
    if (!meta) {
      const idxHit = VERIFIED_INDEX.find((v) => v.id === bookId);
      if (idxHit) {
        meta = {
          title: idxHit.title,
          authors: idxHit.author,
          gutenbergUrl: `https://www.gutenberg.org/ebooks/${bookId}`,
        };
      } else {
        const titleLine = rawText.match(/^Title:\s*(.+)$/m)?.[1]?.trim() ?? `Volume #${bookId}`;
        const authorLine = rawText.match(/^Author:\s*(.+)$/m)?.[1]?.trim() ?? 'Unknown Author';
        meta = {
          title: titleLine,
          authors: authorLine,
          gutenbergUrl: `https://www.gutenberg.org/ebooks/${bookId}`,
        };
      }
      bookMetaCache.set(bookId, meta);
    }

    const cleanText = extractGutenbergBody(rawText);
    entry = {
      id: bookId,
      title: meta.title,
      authors: meta.authors,
      rawText,
      cleanText: cleanText.length > 100 ? cleanText : rawText,
      chaptersClean: detectChapters(cleanText.length > 100 ? cleanText : rawText),
      chaptersRaw: detectChapters(rawText),
      sourceUrl,
      timestamp: Date.now(),
    };
    setTextCache(bookId, entry);
  }

  const rawMode = req.query.raw === '1';
  const activeText = rawMode ? entry.rawText : entry.cleanText;
  const activeChapters = rawMode ? entry.chaptersRaw : entry.chaptersClean;

  if (req.query.download === '1') {
    const safeFilename = entry.title.replace(/[^a-z0-9_-]+/gi, '_').slice(0, 64) || `book_${bookId}`;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}.txt"`);
    res.send(activeText);
    return;
  }

  const pageSizeRaw = Number.parseInt(String(req.query.pageSize ?? '5800'), 10);
  const pageSize = Number.isFinite(pageSizeRaw) ? Math.min(Math.max(pageSizeRaw, 1800), 14000) : 5800;
  const totalPages = Math.max(1, Math.ceil(activeText.length / pageSize));

  const pageRaw = Number.parseInt(String(req.query.page ?? '1'), 10);
  const page = Number.isFinite(pageRaw) ? Math.min(Math.max(pageRaw, 1), totalPages) : 1;

  // Snap slice boundaries to nearby paragraph break so prose never cuts mid-word
  let sliceStart = (page - 1) * pageSize;
  let sliceEnd = Math.min(activeText.length, page * pageSize);

  if (sliceStart > 0) {
    const prevSpace = activeText.lastIndexOf('\n\n', sliceStart);
    if (prevSpace !== -1 && sliceStart - prevSpace < 450) {
      sliceStart = prevSpace + 2;
    } else {
      const ws = activeText.indexOf(' ', sliceStart);
      if (ws !== -1 && ws - sliceStart < 80) sliceStart = ws + 1;
    }
  }
  if (sliceEnd < activeText.length) {
    const nextPara = activeText.indexOf('\n\n', sliceEnd);
    if (nextPara !== -1 && nextPara - sliceEnd < 450) {
      sliceEnd = nextPara;
    } else {
      const ws = activeText.indexOf(' ', sliceEnd);
      if (ws !== -1 && ws - sliceEnd < 80) sliceEnd = ws;
    }
  }

  const content = activeText.slice(sliceStart, sliceEnd);
  const searchQuery = String(req.query.q ?? '').trim().slice(0, 80);
  let searchHits: { charIndex: number; page: number; snippet: string }[] | undefined;

  if (searchQuery.length >= 2) {
    searchHits = [];
    const lowerText = activeText.toLowerCase();
    const lowerQ = searchQuery.toLowerCase();
    let idx = 0;
    while (idx < lowerText.length && searchHits.length < 40) {
      const found = lowerText.indexOf(lowerQ, idx);
      if (found === -1) break;
      const snStart = Math.max(0, found - 48);
      const snEnd = Math.min(activeText.length, found + searchQuery.length + 72);
      const snippet = activeText.slice(snStart, snEnd).replace(/\s+/g, ' ').trim();
      searchHits.push({
        charIndex: found,
        page: Math.floor(found / pageSize) + 1,
        snippet: `${snStart > 0 ? '…' : ''}${snippet}${snEnd < activeText.length ? '…' : ''}`,
      });
      idx = found + Math.max(1, lowerQ.length);
    }
  }

  const totalWords = activeText.split(/\s+/).filter(Boolean).length;

  res.json({
    id: entry.id,
    title: entry.title,
    authors: entry.authors,
    totalChars: activeText.length,
    totalWords,
    page,
    pageSize,
    totalPages,
    content,
    chapters: activeChapters.map((c) => ({
      title: c.title,
      charIndex: c.charIndex,
      page: Math.floor(c.charIndex / pageSize) + 1,
    })),
    sourceUrl: entry.sourceUrl,
    rawMode,
    searchQuery: searchQuery || undefined,
    searchHits,
  });
});

// Hindi Wikisource full-text cache & HTML-to-text converter
const hindiTextCache = new Map<
  string,
  { title: string; cleanText: string; sourceUrl: string; chapters: { title: string; charIndex: number }[] }
>();

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_m, n) => String.fromCharCode(Number.parseInt(n, 16)))
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/\u200b/g, '')
    .replace(/\u00a0/g, ' ');
}

function stripWikiHtmlToText(html: string): string {
  let cleaned = html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<table[\s\S]*?<\/table>/gi, '')
    .replace(/<div[^>]*class="[^"]*(?:headertemplate|ws-noexport|noprint|printfooter|catlinks|licenseContainer)[^"]*"[\s\S]*?<\/div>/gi, '')
    .replace(/<span[^>]*class="[^"]*(?:mw-editsection|pagenum)[^"]*"[\s\S]*?<\/span>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|div|h1|h2|h3|h4|li|tr)>/gi, '\n\n')
    .replace(/<[^>]+>/g, '');
  cleaned = decodeHtmlEntities(cleaned);
  return cleaned
    .split('\n')
    .map((l) => l.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// GET /api/hindi/text?page=मानसरोवर १/ईदगाह&pageNum=1&pageSize=4200&q=...
app.get('/api/hindi/text', async (req, res) => {
  const pageTitle = String(req.query.page ?? '').trim().slice(0, 140);
  if (!pageTitle) {
    res.status(400).json({ error: 'Missing Hindi book title.' });
    return;
  }

  let entry = hindiTextCache.get(pageTitle);
  if (!entry) {
    const wsHeaders = { 'User-Agent': 'PushtakalyaByRonak/1.0 (https://hi.wikisource.org)' };
    const fetchParse = async (title: string): Promise<{ resolved: string; text: string }> => {
      const apiUrl = `https://hi.wikisource.org/w/api.php?action=parse&page=${encodeURIComponent(
        title
      )}&redirects=1&prop=text&format=json`;
      const resp = await fetchWithTimeout(apiUrl, 12000);
      if (!resp.ok) throw new Error(`Wikisource status ${resp.status}`);
      const json = (await resp.json()) as {
        parse?: { title?: string; text?: { '*'?: string } };
      };
      const html = json.parse?.text?.['*'] ?? '';
      return {
        resolved: json.parse?.title ?? title,
        text: stripWikiHtmlToText(html),
      };
    };

    try {
      let result = await fetchParse(pageTitle);
      // If direct page is short/index-like, try searching Hindi Wikisource for the actual text page
      if (result.text.length < 350) {
        const searchUrl = `https://hi.wikisource.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
          pageTitle
        )}&srnamespace=0&srlimit=5&format=json`;
        const sResp = await fetch(searchUrl, { headers: wsHeaders });
        if (sResp.ok) {
          const sJson = (await sResp.json()) as {
            query?: { search?: { title: string }[] };
          };
          for (const hit of sJson.query?.search ?? []) {
            if (hit.title === pageTitle) continue;
            const alt = await fetchParse(hit.title);
            if (alt.text.length > result.text.length) {
              result = alt;
              if (result.text.length > 600) break;
            }
          }
        }
      }

      if (result.text.length < 60) {
        res.status(404).json({
          error: 'इस पुस्तक का पूर्ण पाठ अभी विकिस्रोत पर उपलब्ध नहीं है। कृपया लिंक पर क्लिक करके देखें।',
          sourceUrl: `https://hi.wikisource.org/wiki/${encodeURIComponent(pageTitle)}`,
        });
        return;
      }

      entry = {
        title: result.resolved,
        cleanText: result.text,
        sourceUrl: `https://hi.wikisource.org/wiki/${encodeURIComponent(result.resolved)}`,
        chapters: detectChapters(result.text),
      };
      if (hindiTextCache.size >= TEXT_CACHE_LIMIT) {
        const oldest = hindiTextCache.keys().next().value;
        if (oldest !== undefined) hindiTextCache.delete(oldest);
      }
      hindiTextCache.set(pageTitle, entry);
    } catch {
      res.status(502).json({
        error: 'हिन्दी विकिस्रोत से पाठ लोड करने में समस्या आई। कृपया थोड़ी देर बाद पुनः प्रयास करें।',
        sourceUrl: `https://hi.wikisource.org/wiki/${encodeURIComponent(pageTitle)}`,
      });
      return;
    }
  }

  const pageSizeRaw = Number.parseInt(String(req.query.pageSize ?? '4200'), 10);
  const pageSize = Number.isFinite(pageSizeRaw) ? Math.min(Math.max(pageSizeRaw, 1500), 10000) : 4200;
  const totalPages = Math.max(1, Math.ceil(entry.cleanText.length / pageSize));
  const pageRaw = Number.parseInt(String(req.query.pageNum ?? '1'), 10);
  const pageNum = Number.isFinite(pageRaw) ? Math.min(Math.max(pageRaw, 1), totalPages) : 1;

  let start = (pageNum - 1) * pageSize;
  let end = Math.min(entry.cleanText.length, pageNum * pageSize);
  if (start > 0) {
    const pBreak = entry.cleanText.lastIndexOf('\n\n', start);
    if (pBreak !== -1 && start - pBreak < 400) start = pBreak + 2;
  }
  if (end < entry.cleanText.length) {
    const pBreak = entry.cleanText.indexOf('\n\n', end);
    if (pBreak !== -1 && pBreak - end < 400) end = pBreak;
  }

  const content = entry.cleanText.slice(start, end);
  const searchQuery = String(req.query.q ?? '').trim().slice(0, 80);
  let searchHits: { charIndex: number; page: number; snippet: string }[] | undefined;
  if (searchQuery.length >= 2) {
    searchHits = [];
    const low = entry.cleanText.toLowerCase();
    const lq = searchQuery.toLowerCase();
    let idx = 0;
    while (idx < low.length && searchHits.length < 30) {
      const f = low.indexOf(lq, idx);
      if (f === -1) break;
      const sn = entry.cleanText.slice(Math.max(0, f - 40), Math.min(entry.cleanText.length, f + lq.length + 60)).replace(/\s+/g, ' ');
      searchHits.push({ charIndex: f, page: Math.floor(f / pageSize) + 1, snippet: `…${sn}…` });
      idx = f + Math.max(1, lq.length);
    }
  }

  const totalWords = entry.cleanText.split(/\s+/).filter(Boolean).length;
  res.json({
    id: 0,
    title: entry.title,
    authors: String(req.query.author ?? 'हिन्दी साहित्य'),
    totalChars: entry.cleanText.length,
    totalWords,
    page: pageNum,
    pageSize,
    totalPages,
    content,
    chapters: entry.chapters.map((c) => ({
      title: c.title,
      charIndex: c.charIndex,
      page: Math.floor(c.charIndex / pageSize) + 1,
    })),
    sourceUrl: entry.sourceUrl,
    rawMode: false,
    language: 'hi',
    searchQuery: searchQuery || undefined,
    searchHits,
  });
});

async function startServer(): Promise<void> {
  const artDir = path.resolve(__dirname, 'public', 'art');
  if (fs.existsSync(artDir)) {
    app.use('/art', express.static(artDir, { maxAge: '1d', immutable: false }));
  }
  const modelsDir = path.resolve(__dirname, 'public', 'models');
  if (fs.existsSync(modelsDir)) {
    app.use(
      '/models',
      express.static(modelsDir, {
        maxAge: '1d',
        immutable: false,
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.glb')) {
            res.setHeader('Content-Type', 'model/gltf-binary');
          }
        },
      })
    );
  }
  const fossilsDir = path.resolve(__dirname, 'public', 'fossils');
  if (fs.existsSync(fossilsDir)) {
    app.use(
      '/fossils',
      express.static(fossilsDir, {
        maxAge: '1d',
        immutable: false,
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.glb')) {
            res.setHeader('Content-Type', 'model/gltf-binary');
          }
        },
      })
    );
  }
  const spaceDir = path.resolve(__dirname, 'public', 'space');
  if (fs.existsSync(spaceDir)) {
    app.use(
      '/space',
      express.static(spaceDir, {
        maxAge: '1d',
        immutable: false,
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.glb')) {
            res.setHeader('Content-Type', 'model/gltf-binary');
          }
        },
      })
    );
  }

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Athenaeum server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Athenaeum server:', err);
  process.exit(1);
});
