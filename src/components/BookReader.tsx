import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  List,
  Search,
  X,
} from 'lucide-react';
import type { BookRecord, BookTextResponse } from '../types/library.ts';

interface BookReaderProps {
  book: BookRecord | null;
  initialPage?: number;
  isBookmarked: boolean;
  onToggleBookmark: (book: BookRecord, page: number, totalPages: number) => void;
  onProgressChange: (book: BookRecord, page: number, totalPages: number) => void;
  onPageTurnSound: () => void;
  onClose: () => void;
}

type PaperTheme = 'cream' | 'sepia' | 'obsidian';

const THEME_STYLES: Record<
  PaperTheme,
  { bg: string; panel: string; text: string; muted: string; border: string; accent: string }
> = {
  cream: {
    bg: 'bg-[#f7f4ee]',
    panel: 'bg-[#efebe2]',
    text: 'text-[#1c1917]',
    muted: 'text-[#665f55]',
    border: 'border-[#d8d0c3]',
    accent: 'text-[#78350f]',
  },
  sepia: {
    bg: 'bg-[#efe4ce]',
    panel: 'bg-[#e6d8be]',
    text: 'text-[#2b2116]',
    muted: 'text-[#6b5842]',
    border: 'border-[#cfc0a2]',
    accent: 'text-[#6f3310]',
  },
  obsidian: {
    bg: 'bg-[#12100d]',
    panel: 'bg-[#1a1612]',
    text: 'text-[#ebe3d4]',
    muted: 'text-[#a39683]',
    border: 'border-[#2e271f]',
    accent: 'text-[#d8b472]',
  },
};

