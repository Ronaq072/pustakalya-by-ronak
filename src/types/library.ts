export type WingId = 'rotunda' | 'obsidian' | 'conservatory';

export interface BookAuthor {
  name: string;
  birthYear: number | null;
  deathYear: number | null;
}

export interface BookRecord {
  id: number;
  title: string;
  authors: BookAuthor[];
  subjects: string[];
  bookshelves: string[];
  languages: string[];
  downloadCount: number;
  coverUrl: string | null;
  textUrl: string | null;
  gutenbergUrl: string;
  category: string;
  language?: 'en' | 'hi';
  wikisourcePage?: string;
}

export interface CatalogResponse {
  count: number;
  page: number;
  hasNext: boolean;
  hasPrevious: boolean;
  results: BookRecord[];
  source: 'gutendex' | 'archive-index';
}

export interface ChapterMark {
  title: string;
  charIndex: number;
  page: number;
}

export interface SearchHit {
  charIndex: number;
  page: number;
  snippet: string;
}

export interface BookTextResponse {
  id: number;
  title: string;
  authors: string;
  totalChars: number;
  totalWords: number;
  page: number;
  pageSize: number;
  totalPages: number;
  content: string;
  chapters: ChapterMark[];
  sourceUrl: string;
  rawMode: boolean;
  language?: 'en' | 'hi';
  searchQuery?: string;
  searchHits?: SearchHit[];
}

export interface CategoryDef {
  id: string;
  label: string;
  query: string;
  wing: WingId;
  accentHex: string;
  plaqueSubtitle: string;
}

export interface FeaturedLecternBook {
  id: number;
  title: string;
  author: string;
  category: string;
  year: string;
  wing: WingId;
  language?: 'en' | 'hi';
  wikisourcePage?: string;
  position: [number, number, number];
  rotationY: number;
}

export interface WingDefinition {
  id: WingId;
  name: string;
  subtitle: string;
  description: string;
  floorMaterial: 'marble' | 'stone' | 'wood';
  ambientTint: string;
  accentColor: string;
  categories: CategoryDef[];
  spawn: { x: number; z: number; yaw: number };
  portals: {
    targetWing: WingId;
    label: string;
    x: number;
    z: number;
    rotationY: number;
  }[];
}

export interface HoverTarget {
  type: 'book' | 'shelf' | 'lectern' | 'portal' | 'artwork' | 'sculpture' | 'fossil' | 'space';
  title: string;
  subtitle: string;
  author?: string;
  year?: string;
  category?: string;
  bookId?: number;
  artworkId?: string;
  sculptureId?: string;
  fossilId?: string;
  spaceId?: string;
  language?: 'en' | 'hi';
  wikisourcePage?: string;
  targetWing?: WingId;
}

export interface PlayerPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  floor: 'ground' | 'upper';
}

export interface SavedBookmark {
  book: BookRecord;
  page: number;
  totalPages: number;
  updatedAt: number;
}
