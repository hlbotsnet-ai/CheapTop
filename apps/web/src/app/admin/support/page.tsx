'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import {
  MessageCircle, Send, Bot, User, CheckCheck,
  RefreshCw, CheckCircle2, XCircle, Sparkles, Users, Inbox,
  Image as ImageIcon, Camera, Loader2, Plus, ShoppingCart,
} from 'lucide-react';
import { io, Socket } from 'socket.io-client';

// ─── Types ────────────────────────────────────────────────────────────────────

interface SupportConversation {
  id: string;
  user_id: string | null;
  guest_name: string | null;
  guest_email: string | null;
  subject: string | null;
  status: 'open' | 'pending' | 'resolved' | 'closed';
  priority: 'low' | 'normal' | 'high' | 'urgent';
  assigned_to: string | null;
  last_message_at: string | null;
  created_at: string;
  user?: { id: string; full_name: string; email: string; avatar_url: string | null } | null;
  messages?: SupportMessage[];
}

interface SupportMessage {
  id: string;
  conversation_id: string;
  sender_id: string | null;
  sender_role: 'user' | 'agent' | 'system' | 'ai';
  content: string;
  attachments?: { url?: string; name?: string; size?: number; type?: string | 'order'; order_id?: string; payment_method?: string; qr_image_url?: string; crypto_address?: string }[];
  is_read: boolean;
  created_at: string;
}