export function BookReader({
  book,
  initialPage = 1,
  isBookmarked,
  onToggleBookmark,
  onProgressChange,
  onPageTurnSound,
  onClose,
}: BookReaderProps) {
  const [page, setPage] = useState(initialPage);
  const [rawMode, setRawMode] = useState(false);
  const [theme, setTheme] = useState<PaperTheme>('cream');
  const [fontSize, setFontSize] = useState<number>(18);
  const [showChapters, setShowChapters] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<BookTextResponse | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const isHindi = Boolean(book && (book.language === 'hi' || book.wikisourcePage));

  useEffect(() => {
    if (book) {
      setPage(initialPage);
      setActiveQuery('');
      setSearchInput('');
      setRawMode(false);
    }
  }, [book?.id, book?.wikisourcePage, book?.title, initialPage]);

  useEffect(() => {
    if (!book) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    const requestUrl = (() => {
      if (isHindi) {
        const params = new URLSearchParams();
        params.set('page', book.wikisourcePage || book.title);
        params.set('pageNum', String(page));
        params.set('pageSize', '4200');
        const authorName = book.authors.map((a) => a.name).join('; ');
        if (authorName) params.set('author', authorName);
        if (activeQuery) params.set('q', activeQuery);
        return `/api/hindi/text?${params.toString()}`;
      }
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('pageSize', '5800');
      if (rawMode) params.set('raw', '1');
      if (activeQuery) params.set('q', activeQuery);
      return `/api/book/${book.id}/text?${params.toString()}`;
    })();

    fetch(requestUrl)
      .then(async (res) => {
        if (!res.ok) {
          const errJson = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(
            errJson.error ||
              (isHindi
                ? 'हिन्दी विकिस्रोत से पाठ लोड नहीं हो सका।'
                : 'Could not load full text for this volume.')
          );
        }
        return (await res.json()) as BookTextResponse;
      })
      .then((payload) => {
        if (cancelled) return;
        setData(payload);
        setLoading(false);
        scrollRef.current?.scrollTo({ top: 0, behavior: 'auto' });
        onProgressChange(book, payload.page, payload.totalPages);
      })
      .catch((err: Error) => {
        if (cancelled) return;
        setError(err.message);
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [book?.id, book?.wikisourcePage, book?.title, isHindi, page, rawMode, activeQuery]);

  // Keyboard page turning inside reader
  useEffect(() => {
    if (!book) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight' && data && page < data.totalPages) {
        onPageTurnSound();
        setPage((p) => p + 1);
      } else if (e.key === 'ArrowLeft' && page > 1) {
        onPageTurnSound();
        setPage((p) => p - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [book, data, page, onClose, onPageTurnSound]);

  // Format pure text cleanly into safe React paragraphs (zero dangerouslySetInnerHTML)
  const paragraphs = useMemo(() => {
    if (!data?.content) return [];
    return data.content
      .split(/\n{2,}/)
      .map((p) => p.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim())
      .filter(Boolean);
  }, [data?.content]);

  if (!book) return null;

  const t = THEME_STYLES[theme];

  const jumpToPage = (target: number) => {
    if (!data) return;
    const clamped = Math.max(1, Math.min(data.totalPages, target));
    if (clamped !== page) {
      onPageTurnSound();
      setPage(clamped);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveQuery(searchInput.trim());
  };

  const pct = data ? Math.round((data.page / data.totalPages) * 100) : 0;

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col ${t.bg} ${t.text}`}
      role="dialog"
      aria-modal="true"
      aria-label={`Full text reader: ${book.title}`}
    >
      {/* Top reader ribbon */}
      <header className={`flex items-center justify-between gap-4 px-5 py-3 border-b ${t.border} ${t.panel} shrink-0`}>
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setShowChapters((s) => !s)}
            aria-label="Toggle chapters"
            className={`p-2 border ${t.border} hover:opacity-80 cursor-pointer shrink-0`}
          >
            <List className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1
              className={`${
                isHindi ? 'font-devanagari' : 'font-display'
              } text-xl font-semibold leading-tight truncate`}
            >
              {data?.title || book.title}
            </h1>
            <div
              className={`text-xs ${t.muted} mt-0.5 flex items-center gap-2 truncate ${
                isHindi ? 'font-devanagari' : ''
              }`}
            >
              <span className="truncate">
                {data?.authors || book.authors.map((a) => a.name).join('; ') || 'Unknown Author'}
              </span>
              {data && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num shrink-0">
                    {data.totalWords.toLocaleString()} words
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <div className={`hidden sm:flex items-center border ${t.border} p-0.5`}>
            {(['cream', 'sepia', 'obsidian'] as PaperTheme[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setTheme(p)}
                className={`px-2.5 py-1 text-[11px] font-medium capitalize cursor-pointer ${
                  theme === p ? 'bg-[#78350f] text-white' : `${t.muted} hover:opacity-100`
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <div className={`hidden md:flex items-center border ${t.border}`}>
            <button
              type="button"
              onClick={() => setFontSize((s) => Math.max(14, s - 2))}
              aria-label="Decrease text size"
              className="px-2.5 py-1.5 text-xs font-medium cursor-pointer hover:opacity-75"
            >
              A−
            </button>
            <button
              type="button"
              onClick={() => setFontSize((s) => Math.min(26, s + 2))}
              aria-label="Increase text size"
              className="px-2.5 py-1.5 text-xs font-medium cursor-pointer hover:opacity-75 border-l border-inherit"
            >
              A+
            </button>
          </div>

          {!isHindi && (
            <button
              type="button"
              onClick={() => setRawMode((r) => !r)}
              className={`hidden lg:inline-flex px-3 py-1.5 text-xs font-medium border ${t.border} cursor-pointer whitespace-nowrap`}
            >
              {rawMode ? 'Full Archive File' : 'Book Text'}
            </button>
          )}

          <button
            type="button"
            onClick={() => onToggleBookmark(book, page, data?.totalPages ?? 1)}
            aria-label={isBookmarked ? 'Remove bookmark' : 'Save bookmark'}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border ${t.border} cursor-pointer whitespace-nowrap ${
              isBookmarked ? t.accent : ''
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" fill={isBookmarked ? 'currentColor' : 'none'} />
            <span className="hidden sm:inline">{isBookmarked ? 'Saved' : 'Save'}</span>
          </button>

          {!isHindi && (
            <a
              href={`/api/book/${book.id}/text?download=1${rawMode ? '&raw=1' : ''}`}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border ${t.border} hover:opacity-80 whitespace-nowrap`}
            >
              <Download className="w-3.5 h-3.5" />
              <span>TXT</span>
            </a>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close reader"
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border ${t.border} hover:opacity-80 cursor-pointer whitespace-nowrap`}
          >
            <X className="w-4 h-4" />
            <span>Exit</span>
          </button>
        </div>
      </header>

      {/* Thin progress line */}
      <div className="h-[2px] w-full bg-black/10 shrink-0">
        <div
          className="h-full bg-[#926029] transition-transform origin-left"
          style={{ transform: `scaleX(${Math.max(0.01, pct / 100)})` }}
        />
      </div>

      <div className="flex flex-1 min-h-0">
        {/* Chapters & In-book exact phrase search rail */}
        {showChapters && (
          <aside className={`w-72 shrink-0 border-r ${t.border} ${t.panel} flex flex-col min-h-0 overflow-hidden`}>
            <form onSubmit={handleSearch} className={`p-3 border-b ${t.border} shrink-0`}>
              <div className="relative">
                <Search className={`w-3.5 h-3.5 ${t.muted} absolute left-2.5 top-1/2 -translate-y-1/2`} />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Find exact text in book…"
                  className={`w-full pl-8 pr-2.5 py-1.5 text-xs border ${t.border} ${t.bg} focus:outline-none`}
                />
              </div>
            </form>

            <div className="flex-1 overflow-y-auto archival-scroll p-3">
              {activeQuery && data?.searchHits && (
                <div className="mb-5">
                  <div className={`text-[11px] font-medium uppercase tracking-wider ${t.muted} mb-2 flex items-center justify-between`}>
                    <span>Matches ({data.searchHits.length})</span>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveQuery('');
                        setSearchInput('');
                      }}
                      className="underline cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                  {data.searchHits.length === 0 ? (
                    <p className={`text-xs ${t.muted}`}>No exact match found.</p>
                  ) : (
                    <div className="space-y-1.5">
                      {data.searchHits.map((hit, idx) => (
                        <button
                          key={`${hit.charIndex}-${idx}`}
                          type="button"
                          onClick={() => jumpToPage(hit.page)}
                          className={`w-full text-left p-2 text-xs border ${t.border} hover:opacity-80 cursor-pointer`}
                        >
                          <div className={`font-mono-num text-[10px] ${t.accent} mb-0.5`}>
                            Page {hit.page}
                          </div>
                          <div className="line-clamp-2">{hit.snippet}</div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className={`text-[11px] font-medium uppercase tracking-wider ${t.muted} mb-2`}>
                Contents ({data?.chapters.length ?? 0})
              </div>
              {data && data.chapters.length > 0 ? (
                <div className="space-y-0.5">
                  {data.chapters.map((ch, idx) => (
                    <button
                      key={`${ch.charIndex}-${idx}`}
                      type="button"
                      onClick={() => jumpToPage(ch.page)}
                      className={`w-full flex items-baseline justify-between gap-2 text-left px-2 py-1.5 text-xs hover:bg-black/5 cursor-pointer ${
                        Math.abs(ch.page - page) <= 1 ? `${t.accent} font-semibold` : ''
                      }`}
                    >
                      <span className="truncate">{ch.title}</span>
                      <span className={`font-mono-num text-[10px] ${t.muted} shrink-0`}>
                        {ch.page}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className={`text-xs ${t.muted} px-1`}>
                  No separate chapter headings detected. Use the page scrubber below to read anywhere in the book.
                </p>
              )}

              <div className={`mt-6 pt-4 border-t ${t.border} text-[11px] ${t.muted} space-y-2`}>
                <p>Complete unabridged public-domain text. No summaries or alterations.</p>
                <a
                  href={data?.sourceUrl || book.gutenbergUrl}
                  target="_blank"
                  rel="noreferrer"
                  className={`inline-flex items-center gap-1 underline ${t.accent}`}
                >
                  <span>{isHindi ? 'Hindi Wikisource' : 'Project Gutenberg Source'}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </aside>
        )}

        {/* Main reading column */}
        <main ref={scrollRef} className="flex-1 overflow-y-auto archival-scroll px-6 sm:px-12 py-12">
          <div className="max-w-2xl mx-auto">
            {loading && (
              <div className={`py-24 text-center text-sm ${t.muted} ${isHindi ? 'font-devanagari' : ''}`}>
                {isHindi
                  ? 'हिन्दी विकिस्रोत से पूर्ण पाठ लोड हो रहा है…'
                  : 'Loading unabridged text from Project Gutenberg…'}
              </div>
            )}

            {error && !loading && (
              <div className="py-24 text-center space-y-4">
                <p className={`text-sm text-[#9a3412] ${isHindi ? 'font-devanagari' : ''}`}>{error}</p>
                <a
                  href={
                    isHindi
                      ? `https://hi.wikisource.org/wiki/${encodeURIComponent(book.wikisourcePage || book.title)}`
                      : book.gutenbergUrl
                  }
                  target="_blank"
                  rel="noreferrer"
                  className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border ${t.border} ${t.accent}`}
                >
                  <span>
                    {isHindi ? 'Open Directly on Hindi Wikisource' : 'Open Directly on Project Gutenberg'}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}

            {!loading && !error && data && (
              <article
                className={isHindi ? 'font-devanagari' : 'font-serif-read'}
                style={{ fontSize: `${fontSize}px`, lineHeight: isHindi ? 1.95 : 1.82 }}
              >
                {page === 1 && (
                  <header className={`pb-8 mb-8 border-b ${t.border} text-center`}>
                    <div className={`text-[11px] tracking-[0.22em] uppercase ${t.muted} mb-3 font-sans`}>
                      {isHindi
                        ? 'हिन्दी विकिस्रोत · पूर्ण मूल पाठ'
                        : `Unabridged Full Text · Volume #${data.id}`}
                    </div>
                    <h2
                      className={`${
                        isHindi ? 'font-devanagari text-3xl sm:text-4xl' : 'font-display text-4xl'
                      } font-medium tracking-tight mb-2`}
                    >
                      {data.title}
                    </h2>
                    <p className={`${isHindi ? 'font-devanagari' : 'font-serif-read italic'} text-base ${t.muted}`}>
                      {data.authors}
                    </p>
                  </header>
                )}

                {paragraphs.map((para, idx) => (
                  <p
                    key={`${page}-${idx}`}
                    className={`mb-5 ${
                      !isHindi && page === 1 && idx === 0
                        ? 'first-letter:text-5xl first-letter:font-display first-letter:font-semibold first-letter:float-left first-letter:mr-2.5 first-letter:leading-[0.88]'
                        : ''
                    }`}
                  >
                    {para}
                  </p>
                ))}
              </article>
            )}
          </div>
        </main>
      </div>

      {/* Bottom pagination scrubber */}
      {data && (
        <footer className={`flex items-center justify-between gap-4 px-5 py-3 border-t ${t.border} ${t.panel} shrink-0`}>
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => jumpToPage(page - 1)}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border ${t.border} disabled:opacity-35 cursor-pointer whitespace-nowrap`}
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Previous</span>
          </button>

          <div className="flex items-center gap-3 flex-1 max-w-md">
            <span className={`text-xs font-mono-num ${t.muted} whitespace-nowrap`}>
              {page} / {data.totalPages}
            </span>
            <input
              type="range"
              min={1}
              max={data.totalPages}
              value={page}
              onChange={(e) => jumpToPage(Number(e.target.value))}
              aria-label="Jump to page"
              className="flex-1 accent-[#78350f] cursor-pointer"
            />
            <span className={`text-xs font-mono-num ${t.muted} whitespace-nowrap hidden sm:inline`}>
              {pct}%
            </span>
          </div>

          <button
            type="button"
            disabled={page >= data.totalPages || loading}
            onClick={() => jumpToPage(page + 1)}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border ${t.border} disabled:opacity-35 cursor-pointer whitespace-nowrap`}
          >
            <span>Next</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </footer>
      )}
    </div>
  );
}
