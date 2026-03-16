import { useState, useEffect, useCallback } from 'react';
import { apiGetDocuments, apiDeleteDocument, type ApiDocument } from '@/lib/api';
import { DOCUMENT_CATEGORIES, DocumentType } from '@/lib/types';
import { FileText, Search, Trash2, Download, Eye, FolderOpen, Image, Loader2, RefreshCw } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';

function formatBytes(b: number) {
  if (b === 0) return '0 B';
  const k = 1024, s = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(b) / Math.log(k));
  return `${parseFloat((b / Math.pow(k, i)).toFixed(1))} ${s[i]}`;
}

function SyncBadge({ status }: { status: string }) {
  const cfg: Record<string, string> = { synced: 'status-synced', pending: 'status-pending', offline: 'status-offline' };
  return <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${cfg[status] || 'status-pending'}`}>{status}</span>;
}

function StatusBadge({ status }: { status: string }) {
  const cfg: Record<string, string> = {
    completed: 'bg-accent/10 text-accent',
    processing: 'bg-primary/10 text-primary',
    pending: 'bg-muted text-muted-foreground',
    error: 'bg-destructive/10 text-destructive',
  };
  return <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${cfg[status] || 'bg-muted text-muted-foreground'}`}>{status}</span>;
}

export default function Documents() {
  const [docs, setDocs] = useState<ApiDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<DocumentType | 'all'>('all');
  const [selectedDoc, setSelectedDoc] = useState<ApiDocument | null>(null);
  const [deleting, setDeleting] = useState<number | null>(null);

  const loadDocs = useCallback(() => {
    setLoading(true);
    apiGetDocuments()
      .then(({ documents }) => setDocs(documents))
      .catch(e => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { loadDocs(); }, [loadDocs]);

  const filtered = docs.filter(d => {
    const matchCat = category === 'all' || d.documentType === category;
    const q = search.toLowerCase();
    const matchSearch = !q || d.documentName.toLowerCase().includes(q) ||
      (d.extractedText || '').toLowerCase().includes(q) ||
      d.documentType.toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  const handleDelete = async (doc: ApiDocument) => {
    if (!confirm(`Delete "${doc.documentName}"?`)) return;
    setDeleting(doc.id);
    try {
      await apiDeleteDocument(doc.id);
      setDocs(prev => prev.filter(d => d.id !== doc.id));
      if (selectedDoc?.id === doc.id) setSelectedDoc(null);
      toast.success('Document deleted');
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Delete failed');
    } finally {
      setDeleting(null);
    }
  };

  const handleDownload = (doc: ApiDocument) => {
    const token = localStorage.getItem('smart_archive_token');
    const url = `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/file/${doc.id}`;
    const a = document.createElement('a');
    a.href = url;
    a.download = doc.documentName;
    // Use fetch to download with auth header
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.blob())
      .then(blob => {
        const blobUrl = URL.createObjectURL(blob);
        a.href = blobUrl;
        a.click();
        URL.revokeObjectURL(blobUrl);
      })
      .catch(() => toast.error('Download failed'));
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">My Documents</h1>
          <p className="text-sm text-muted-foreground mt-1">{filtered.length} document{filtered.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={loadDocs} className="p-2 rounded-lg hover:bg-muted transition-colors self-end sm:self-auto" title="Refresh">
          <RefreshCw className={`h-4 w-4 text-muted-foreground ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input value={search} onChange={e => setSearch(e.target.value)} className="pl-10" placeholder="Search by name, type, or text…" />
        </div>
        <select
          value={category}
          onChange={e => setCategory(e.target.value as DocumentType | 'all')}
          className="h-10 rounded-lg border border-input bg-background px-3 text-sm text-foreground"
        >
          <option value="all">All Categories</option>
          {Object.entries(DOCUMENT_CATEGORIES).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
      </div>

      {/* Document grid */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <FolderOpen className="h-12 w-12 text-muted-foreground mb-3" />
          <p className="text-sm font-medium text-foreground">No documents found</p>
          <p className="text-xs text-muted-foreground mt-1">{search ? 'Try a different search' : 'Upload your first document to get started'}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(doc => (
            <div key={doc.id} className="stat-card flex flex-col gap-3">
              {/* Thumbnail / Icon */}
              <div className="h-28 rounded-lg bg-muted flex items-center justify-center overflow-hidden">
                {doc.mimeType?.startsWith('image/') ? (
                  <img
                    src={`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/file/${doc.id}`}
                    alt={doc.documentName}
                    className="h-full w-full object-cover"
                    onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                  />
                ) : (
                  <FileText className="h-10 w-10 text-muted-foreground" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{doc.documentName}</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {DOCUMENT_CATEGORIES[doc.documentType as keyof typeof DOCUMENT_CATEGORIES] || doc.documentType} · {formatBytes(doc.fileSize)}
                </p>
                <p className="text-[11px] text-muted-foreground">{new Date(doc.createdAt).toLocaleDateString()}</p>
              </div>

              <div className="flex items-center gap-2">
                <SyncBadge status={doc.syncStatus} />
                <StatusBadge status={doc.uploadStatus} />
                <div className="flex-1" />
                <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => setSelectedDoc(doc)} title="Preview">
                  <Eye className="h-3.5 w-3.5" />
                </Button>
                <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => handleDownload(doc)} title="Download">
                  <Download className="h-3.5 w-3.5" />
                </Button>
                <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-destructive hover:text-destructive" onClick={() => handleDelete(doc)} disabled={deleting === doc.id} title="Delete">
                  {deleting === doc.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Preview Dialog */}
      <Dialog open={!!selectedDoc} onOpenChange={v => !v && setSelectedDoc(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="truncate">{selectedDoc?.documentName}</DialogTitle>
          </DialogHeader>
          {selectedDoc && (
            <div className="space-y-4">
              {/* File preview */}
              <div className="rounded-xl bg-muted overflow-hidden flex items-center justify-center min-h-[200px]">
                {selectedDoc.mimeType?.startsWith('image/') ? (
                  <img
                    src={`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/file/${selectedDoc.id}`}
                    alt={selectedDoc.documentName}
                    className="max-w-full max-h-[400px] object-contain"
                  />
                ) : selectedDoc.mimeType === 'application/pdf' ? (
                  <iframe
                    src={`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/file/${selectedDoc.id}`}
                    className="w-full h-[400px] rounded"
                    title={selectedDoc.documentName}
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2 py-8">
                    <FileText className="h-12 w-12 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">Preview not available</p>
                  </div>
                )}
              </div>

              {/* Metadata */}
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><span className="text-xs text-muted-foreground block">Type</span>{DOCUMENT_CATEGORIES[selectedDoc.documentType as keyof typeof DOCUMENT_CATEGORIES] || selectedDoc.documentType}</div>
                <div><span className="text-xs text-muted-foreground block">Size</span>{formatBytes(selectedDoc.fileSize)}</div>
                <div><span className="text-xs text-muted-foreground block">Uploaded</span>{new Date(selectedDoc.createdAt).toLocaleString()}</div>
                <div><span className="text-xs text-muted-foreground block">Status</span><StatusBadge status={selectedDoc.uploadStatus} /></div>
              </div>

              {/* OCR Metadata */}
              {selectedDoc.ocrMetadata && (
                <div className="rounded-lg border border-border p-4 space-y-2">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Extracted Info</p>
                  {selectedDoc.ocrMetadata.name && <div className="flex gap-2 text-sm"><span className="text-muted-foreground w-28 shrink-0">Name</span><span className="font-medium">{selectedDoc.ocrMetadata.name}</span></div>}
                  {selectedDoc.ocrMetadata.dob && <div className="flex gap-2 text-sm"><span className="text-muted-foreground w-28 shrink-0">Date of Birth</span><span className="font-medium">{selectedDoc.ocrMetadata.dob}</span></div>}
                  {selectedDoc.ocrMetadata.gender && <div className="flex gap-2 text-sm"><span className="text-muted-foreground w-28 shrink-0">Gender</span><span className="font-medium">{selectedDoc.ocrMetadata.gender}</span></div>}
                  {selectedDoc.ocrMetadata.aadhaarNumber && <div className="flex gap-2 text-sm"><span className="text-muted-foreground w-28 shrink-0">Aadhaar No.</span><span className="font-medium font-mono">{selectedDoc.ocrMetadata.aadhaarNumber}</span></div>}
                  {selectedDoc.ocrMetadata.panNumber && <div className="flex gap-2 text-sm"><span className="text-muted-foreground w-28 shrink-0">PAN</span><span className="font-medium font-mono">{selectedDoc.ocrMetadata.panNumber}</span></div>}
                </div>
              )}

              {/* Extracted text */}
              {selectedDoc.extractedText && (
                <div className="rounded-lg border border-border p-4">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Extracted Text</p>
                  <pre className="text-xs text-foreground whitespace-pre-wrap font-mono leading-relaxed max-h-40 overflow-y-auto">{selectedDoc.extractedText}</pre>
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <Button onClick={() => handleDownload(selectedDoc)} className="flex-1" variant="outline">
                  <Download className="h-4 w-4 mr-2" /> Download
                </Button>
                <Button onClick={() => handleDelete(selectedDoc)} variant="destructive" disabled={deleting === selectedDoc.id}>
                  {deleting === selectedDoc.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
