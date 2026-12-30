import { useEffect, useState } from 'react';
import { BookOpen, Bookmark, ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { LIBRARY_CATEGORIES } from '../data/libraryWings.ts';
import type { BookRecord, CatalogResponse, SavedBookmark } from '../types/library.ts';

interface CatalogDrawerProps {
  open: boolean;
  initialCategory: string;
  initialTab?: 'browse' | 'saved';
  bookmarks: SavedBookmark[];
  onClose: () => void;
  onOpenBook: (book: BookRecord) => void;
}

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: '', label: 'All Languages' },
  { code: 'fr', label: 'French' },
  { code: 'de', label: 'German' },
  { code: 'es', label: 'Spanish' },
  { code: 'it', label: 'Italian' },
];

export function CatalogDrawer({
  open,
  initialCategory,
  initialTab = 'browse',
  bookmarks,
  onClose,
  onOpenBook,
}: CatalogDrawerProps) {
  const [tab, setTab] = useState<'browse' | 'saved'>(initialTab);
  const [topic, setTopic] = useState<string>(initialCategory || 'fiction');
  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [language, setLanguage] = useState('en');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [catalog, setCatalog] = useState<CatalogResponse | null>(null);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      if (initialCategory) {
        setTopic(initialCategory);
        setActiveSearch('');
        setSearchInput('');
        setPage(1);
      }
    }
  }, [open, initialCategory, initialTab]);

  useEffect(() => {
    if (!open || tab !== 'browse') return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    const params = new URLSearchParams();
    params.set('page', String(page));
    if (topic && topic !== 'all') params.set('topic', topic);
    if (activeSearch) params.set('search', activeSearch);
    if (language) params.set('languages', language);

    fetch(`/api/catalog?${params.toString()}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('Catalog request failed');
        return (await res.json()) as CatalogResponse;
      })
      .then((data) => {
        if (!cancelled) {
          setCatalog(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError('Unable to reach the catalog right now. Please try again.');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, tab, topic, activeSearch, language, page]);

  if (!open) return null;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setActiveSearch(searchInput.trim());
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 md:p-8"
      role="dialog"
      aria-modal="true"
      aria-label="Library Catalog"
    >
      <div className="relative flex flex-col w-full max-w-6xl h-[88vh] bg-[#14110e] border border-[#c9a25e]/25 shadow-2xl overflow-hidden">
        {/* Top bar */}
        <header className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#c9a25e]/15 shrink-0">
          <div className="flex items-center gap-6 min-w-0">
            <h2 className="font-display text-2xl font-medium tracking-wide text-[#f2ece1] whitespace-nowrap shrink-0">
              Archive Catalog
            </h2>
            <div className="flex items-center gap-1 p-1 bg-[#1e1a15] border border-white/5 rounded">
              <button
                type="button"
                onClick={() => setTab('browse')}
                className={`px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer rounded-sm ${
                  tab === 'browse'
                    ? 'bg-[#c9a25e] text-[#14110e]'
                    : 'text-[#bfb4a2] hover:text-[#f2ece1]'
                }`}
              >
                Browse Shelves
              </button>
              <button
                type="button"
                onClick={() => setTab('saved')}
                className={`px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer rounded-sm ${
                  tab === 'saved'
                    ? 'bg-[#c9a25e] text-[#14110e]'
                    : 'text-[#bfb4a2] hover:text-[#f2ece1]'
                }`}
              >
                Saved Shelf ({bookmarks.length})
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close catalog"
            className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-[#cfc5b4] hover:text-white border border-white/15 hover:border-[#c9a25e]/50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <X className="w-4 h-4" />
            <span>Close</span>
          </button>
        </header>

        {tab === 'browse' ? (
          <div className="flex flex-1 min-h-0">
            {/* Category rail */}
            <aside className="hidden md:flex flex-col w-60 shrink-0 border-r border-[#c9a25e]/15 bg-[#110f0c] overflow-y-auto archival-scroll p-4">
              <div className="text-[11px] font-medium text-[#9e907a] tracking-wider uppercase px-2 mb-2">
                Categories
              </div>
              <button
                type="button"
                onClick={() => {
                  setTopic('all');
                  setPage(1);
                }}
                className={`text-left px-3 py-2 text-sm transition-colors cursor-pointer mb-0.5 ${
                  topic === 'all'
                    ? 'bg-[#262018] text-[#e8c682] font-medium'
                    : 'text-[#c2b8a8] hover:bg-[#1b1713] hover:text-[#f2ece1]'
                }`}
              >
                All Collections
              </button>
              {LIBRARY_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setTopic(cat.query);
                    setActiveSearch('');
                    setSearchInput('');
                    setPage(1);
                  }}
                  className={`text-left px-3 py-2 text-sm transition-colors cursor-pointer mb-0.5 ${
                    topic === cat.query && !activeSearch
                      ? 'bg-[#262018] text-[#e8c682] font-medium'
                      : 'text-[#c2b8a8] hover:bg-[#1b1713] hover:text-[#f2ece1]'
                  }`}
                >
                  <span className="block truncate">{cat.label}</span>
                  <span className="block text-[11px] text-[#8d816d] truncate">
                    {cat.wing === 'rotunda'
                      ? 'Saraswati Mandap'
                      : cat.wing === 'obsidian'
                        ? 'Nalanda Kaksha'
                        : 'Vriksha Vatika'}
                  </span>
                </button>
              ))}
            </aside>

            {/* Main book listing */}
            <div className="flex flex-col flex-1 min-w-0">
              {/* Search & filter row */}
              <div className="flex flex-wrap items-center gap-3 px-6 py-4 border-b border-white/8 bg-[#16130f] shrink-0">
                <form onSubmit={handleSearchSubmit} className="flex flex-1 min-w-[220px] items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-[#9e907a] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      placeholder="Search thousands of books by title or author…"
                      className="w-full pl-9 pr-3 py-2 text-sm bg-[#0f0d0a] border border-white/15 focus:border-[#c9a25e] focus:outline-none text-[#f2ece1] placeholder-[#7f7463]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-medium bg-[#c9a25e] text-[#14110e] hover:bg-[#dbba79] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Search
                  </button>
                </form>

                <select
                  value={language}
                  onChange={(e) => {
                    setLanguage(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter by language"
                  className="px-3 py-2 text-xs bg-[#0f0d0a] border border-white/15 text-[#dfd6c6] focus:border-[#c9a25e] focus:outline-none cursor-pointer"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.label} value={l.code}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Mobile category dropdown */}
              <div className="md:hidden px-6 py-2 border-b border-white/8 bg-[#12100d]">
                <select
                  value={topic}
                  onChange={(e) => {
                    setTopic(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Select category"
                  className="w-full px-3 py-2 text-xs bg-[#0f0d0a] border border-white/15 text-[#dfd6c6]"
                >
                  <option value="all">All Collections</option>
                  {LIBRARY_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.query}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Quiet metadata line */}
              <div className="flex items-center justify-between px-6 py-2.5 text-xs text-[#9c8f7b] border-b border-white/5 shrink-0">
                <div className="flex items-center gap-2 truncate">
                  <span className="font-mono-num">
                    {catalog ? catalog.count.toLocaleString() : '—'}
                  </span>
                  <span>public-domain volumes</span>
                  <span aria-hidden="true">·</span>
                  <span>Full original texts only</span>
                  {activeSearch && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#e3c280]">Matching “{activeSearch}”</span>
                    </>
                  )}
                </div>
                <span className="hidden sm:inline whitespace-nowrap shrink-0">
                  {catalog?.source === 'archive-index' ? 'Verified Archive Index' : 'Project Gutenberg'}
                </span>
              </div>

              {/* Grid */}
              <div className="flex-1 overflow-y-auto archival-scroll p-6">
                {loading && (
                  <div className="py-20 text-center text-sm text-[#a69882]">
                    Retrieving volumes from the archive…
                  </div>
                )}
                {error && !loading && (
                  <div className="py-20 text-center text-sm text-[#d99b82]">{error}</div>
                )}
                {!loading && !error && catalog && catalog.results.length === 0 && (
                  <div className="py-20 text-center text-sm text-[#a69882]">
                    No volumes matched that search. Try a broader title, author, or category.
                  </div>
                )}
                {!loading && !error && catalog && catalog.results.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {catalog.results.map((book) => {
                      const authorStr =
                        book.authors.map((a) => a.name).join('; ') || 'Unknown Author';
                      return (
                        <button
                          key={book.id}
                          type="button"
                          onClick={() => onOpenBook(book)}
                          className="group flex gap-4 text-left p-4 bg-[#1a1612] border border-white/8 hover:border-[#c9a25e]/55 transition-colors cursor-pointer"
                        >
                          {/* Resilient cover frame with typographic fallback */}
                          <div className="relative w-16 h-24 shrink-0 overflow-hidden bg-[#262018] border border-[#c9a25e]/20 flex items-center justify-center">
                            {book.coverUrl ? (
                              <img
                                src={book.coverUrl}
                                alt={book.title}
                                referrerPolicy="no-referrer"
                                loading="lazy"
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                                }}
                              />
                            ) : (
                              <BookOpen className="w-5 h-5 text-[#9a845e]" />
                            )}
                          </div>

                          <div className="flex flex-col justify-between min-w-0 flex-1">
                            <div>
                              <h3 className="font-display text-lg font-medium leading-snug text-[#f2ece1] group-hover:text-[#e8c682] transition-colors line-clamp-2">
                                {book.title}
                              </h3>
                              <p className="text-xs text-[#aba08e] mt-1 truncate">{authorStr}</p>
                            </div>
                            <div className="flex items-center gap-2 text-[11px] text-[#8d816d] mt-2">
                              <span className="font-mono-num">#{book.id}</span>
                              <span aria-hidden="true">·</span>
                              <span className="uppercase">{book.languages[0] ?? 'en'}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono-num">
                                {book.downloadCount.toLocaleString()} reads
                              </span>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Pagination bar */}
              {catalog && (catalog.hasPrevious || catalog.hasNext) && (
                <footer className="flex items-center justify-between px-6 py-3 border-t border-white/8 bg-[#12100d] shrink-0">
                  <button
                    type="button"
                    disabled={!catalog.hasPrevious || loading}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-white/15 text-[#dfd6c6] hover:border-[#c9a25e]/55 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Previous</span>
                  </button>
                  <span className="text-xs text-[#a69882] font-mono-num">Page {page}</span>
                  <button
                    type="button"
                    disabled={!catalog.hasNext || loading}
                    onClick={() => setPage((p) => p + 1)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-white/15 text-[#dfd6c6] hover:border-[#c9a25e]/55 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </footer>
              )}
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto archival-scroll p-6">
            {bookmarks.length === 0 ? (
              <div className="py-24 text-center">
                <Bookmark className="w-8 h-8 text-[#7d705c] mx-auto mb-3" />
                <p className="font-display text-xl text-[#dfd6c6] mb-1">No saved volumes yet</p>
                <p className="text-sm text-[#9c8f7b]">
                  Open any book from the shelves or catalog and click Save to keep your place here.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {bookmarks.map((bm) => (
                  <button
                    key={bm.book.id}
                    type="button"
                    onClick={() => onOpenBook(bm.book)}
                    className="flex flex-col justify-between text-left p-5 bg-[#1a1612] border border-white/10 hover:border-[#c9a25e]/55 transition-colors cursor-pointer"
                  >
                    <div>
                      <h3 className="font-display text-xl font-medium text-[#f2ece1] line-clamp-2">
                        {bm.book.title}
                      </h3>
                      <p className="text-xs text-[#aba08e] mt-1 truncate">
                        {bm.book.authors.map((a) => a.name).join('; ') || 'Unknown Author'}
                      </p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-white/8 flex items-center justify-between text-xs text-[#c9a25e] font-mono-num">
                      <span>
                        Page {bm.page} of {bm.totalPages}
                      </span>
                      <span>Resume Reading</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
