import { useState, useCallback, useRef, useEffect } from 'react';
import { apiUploadDocument } from '@/lib/api';
import { Upload, FileText, CheckCircle2, AlertCircle, Loader2, X, Image, File, WifiOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';

type UploadStatus = 'pending' | 'processing' | 'completed' | 'error';

interface QueueItem {
  id: string;
  file: File;
  status: UploadStatus;
  progress: number;
  errorMsg?: string;
}

const ACCEPTED = ['.pdf', '.png', '.jpg', '.jpeg'];

function getFileIcon(type: string) {
  if (type.startsWith('image/')) return Image;
  if (type === 'application/pdf') return FileText;
  return File;
}

export default function UploadPage() {
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const inputRef = useRef<HTMLInputElement>(null);
  const offlineQueueRef = useRef<QueueItem[]>([]);

  // Track online/offline status
  useEffect(() => {
    const goOnline = () => {
      setIsOnline(true);
      // Sync offline queue
      if (offlineQueueRef.current.length > 0) {
        toast.info(`Back online — syncing ${offlineQueueRef.current.length} queued file(s)`);
        const pending = [...offlineQueueRef.current];
        offlineQueueRef.current = [];
        pending.forEach(item => processFile(item));
      }
    };
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => { window.removeEventListener('online', goOnline); window.removeEventListener('offline', goOffline); };
  }, []);

  const processFile = useCallback(async (item: QueueItem) => {
    if (!navigator.onLine) {
      // Queue for later
      offlineQueueRef.current.push(item);
      setQueue(prev => prev.map(q => q.id === item.id ? { ...q, status: 'pending', progress: 0 } : q));
      toast.warning(`Offline — "${item.file.name}" queued for sync`);
      return;
    }

    // Animate progress to 40% while uploading
    setQueue(prev => prev.map(q => q.id === item.id ? { ...q, status: 'processing', progress: 10 } : q));

    const progressInterval = setInterval(() => {
      setQueue(prev => prev.map(q =>
        q.id === item.id && q.progress < 40 ? { ...q, progress: q.progress + 5 } : q
      ));
    }, 150);

    try {
      // Actual API upload + OCR (this is the real call)
      const { document } = await apiUploadDocument(item.file);
      clearInterval(progressInterval);

      // Animate to 100%
      for (let p = 40; p <= 100; p += 10) {
        await new Promise(r => setTimeout(r, 60));
        setQueue(prev => prev.map(q => q.id === item.id ? { ...q, progress: p } : q));
      }

      setQueue(prev => prev.map(q => q.id === item.id ? { ...q, status: 'completed', progress: 100 } : q));
      toast.success(`"${document.documentName}" processed — ${document.documentType.replace('_', ' ')}`);
    } catch (err: unknown) {
      clearInterval(progressInterval);
      const msg = err instanceof Error ? err.message : 'Upload failed';
      setQueue(prev => prev.map(q => q.id === item.id ? { ...q, status: 'error', progress: 0, errorMsg: msg } : q));
      toast.error(`Failed: ${item.file.name} — ${msg}`);
    }
  }, []);

  const addFiles = useCallback((files: FileList | File[]) => {
    const items: QueueItem[] = Array.from(files)
      .filter(f => ACCEPTED.some(ext => f.name.toLowerCase().endsWith(ext)))
      .map(f => ({ id: crypto.randomUUID(), file: f, status: 'pending' as UploadStatus, progress: 0 }));

    if (items.length === 0) { toast.error('Only PDF, PNG, JPG files accepted'); return; }

    setQueue(prev => [...prev, ...items]);
    items.forEach(item => processFile(item));
    toast.success(`${items.length} file(s) queued`);
  }, [processFile]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    addFiles(e.dataTransfer.files);
  }, [addFiles]);

  const retryItem = (item: QueueItem) => {
    setQueue(prev => prev.map(q => q.id === item.id ? { ...q, status: 'pending', progress: 0, errorMsg: undefined } : q));
    processFile({ ...item, status: 'pending', progress: 0 });
  };

  const removeItem = (id: string) => setQueue(prev => prev.filter(q => q.id !== id));

  const statusConfig = {
    pending: { icon: Loader2, color: 'text-muted-foreground', label: 'Pending' },
    processing: { icon: Loader2, color: 'text-primary', label: 'Processing…' },
    completed: { icon: CheckCircle2, color: 'text-accent', label: 'Completed' },
    error: { icon: AlertCircle, color: 'text-destructive', label: 'Error' },
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Upload Documents</h1>
          <p className="text-sm text-muted-foreground mt-1">Drag & drop or browse files. OCR processing is automatic.</p>
        </div>
        {!isOnline && (
          <div className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full status-offline">
            <WifiOff className="h-3 w-3" /> Offline — uploads will sync when reconnected
          </div>
        )}
      </div>

      {/* Drop Zone */}
      <div
        onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={`border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all ${
          isDragging ? 'border-primary bg-primary/5 scale-[1.01]' : 'border-border hover:border-primary/40 hover:bg-muted/30'
        }`}
      >
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 mx-auto mb-4">
          <Upload className="h-8 w-8 text-primary" />
        </div>
        <p className="text-base font-medium text-foreground">Drop files here or click to browse</p>
        <p className="text-sm text-muted-foreground mt-1">PDF, PNG, JPG — Max 50MB per file</p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,.png,.jpg,.jpeg"
          className="hidden"
          onChange={e => e.target.files && addFiles(e.target.files)}
        />
      </div>

      {/* Queue */}
      {queue.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-foreground">Upload Queue ({queue.length})</h3>
          {queue.map(item => {
            const cfg = statusConfig[item.status];
            const Icon = cfg.icon;
            const FileIcon = getFileIcon(item.file.type);
            return (
              <div key={item.id} className="stat-card !p-4">
                <div className="flex items-center gap-3 mb-2">
                  <FileIcon className="h-5 w-5 text-primary shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{item.file.name}</p>
                    <p className="text-[11px] text-muted-foreground">{(item.file.size / 1024).toFixed(1)} KB</p>
                    {item.errorMsg && <p className="text-[11px] text-destructive mt-0.5">{item.errorMsg}</p>}
                  </div>
                  <span className={`flex items-center gap-1 text-xs font-medium ${cfg.color}`}>
                    <Icon className={`h-3.5 w-3.5 ${item.status === 'processing' ? 'animate-spin' : ''}`} />
                    {cfg.label}
                  </span>
                  {item.status === 'error' && (
                    <button onClick={() => retryItem(item)} className="text-xs text-primary hover:underline px-2">Retry</button>
                  )}
                  {(item.status === 'completed' || item.status === 'error') && (
                    <button onClick={() => removeItem(item.id)} className="p-1 hover:bg-muted rounded">
                      <X className="h-3.5 w-3.5 text-muted-foreground" />
                    </button>
                  )}
                </div>
                <Progress value={item.progress} className="h-1.5" />
              </div>
            );
          })}

          {queue.every(q => q.status === 'completed' || q.status === 'error') && (
            <div className="text-center">
              <Button variant="outline" onClick={() => setQueue([])}>Clear Queue</Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