interface Stats {
  open: number;
  pending: number;
  resolved: number;
  closed: number;
  unread: number;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const BASE = () => process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

async function compressImage(file: File, maxPx = 1200, quality = 0.75): Promise<File> {
  return new Promise((resolve) => {
    const img = new window.Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width > maxPx || height > maxPx) {
        if (width > height) { height = Math.round((height * maxPx) / width); width = maxPx; }
        else { width = Math.round((width * maxPx) / height); height = maxPx; }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width; canvas.height = height;
      canvas.getContext('2d')!.drawImage(img, 0, 0, width, height);
      canvas.toBlob((blob) => {
        if (!blob) return resolve(file);
        resolve(new File([blob], file.name.replace(/\.\w+$/, '.jpg'), { type: 'image/jpeg' }));
      }, 'image/jpeg', quality);
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
    img.src = url;
  });
}

const STATUS_COLORS: Record<string, string> = {
  open: 'bg-emerald-100 text-emerald-700',
  pending: 'bg-amber-100 text-amber-700',
  resolved: 'bg-blue-100 text-blue-700',
  closed: 'bg-slate-100 text-slate-500',
};

const PRIORITY_COLORS: Record<string, string> = {
  low: 'bg-slate-100 text-slate-500',
  normal: 'bg-blue-100 text-blue-600',
  high: 'bg-orange-100 text-orange-600',
  urgent: 'bg-red-100 text-red-600',
};

function formatTime(dateStr: string) {
  const d = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  if (diff < 60_000) return 'just now';
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h`;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit' });
}

function formatMsgTime(dateStr: string) {
  const d = new Date(dateStr);
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  const hhmm = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
  if (isToday) return hhmm;
  return `${d.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit' })} ${hhmm}`;
}

function formatDateSep(dateStr: string) {
  const d = new Date(dateStr);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function getDisplayName(conv: SupportConversation) {
  return conv.user?.full_name ?? conv.guest_name ?? conv.guest_email ?? 'Guest';
}

// ─── Conversation List Item ───────────────────────────────────────────────────

function ConvItem({
  conv, active, unread, onClick,
}: {
  conv: SupportConversation;
  active: boolean;
  unread: boolean;
  onClick: () => void;
}) {
  const lastMsg = conv.messages?.[0];
  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-4 py-3 border-b border-slate-100 hover:bg-slate-50 transition-colors ${active ? 'bg-indigo-50 border-l-2 border-l-indigo-500' : ''}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-white text-xs font-bold">
            {getDisplayName(conv).charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className={`text-sm font-medium truncate ${unread ? 'text-slate-900' : 'text-slate-700'}`}>
                {getDisplayName(conv)}
              </span>
              {unread && <span className="flex-shrink-0 w-2 h-2 rounded-full bg-indigo-500" />}
            </div>
            <p className="text-xs text-slate-500 truncate mt-0.5">
              {conv.subject ?? lastMsg?.content ?? 'New conversation'}
            </p>
          </div>
        </div>
        <div className="flex-shrink-0 flex flex-col items-end gap-1">
          <span className="text-[10px] text-slate-400">
            {conv.last_message_at ? formatTime(conv.last_message_at) : formatTime(conv.created_at)}
          </span>
          <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${PRIORITY_COLORS[conv.priority]}`}>
            {conv.priority}
          </span>
        </div>
      </div>
    </button>
  );
}

// ─── Message Bubble ──────────────────────────────────────────────────────────

function MsgBubble({ msg }: { msg: SupportMessage }) {
  const isAgent = msg.sender_role === 'agent';
  const isSystem = msg.sender_role === 'system';
  const isAi = msg.sender_role === 'ai';

  const attachments = Array.isArray(msg.attachments) ? msg.attachments : [];

  // Check if message has order attachment
  const orderAttachment = attachments.find((att) => att.type === 'order');

  if (isSystem) {
    if (orderAttachment) {
      return <OrderCard attachment={orderAttachment} content={msg.content} />;
    }
    return (
      <div className="flex justify-center my-3">
        <span className="text-xs text-slate-400 bg-slate-100 rounded-full px-3 py-1">{msg.content}</span>
      </div>
    );
  }

  if (isAi) {
    return (
      <div className="flex justify-center my-3">
        <div className="flex items-center gap-1.5 text-xs text-purple-600 bg-purple-50 border border-purple-100 rounded-full px-3 py-1.5">
          <Bot size={12} />
          <span>AI: {msg.content}</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex items-end gap-2 my-2 ${isAgent ? 'flex-row-reverse' : 'flex-row'}`}>
      <div className={`shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-xs text-white ${isAgent ? 'bg-indigo-500' : 'bg-slate-400'}`}>
        <User size={13} />
      </div>
      <div className={`max-w-[70%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${isAgent ? 'bg-indigo-500 text-white rounded-br-sm' : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm shadow-sm'}`}>
        {msg.content && <p className="whitespace-pre-wrap">{msg.content}</p>}
        {attachments.filter(att => att.url).map((att, i) => (
          <a key={i} href={`${BASE()}${att.url}`} target="_blank" rel="noreferrer" className="block mt-1.5">
            <img src={`${BASE()}${att.url}`} alt={att.name} className="max-w-full rounded-xl max-h-48 object-cover" />
          </a>
        ))}
        <div className={`mt-1 text-[10px] flex items-center gap-1 ${isAgent ? 'text-indigo-200 justify-end' : 'text-slate-400'}`}>
          {formatMsgTime(msg.created_at)}
          {isAgent && <CheckCheck size={10} className={msg.is_read ? 'text-blue-200' : 'text-indigo-300'} />}
        </div>
      </div>
    </div>
  );
}

// ─── Order Card ──────────────────────────────────────────────────────────────

function OrderCard({ attachment, content }: { attachment: any; content: string }) {
  const qc = useQueryClient();
  const [uploadingProof, setUploadingProof] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const uploadProofMutation = useMutation({
    mutationFn: (proofUrl: string) =>
      api.post(`/api/v1/support/admin/orders/${attachment.order_id}/proof`, { proof_url: proofUrl }),
    onSuccess: () => {
      alert('Payment proof uploaded!');
    },
  });

  const completeMutation = useMutation({
    mutationFn: () => api.patch(`/api/v1/support/admin/orders/${attachment.order_id}/complete`),
    onSuccess: () => {
      alert('Order completed!');
      qc.invalidateQueries({ queryKey: ['support-conv'] });
    },
  });

  const handleProofUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingProof(true);
    try {
      const compressed = await compressImage(file);
      const token = localStorage.getItem('access_token');
      const fd = new FormData();
      fd.append('file', compressed);
      const res = await fetch(`${BASE()}/api/v1/support/upload`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: fd,
      });
      if (!res.ok) throw new Error('Upload failed');
      const uploaded = await res.json();
      uploadProofMutation.mutate(uploaded.url);
    } catch (err) {
      alert('Upload failed');
    } finally {
      setUploadingProof(false);
    }
  };

