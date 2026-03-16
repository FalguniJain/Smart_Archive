import { useAuth } from '@/contexts/AuthContext';
import { apiGetStats, type ApiStats, type ApiDocument } from '@/lib/api';
import { DOCUMENT_CATEGORIES } from '@/lib/types';
import { FileText, Upload, HardDrive, TrendingUp, ScanLine, UploadCloud, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { toast } from 'sonner';

const PIE_COLORS = ['hsl(220, 70%, 50%)', 'hsl(160, 60%, 45%)', 'hsl(38, 92%, 50%)', 'hsl(0, 72%, 51%)', 'hsl(280, 60%, 50%)'];

function formatBytes(bytes: number) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

function SyncBadge({ status }: { status: string }) {
  const cfg: Record<string, string> = {
    synced: 'status-synced',
    pending: 'status-pending',
    offline: 'status-offline',
  };
  return <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${cfg[status] || 'status-pending'}`}>{status}</span>;
}

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState<ApiStats | null>(null);
  const [loading, setLoading] = useState(true);

  const loadStats = () => {
    setLoading(true);
    apiGetStats()
      .then(setStats)
      .catch(e => toast.error(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadStats(); }, []);

  const statCards = stats ? [
    { label: 'Total Documents', value: stats.total, icon: FileText, color: 'gradient-primary' },
    { label: 'Recent Uploads', value: stats.recent.length, icon: Upload, color: 'gradient-accent' },
    { label: 'Storage Used', value: formatBytes(stats.storageUsed), icon: HardDrive, color: 'gradient-warm' },
    { label: 'Synced', value: stats.synced, icon: TrendingUp, color: 'gradient-primary' },
  ] : [];

  const pieData = stats ? Object.entries(stats.byType).map(([key, value]) => ({
    name: DOCUMENT_CATEGORIES[key as keyof typeof DOCUMENT_CATEGORIES] || key,
    value,
  })) : [];

  const barData = stats ? Object.entries(stats.byMonth).map(([month, count]) => ({ month, count })) : [];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">Welcome back, {user?.name}</p>
        </div>
        <button onClick={loadStats} className="p-2 rounded-lg hover:bg-muted transition-colors" title="Refresh">
          <RefreshCw className={`h-4 w-4 text-muted-foreground ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="stat-card h-24 animate-pulse bg-muted" />
          ))
        ) : statCards.map((s, i) => (
          <div key={i} className="stat-card flex items-center gap-4">
            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${s.color}`}>
              <s.icon className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{s.value}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="stat-card">
          <h3 className="text-sm font-semibold text-foreground mb-4">Documents by Type</h3>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" label={({ name, value }) => `${name}: ${value}`} labelLine={false}>
                  {pieData.map((_, index) => <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[200px] flex items-center justify-center text-muted-foreground text-sm">No documents yet</div>
          )}
        </div>

        <div className="stat-card">
          <h3 className="text-sm font-semibold text-foreground mb-4">Uploads per Month</h3>
          {barData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={barData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[200px] flex items-center justify-center text-muted-foreground text-sm">No data yet</div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-4">
        <button onClick={() => navigate('/upload')} className="stat-card flex items-center gap-4 cursor-pointer hover:border-primary/40 transition-colors text-left">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <ScanLine className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">Scan Document</p>
            <p className="text-xs text-muted-foreground">Upload & OCR process</p>
          </div>
        </button>
        <button onClick={() => navigate('/upload')} className="stat-card flex items-center gap-4 cursor-pointer hover:border-primary/40 transition-colors text-left">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/10">
            <UploadCloud className="h-5 w-5 text-accent" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">Upload Document</p>
            <p className="text-xs text-muted-foreground">Drag & drop files</p>
          </div>
        </button>
      </div>

      {/* Recent Documents */}
      {stats && stats.recent.length > 0 && (
        <div className="stat-card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-foreground">Recent Documents</h3>
            <button onClick={() => navigate('/documents')} className="text-xs text-primary hover:underline">View all</button>
          </div>
          <div className="space-y-2">
            {stats.recent.map((doc: ApiDocument) => (
              <div key={doc.id} className="flex items-center gap-3 py-2 border-b border-border last:border-0">
                <FileText className="h-4 w-4 text-primary shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{doc.documentName}</p>
                  <p className="text-[11px] text-muted-foreground">{DOCUMENT_CATEGORIES[doc.documentType as keyof typeof DOCUMENT_CATEGORIES] || doc.documentType}</p>
                </div>
                <SyncBadge status={doc.syncStatus} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
