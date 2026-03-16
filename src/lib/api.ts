// Central API service — all backend calls go through here

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

function getToken(): string | null {
  return localStorage.getItem('smart_archive_token');
}

function authHeaders(): Record<string, string> {
  const token = getToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function handleResponse<T>(res: Response): Promise<T> {
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data as T;
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

export async function apiSignup(name: string, email: string, password: string, pin: string) {
  const res = await fetch(`${BASE_URL}/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password, pin }),
  });
  return handleResponse<{ token: string; user: ApiUser }>(res);
}

export async function apiLogin(email: string, password: string) {
  const res = await fetch(`${BASE_URL}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  return handleResponse<{ token: string; user: ApiUser }>(res);
}

export async function apiPinLogin(email: string, pin: string) {
  const res = await fetch(`${BASE_URL}/pin-login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, pin }),
  });
  return handleResponse<{ token: string; user: ApiUser }>(res);
}

export async function apiGetMe() {
  const res = await fetch(`${BASE_URL}/me`, { headers: authHeaders() });
  return handleResponse<{ user: ApiUser }>(res);
}

export async function apiUpdateProfile(data: { name?: string; pin?: string; oldPassword?: string; newPassword?: string }) {
  const res = await fetch(`${BASE_URL}/update-profile`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(data),
  });
  return handleResponse<{ user: ApiUser }>(res);
}

// ─── Documents ────────────────────────────────────────────────────────────────

export async function apiUploadDocument(file: File): Promise<{ document: ApiDocument }> {
  const formData = new FormData();
  formData.append('file', file);
  const token = getToken();
  const res = await fetch(`${BASE_URL}/upload`, {
    method: 'POST',
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: formData,
  });
  return handleResponse<{ document: ApiDocument }>(res);
}

export async function apiGetDocuments() {
  const res = await fetch(`${BASE_URL}/documents`, { headers: authHeaders() });
  return handleResponse<{ documents: ApiDocument[] }>(res);
}

export async function apiGetDocument(id: number) {
  const res = await fetch(`${BASE_URL}/document/${id}`, { headers: authHeaders() });
  return handleResponse<{ document: ApiDocument }>(res);
}

export async function apiDeleteDocument(id: number) {
  const res = await fetch(`${BASE_URL}/document/${id}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  return handleResponse<{ message: string }>(res);
}

export async function apiSearch(q: string) {
  const res = await fetch(`${BASE_URL}/search?q=${encodeURIComponent(q)}`, {
    headers: authHeaders(),
  });
  return handleResponse<{ documents: ApiDocument[] }>(res);
}

export async function apiGetStats() {
  const res = await fetch(`${BASE_URL}/stats`, { headers: authHeaders() });
  return handleResponse<ApiStats>(res);
}

export function apiFileUrl(docId: number): string {
  const token = getToken();
  return `${BASE_URL}/file/${docId}?token=${token}`;
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ApiUser {
  id: number;
  name: string;
  email: string;
  pin: string;
  created_at: string;
}

export interface ApiDocument {
  id: number;
  userId: number;
  documentName: string;
  documentType: string;
  filePath: string;
  fileSize: number;
  mimeType: string;
  extractedText: string;
  uploadStatus: 'pending' | 'processing' | 'completed' | 'error';
  syncStatus: 'synced' | 'pending' | 'offline';
  createdAt: string;
  ocrMetadata?: ApiOcrMetadata | null;
}

export interface ApiOcrMetadata {
  id: number;
  documentId: number;
  name?: string;
  dob?: string;
  gender?: string;
  aadhaarNumber?: string;
  panNumber?: string;
  imageUrl?: string;
}

export interface ApiStats {
  total: number;
  storageUsed: number;
  synced: number;
  byType: Record<string, number>;
  byMonth: Record<string, number>;
  recent: ApiDocument[];
}

// ─── Token helpers ────────────────────────────────────────────────────────────

export function saveToken(token: string) {
  localStorage.setItem('smart_archive_token', token);
}

export function clearToken() {
  localStorage.removeItem('smart_archive_token');
}

export function hasToken(): boolean {
  return !!getToken();
}