  return (
    <div className="flex justify-center my-4">
      <div className="bg-white border-2 border-indigo-200 rounded-xl p-4 max-w-md w-full shadow-sm">
        <div className="flex items-start gap-3 mb-3">
          <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600">
            <ShoppingCart size={18} />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-slate-900">{content}</p>
            <p className="text-xs text-slate-500 mt-0.5">Order ID: {attachment.order_id?.slice(0, 8)}</p>
          </div>
        </div>

        {attachment.payment_method === 'manual_qr' && attachment.qr_image_url && (
          <div className="bg-slate-50 rounded-lg p-3 mb-3">
            <p className="text-xs font-semibold text-slate-600 mb-2">Scan QR to pay:</p>
            <img src={attachment.qr_image_url} alt="QR Code" className="w-full max-w-xs mx-auto rounded-lg" />
          </div>
        )}

        {attachment.payment_method === 'manual_crypto' && attachment.crypto_address && (
          <div className="bg-slate-50 rounded-lg p-3 mb-3">
            <p className="text-xs font-semibold text-slate-600 mb-1">Send crypto to:</p>
            <code className="text-xs text-indigo-600 break-all block bg-white px-2 py-1 rounded border border-slate-200">
              {attachment.crypto_address}
            </code>
          </div>
        )}

        <div className="flex gap-2">
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadingProof || uploadProofMutation.isPending}
            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-indigo-50 text-indigo-600 hover:bg-indigo-100 disabled:opacity-50 transition-colors"
          >
            {uploadingProof ? <Loader2 size={14} className="animate-spin" /> : <ImageIcon size={14} />}
            Upload Proof
          </button>
          <button
            onClick={() => completeMutation.mutate()}
            disabled={completeMutation.isPending}
            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-emerald-500 text-white hover:bg-emerald-600 disabled:opacity-50 transition-colors"
          >
            {completeMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
            Complete
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleProofUpload}
          className="hidden"
        />
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function SupportPage() {
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState('open');
  const [message, setMessage] = useState('');
  const [aiSuggestion, setAiSuggestion] = useState<string | null>(null);
  const [typingIndicator, setTypingIndicator] = useState(false);
  const [unreadConvIds, setUnreadConvIds] = useState<Set<string>>(new Set());
  const [imagePreview, setImagePreview] = useState<{ file: File; dataUrl: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [showOrderModal, setShowOrderModal] = useState(false);

  const socketRef = useRef<Socket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimer = useRef<NodeJS.Timeout | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  // ── Data fetching ──────────────────────────────────────────────────────────

  const { data: stats, refetch: refetchStats } = useQuery<Stats>({
    queryKey: ['support-stats'],
    queryFn: () => api.get('/api/v1/support/admin/stats'),
    refetchInterval: 30_000,
  });

  const { data: convData, isLoading: convsLoading, refetch: refetchConvs } = useQuery<{
    data: SupportConversation[];
    total: number;
  }>({
    queryKey: ['support-convs', statusFilter],
    queryFn: () => api.get(`/api/v1/support/admin/conversations?status=${statusFilter}&limit=50`),
    refetchInterval: 60_000,
  });
  const conversations = convData?.data ?? [];

  const { data: activeConv, refetch: refetchConv } = useQuery<SupportConversation>({
    queryKey: ['support-conv', selectedId],
    queryFn: () => api.get(`/api/v1/support/admin/conversations/${selectedId}`),
    enabled: !!selectedId,
  });

  // ── Socket.io ──────────────────────────────────────────────────────────────

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    const socket = io(`${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'}/chat`, {
      auth: { token },
      transports: ['websocket'],
    });
    socketRef.current = socket;

    socket.on('conversation:new', (conv: SupportConversation) => {
      qc.setQueryData(['support-convs', statusFilter], (old: any) => {
        if (!old) return old;
        return { ...old, data: [conv, ...old.data] };
      });
      setUnreadConvIds((prev) => new Set([...prev, conv.id]));
      refetchStats();
    });

    socket.on('message:new', (msg: SupportMessage) => {
      qc.setQueryData(['support-conv', msg.conversation_id], (old: any) => {
        if (!old) return old;
        const exists = old.messages?.find((m: SupportMessage) => m.id === msg.id);
        if (exists) return old;
        return { ...old, messages: [...(old.messages ?? []), msg] };
      });
      if (msg.conversation_id !== selectedId && msg.sender_role === 'user') {
        setUnreadConvIds((prev) => new Set([...prev, msg.conversation_id]));
      }
    });

    socket.on('ai:suggestion', ({ conversation_id, suggestion }: { conversation_id: string; suggestion: string }) => {
      if (conversation_id === selectedId) setAiSuggestion(suggestion);
    });

    socket.on('typing:start', (data: { conversation_id: string; sender_role: string }) => {
      if (data.conversation_id === selectedId && data.sender_role !== 'agent') {
        setTypingIndicator(true);
      }
    });

    socket.on('typing:stop', (data: { conversation_id: string }) => {
      if (data.conversation_id === selectedId) setTypingIndicator(false);
    });

    socket.on('message:read', () => {
      refetchStats();
    });

    socket.on('conversation:updated', () => {
      refetchConvs();
      if (selectedId) refetchConv();
    });

    return () => { socket.disconnect(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Join conversation room when selected changes
  useEffect(() => {
    if (!selectedId || !socketRef.current) return;
    socketRef.current.emit('join', { conversation_id: selectedId });
    setUnreadConvIds((prev) => { const s = new Set(prev); s.delete(selectedId); return s; });
    setAiSuggestion(null);
    setTypingIndicator(false);
    // Refresh stats so unread badge clears immediately
    refetchStats();
    window.dispatchEvent(new Event('cheaptop:support-read'));
  }, [selectedId]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConv?.messages?.length]);

  // ── Send message ──────────────────────────────────────────────────────────

  const sendMutation = useMutation({
    mutationFn: (payload: { content: string; attachments?: any[] }) =>
      api.post(`/api/v1/support/admin/conversations/${selectedId}/messages`, payload) as Promise<SupportMessage>,
    onSuccess: (msg) => {
      qc.setQueryData(['support-conv', selectedId], (old: any) => {
        if (!old) return old;
        if (old.messages?.find((m: SupportMessage) => m.id === msg.id)) return old;
        return { ...old, messages: [...(old.messages ?? []), msg] };
      });
      setMessage('');
      setAiSuggestion(null);
    },
  });

  const handleSend = useCallback(async () => {
    if ((!message.trim() && !imagePreview) || !selectedId || sendMutation.isPending) return;

    let attachment: { url: string; name: string; size: number; type: string } | undefined;
    if (imagePreview) {
      setUploading(true);
      try {
        const token = localStorage.getItem('access_token');
        const fd = new FormData();
        fd.append('file', imagePreview.file);
        const res = await fetch(`${BASE()}/api/v1/support/upload`, {
          method: 'POST',
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          body: fd,
        });
        if (res.ok) attachment = await res.json();
      } catch { /* ignore */ } finally {
        setUploading(false);
        setImagePreview(null);
      }
    }

    sendMutation.mutate({
      content: message.trim(),
      attachments: attachment ? [attachment] : undefined,
    });
  }, [message, imagePreview, selectedId, sendMutation]);

  const handleImageSelect = useCallback(async (file: File | null | undefined) => {
    if (!file) return;
    const compressed = await compressImage(file);
    const reader = new FileReader();
    reader.onload = (e) => setImagePreview({ file: compressed, dataUrl: e.target?.result as string });
    reader.readAsDataURL(compressed);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleTyping = (val: string) => {
    setMessage(val);
    if (!selectedId || !socketRef.current) return;
    socketRef.current.emit('typing:start', { conversation_id: selectedId });
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => {
      socketRef.current?.emit('typing:stop', { conversation_id: selectedId });
    }, 2000);
  };

  // ── Status update ─────────────────────────────────────────────────────────

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/api/v1/support/admin/conversations/${id}`, { status }),
    onSuccess: () => { refetchConvs(); if (selectedId) refetchConv(); refetchStats(); },
  });

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] overflow-hidden">
      {/* ── Top bar ── */}
      <div className="flex-shrink-0 flex items-center justify-between px-5 py-3 border-b border-slate-200 bg-white">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-bold text-slate-900">Support</h1>
          {stats && (
            <div className="flex items-center gap-2 text-sm">
              <span className="flex items-center gap-1 text-emerald-600 font-medium">
                <Inbox size={14} /> {stats.open} open
              </span>
              {stats.unread > 0 && (
                <span className="bg-red-500 text-white text-xs font-bold px-1.5 py-0.5 rounded-full">
                  {stats.unread} unread
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── Chat Layout ── */}
      <div className="flex-1 flex overflow-hidden min-h-0">
        {/* Sidebar: conversation list */}
        <div className="w-72 flex-shrink-0 flex flex-col border-r border-slate-200 bg-white">
          {/* Status filter */}
          <div className="flex-shrink-0 p-3 border-b border-slate-100">
            <div className="flex gap-1 flex-wrap">
              {['open', 'pending', 'resolved', 'closed'].map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${statusFilter === s ? 'bg-indigo-500 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
                >
                  {s}
                  {s === 'open' && stats?.open ? ` (${stats.open})` : ''}
                  {s === 'pending' && stats?.pending ? ` (${stats.pending})` : ''}
                </button>
              ))}
            </div>
          </div>

          {/* List */}
          <div className="flex-1 overflow-y-auto">
            {convsLoading ? (
              <div className="flex justify-center py-8">
                <RefreshCw size={18} className="animate-spin text-slate-300" />
              </div>
            ) : conversations.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                <MessageCircle size={32} className="mb-2 opacity-30" />
                <p className="text-sm">No conversations</p>
              </div>
            ) : (
              conversations.map((conv) => (
                <ConvItem
                  key={conv.id}
                  conv={conv}
                  active={conv.id === selectedId}
                  unread={unreadConvIds.has(conv.id)}
                  onClick={() => setSelectedId(conv.id)}
                />
              ))
            )}
          </div>
        </div>

        {/* Center: chat window */}
        <div className="flex-1 flex flex-col min-w-0 bg-slate-50">
          {!selectedId ? (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
              <MessageCircle size={48} className="mb-3 opacity-20" />
              <p className="text-base font-medium">Select a conversation</p>
              <p className="text-sm mt-1">to start supporting customers</p>
            </div>
          ) : (
            <>
              {/* Conversation header */}
              <div className="flex-shrink-0 flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-white">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-white text-sm font-bold">
                    {activeConv ? getDisplayName(activeConv).charAt(0).toUpperCase() : '?'}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{activeConv ? getDisplayName(activeConv) : '...'}</p>
                    {activeConv?.subject && <p className="text-xs text-slate-500">{activeConv.subject}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowOrderModal(true)}
                    className="flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 px-2.5 py-1.5 rounded-lg transition-colors font-medium"
                  >
                    <Plus size={14} /> Create Order
                  </button>
                  {activeConv && (
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${STATUS_COLORS[activeConv.status]}`}>
                      {activeConv.status}
                    </span>
                  )}
                  {activeConv?.status === 'open' && (
                    <button
                      onClick={() => updateStatus.mutate({ id: selectedId, status: 'resolved' })}
                      className="flex items-center gap-1 text-xs text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 px-2 py-1 rounded-lg transition-colors"
                    >
                      <CheckCircle2 size={13} /> Resolved
                    </button>
                  )}
                  {activeConv?.status === 'resolved' && (
                    <button
                      onClick={() => updateStatus.mutate({ id: selectedId, status: 'closed' })}
                      className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-700 hover:bg-slate-100 px-2 py-1 rounded-lg transition-colors"
                    >
                      <XCircle size={13} /> Close
                    </button>
                  )}
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto px-4 py-4">
                {activeConv?.messages?.map((msg, i, arr) => {
                  const prevMsg = arr[i - 1];
                  const showDate = !prevMsg || new Date(msg.created_at).toDateString() !== new Date(prevMsg.created_at).toDateString();
                  return (
                    <div key={msg.id}>
                      {showDate && (
                        <div className="flex items-center gap-2 my-3">
                          <div className="flex-1 h-px bg-slate-200" />
                          <span className="text-[11px] text-slate-400 font-medium px-2">{formatDateSep(msg.created_at)}</span>
                          <div className="flex-1 h-px bg-slate-200" />
                        </div>
                      )}
                      <MsgBubble msg={msg} />
                    </div>
                  );
                })}
                {typingIndicator && (
                  <div className="flex items-end gap-2 my-2">
                    <div className="w-7 h-7 rounded-full bg-slate-400 flex items-center justify-center">
                      <User size={13} className="text-white" />
                    </div>
                    <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm">
                      <div className="flex gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* AI suggestion bar */}
              {aiSuggestion && (
                <div className="flex-shrink-0 mx-4 mb-2 flex items-center gap-2 bg-purple-50 border border-purple-100 rounded-xl px-3 py-2">
                  <Sparkles size={14} className="text-purple-500 flex-shrink-0" />
                  <p className="flex-1 text-xs text-purple-700 line-clamp-2">{aiSuggestion}</p>
                  <button
                    onClick={() => { setMessage(aiSuggestion); setAiSuggestion(null); }}
                    className="flex-shrink-0 text-xs text-purple-600 hover:text-purple-800 font-medium px-2 py-0.5 rounded-lg hover:bg-purple-100 transition-colors"
                  >
                    Use
                  </button>
                  <button
                    onClick={() => setAiSuggestion(null)}
                    className="flex-shrink-0 text-slate-400 hover:text-slate-600"
                  >
                    ×
                  </button>
                </div>
              )}

              {/* Input */}
              <div className="shrink-0 px-4 pb-4">
                {/* Image preview */}
                {imagePreview && (
                  <div className="relative mb-2 inline-block">
                    <img src={imagePreview.dataUrl} alt="preview" className="h-24 rounded-xl object-cover border border-slate-200" />
                    <button
                      onClick={() => setImagePreview(null)}
                      className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-slate-700 text-white flex items-center justify-center"
                    >
                      <XCircle size={14} />
                    </button>
                  </div>
                )}
                <div className="flex items-end gap-1.5 bg-white rounded-2xl border border-slate-200 shadow-sm p-2">
                  {/* Gallery */}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={activeConv?.status === 'closed'}
                    className="shrink-0 w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-indigo-500 hover:bg-slate-50 disabled:opacity-40 transition-colors"
                    title="Attach image"
                  >
                    <ImageIcon size={16} />
                  </button>
                  {/* Camera */}
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    disabled={activeConv?.status === 'closed'}
                    className="shrink-0 w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-indigo-500 hover:bg-slate-50 disabled:opacity-40 transition-colors"
                    title="Take photo"
                  >
                    <Camera size={16} />
                  </button>
                  <textarea
                    rows={2}
                    value={message}
                    onChange={(e) => handleTyping(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Type a message... (Enter to send)"
                    disabled={activeConv?.status === 'closed'}
                    className="flex-1 resize-none bg-transparent text-sm text-slate-800 placeholder-slate-400 outline-none px-2 py-1 max-h-32 disabled:opacity-50"
                  />
                  <button
                    onClick={handleSend}
                    disabled={(!message.trim() && !imagePreview) || sendMutation.isPending || uploading || activeConv?.status === 'closed'}
                    className="shrink-0 w-9 h-9 rounded-xl bg-indigo-500 hover:bg-indigo-600 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center text-white transition-colors"
                  >
                    {uploading || sendMutation.isPending ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
                  </button>
                </div>
                {/* Hidden file inputs */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImageSelect(e.target.files?.[0])}
                />
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => handleImageSelect(e.target.files?.[0])}
                />
                {activeConv?.status === 'closed' && (
                  <p className="text-center text-xs text-slate-400 mt-1.5">This conversation is closed</p>
                )}
              </div>
            </>
          )}
        </div>

        {/* Right panel: conversation info */}
        <div className="w-64 flex-shrink-0 border-l border-slate-200 bg-white overflow-y-auto">
          {!activeConv ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-300">
              <Users size={32} />
            </div>
          ) : (
            <div className="p-4 space-y-4">
              {/* User info */}
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Customer</p>
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-white font-bold">
                    {getDisplayName(activeConv).charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{getDisplayName(activeConv)}</p>
                    <p className="text-xs text-slate-500">
                      {activeConv.user?.email ?? activeConv.guest_email ?? 'Guest'}
                    </p>
                  </div>
                </div>
              </div>

              <hr className="border-slate-100" />

              {/* Conversation details */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Details</p>
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Status</span>
                    <span className={`px-1.5 py-0.5 rounded-full font-medium ${STATUS_COLORS[activeConv.status]}`}>
                      {activeConv.status}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Priority</span>
                    <span className={`px-1.5 py-0.5 rounded-full font-medium ${PRIORITY_COLORS[activeConv.priority]}`}>
                      {activeConv.priority}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Created</span>
                    <span className="text-slate-700">{new Date(activeConv.created_at).toLocaleDateString('en-GB')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Messages</span>
                    <span className="text-slate-700">{activeConv.messages?.length ?? 0}</span>
                  </div>
                </div>
              </div>

              <hr className="border-slate-100" />

              {/* Quick actions */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</p>
                <div className="space-y-1.5">
                  {(['open', 'pending', 'resolved', 'closed'] as const).map((s) => (
                    <button
                      key={s}
                      disabled={activeConv.status === s || updateStatus.isPending}
                      onClick={() => updateStatus.mutate({ id: activeConv.id, status: s })}
                      className={`w-full text-left text-xs px-3 py-1.5 rounded-lg transition-colors ${activeConv.status === s ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-800'}`}
                    >
                      → Set to <strong>{s}</strong>
                    </button>
                  ))}
                </div>
              </div>

              <hr className="border-slate-100" />

              {/* Priority update */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Priority</p>
                <div className="grid grid-cols-2 gap-1">
                  {(['low', 'normal', 'high', 'urgent'] as const).map((p) => (
                    <button
                      key={p}
                      disabled={activeConv.priority === p}
                      onClick={() =>
                        api.patch(`/api/v1/support/admin/conversations/${activeConv.id}`, { priority: p }).then(() => {
                          refetchConv();
                        })
                      }
                      className={`text-xs py-1 rounded-lg font-medium transition-colors ${activeConv.priority === p ? PRIORITY_COLORS[p] + ' ring-1 ring-inset ring-current' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'}`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Order Creation Modal */}
      {showOrderModal && <OrderModal conversationId={selectedId!} onClose={() => setShowOrderModal(false)} />}
    </div>
  );
}

// ─── Order Creation Modal ─────────────────────────────────────────────────────

interface OrderItem {
  name: string;
  quantity: number;
  unit_price: number;
}

function OrderModal({ conversationId, onClose }: { conversationId: string; onClose: () => void }) {
  const qc = useQueryClient();
  const [items, setItems] = useState<OrderItem[]>([{ name: '', quantity: 1, unit_price: 0 }]);
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'manual_qr' | 'manual_crypto'>('manual_qr');
  const [qrImageUrl, setQrImageUrl] = useState('');
  const [cryptoAddress, setCryptoAddress] = useState('');
  const [amountUsd, setAmountUsd] = useState<number | ''>('');

  const createOrderMutation = useMutation({
    mutationFn: (payload: any) => api.post(`/api/v1/support/admin/conversations/${conversationId}/orders`, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['support-conv', conversationId] });
      onClose();
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amountUsd) {
      alert('Please enter amount in USD');
      return;
    }
    createOrderMutation.mutate({
      items: items.filter(i => i.name && i.unit_price > 0),
      notes,
      payment_method: paymentMethod,
      qr_image_url: paymentMethod === 'manual_qr' ? qrImageUrl : undefined,
      crypto_address: paymentMethod === 'manual_crypto' ? cryptoAddress : undefined,
      amount_usd: amountUsd,
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <ShoppingCart size={20} /> Create Order
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <XCircle size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Items */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Order Items</label>
            {items.map((item, idx) => (
              <div key={idx} className="flex gap-2 mb-2">
                <input
                  type="text"
                  placeholder="Item name"
                  value={item.name}
                  onChange={(e) => {
                    const newItems = [...items];
                    newItems[idx].name = e.target.value;
                    setItems(newItems);
                  }}
                  className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
                  required
                />
                <input
                  type="number"
                  placeholder="Qty"
                  value={item.quantity}
                  onChange={(e) => {
                    const newItems = [...items];
                    newItems[idx].quantity = parseInt(e.target.value) || 1;
                    setItems(newItems);
                  }}
                  className="w-20 px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
                  min="1"
                  required
                />
                <input
                  type="number"
                  placeholder="Price"
                  value={item.unit_price}
                  onChange={(e) => {
                    const newItems = [...items];
                    newItems[idx].unit_price = parseFloat(e.target.value) || 0;
                    setItems(newItems);
                  }}
                  className="w-28 px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
                  min="0"
                  step="0.01"
                  required
                />
                {items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setItems(items.filter((_, i) => i !== idx))}
                    className="text-red-500 hover:text-red-700"
                  >
                    <XCircle size={18} />
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={() => setItems([...items, { name: '', quantity: 1, unit_price: 0 }])}
              className="text-xs text-indigo-600 hover:text-indigo-700 font-medium flex items-center gap-1 mt-1"
            >
              <Plus size={14} /> Add item
            </button>
          </div>

          {/* Amount USD */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Amount (USD)</label>
            <input
              type="number"
              placeholder="e.g. 10.50"
              value={amountUsd}
              onChange={(e) => setAmountUsd(e.target.value ? parseFloat(e.target.value) : '')}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
              min="0"
              step="0.01"
              required
            />
          </div>

          {/* Payment Method */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Payment Method</label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPaymentMethod('manual_qr')}
                className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${paymentMethod === 'manual_qr' ? 'bg-indigo-500 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
              >
                QR Code
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('manual_crypto')}
                className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${paymentMethod === 'manual_crypto' ? 'bg-indigo-500 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
              >
                Crypto Address
              </button>
            </div>
          </div>

          {paymentMethod === 'manual_qr' && (
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">QR Image URL</label>
              <input
                type="url"
                placeholder="https://example.com/qr.png"
                value={qrImageUrl}
                onChange={(e) => setQrImageUrl(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
              />
            </div>
          )}

          {paymentMethod === 'manual_crypto' && (
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Crypto Address</label>
              <input
                type="text"
                placeholder="0x..."
                value={cryptoAddress}
                onChange={(e) => setCryptoAddress(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
              />
            </div>
          )}

          {/* Notes */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Notes (optional)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any special instructions..."
              rows={3}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900"
            />
          </div>

          {/* Actions */}
          <div className="flex gap-2 justify-end pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createOrderMutation.isPending || items.every(i => !i.name)}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-indigo-500 text-white hover:bg-indigo-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
            >
              {createOrderMutation.isPending && <Loader2 size={14} className="animate-spin" />}
              Create Order
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
