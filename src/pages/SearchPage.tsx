import { useState, useEffect, useRef } from 'react';
import { apiSearch, type ApiDocument } from '@/lib/api';
import { DOCUMENT_CATEGORIES } from '@/lib/types';
import { Search, FileText, ArrowRight, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useNavigate } from 'react-router-dom';

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ApiDocument[]>([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const debouncedQuery = useDebounce(query, 350);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!debouncedQuery.trim()) { setResults([]); return; }
    abortRef.current?.abort();
    setLoading(true);
    apiSearch(debouncedQuery)
      .then(({ documents }) => setResults(documents))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [debouncedQuery]);

  function highlight(text: string, q: string) {
    if (!q) return text;
    const idx = text.toLowerCase().indexOf(q.toLowerCase());
    if (idx === -1) return text.slice(0, 80);
    const start = Math.max(0, idx - 30);
    const end = Math.min(text.length, idx + q.length + 50);
    return (start > 0 ? '…' : '') + text.slice(start, end) + (end < text.length ? '…' : '');
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Search Documents</h1>
        <p className="text-sm text-muted-foreground mt-1">Search by name, type, or extracted OCR text</p>
      </div>

      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
        {loading && <Loader2 className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />}
        <Input
          value={query}
          onChange={e => setQuery(e.target.value)}
          className="pl-12 pr-10 h-12 text-base rounded-xl"
          placeholder="Search documents…"
          autoFocus
        />
      </div>

      {query.trim() && (
        <p className="text-xs text-muted-foreground">
          {loading ? 'Searching…' : `${results.length} result${results.length !== 1 ? 's' : ''} for "${query}"`}
        </p>
      )}

      <div className="space-y-2">
        {results.map(doc => (
          <button
            key={doc.id}
            onClick={() => navigate('/documents')}
            className="w-full stat-card !p-4 flex items-center gap-4 text-left hover:border-primary/40 transition-colors"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <FileText className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{doc.documentName}</p>
              <p className="text-[11px] text-muted-foreground">{DOCUMENT_CATEGORIES[doc.documentType as keyof typeof DOCUMENT_CATEGORIES] || doc.documentType}</p>
              {doc.extractedText && (
                <p className="text-[11px] text-muted-foreground mt-0.5 truncate">
                  {highlight(doc.extractedText, query)}
                </p>
              )}
            </div>
            <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
          </button>
        ))}
      </div>

      {!loading && query.trim() && results.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Search className="h-10 w-10 text-muted-foreground mb-3" />
          <p className="text-sm font-medium text-foreground">No documents found</p>
          <p className="text-xs text-muted-foreground mt-1">Try a different keyword</p>
        </div>
      )}
    </div>
  );
}
