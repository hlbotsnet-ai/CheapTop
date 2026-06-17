'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { MessageCircle, X, Send, ChevronDown, Bot, LogIn, Loader2, Image as ImageIcon, Camera, XCircle } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { api } from '@/lib/api';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Message {
  id: string;
  sender_role: 'user' | 'agent' | 'system' | 'ai';
  content: string;
  attachments?: Attachment[];
  created_at: string;
}

interface Attachment {
  url?: string;
  name?: string;
  size?: number;
  type?: string;
  order_id?: string;
  payment_method?: string;
  qr_image_url?: string;
  crypto_address?: string;
}

interface ConvInfo {
  id: string;
  status: string;
}

const STORAGE_KEY = 'cheaptop_support_conv';
const BASE = () => process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

function formatTime(d: string) {
  return new Date(d).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false });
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

// ─── Image compression (canvas, max 1200px, quality 0.75) ────────────────────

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

// ─── User-facing order card ───────────────────────────────────────────────────

function UserOrderCard({ att, content }: { att: Attachment; content: string }) {
  const [copied, setCopied] = useState(false);
  const [proofPreview, setProofPreview] = useState<{ file: File; dataUrl: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const proofInputRef = useRef<HTMLInputElement>(null);

  const copyAddress = () => {
    if (!att.crypto_address) return;
    navigator.clipboard.writeText(att.crypto_address).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleProofSelect = async (file: File | null | undefined) => {
    if (!file) return;
    const compressed = await compressImage(file);
    const reader = new FileReader();
    reader.onload = (e) => setProofPreview({ file: compressed, dataUrl: e.target?.result as string });
    reader.readAsDataURL(compressed);
  };

  const handleSubmitProof = async () => {
    if (!proofPreview || !att.order_id) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', proofPreview.file);
      await api.post(`/api/v1/support/orders/${att.order_id}/user-proof`, fd);
      setSubmitted(true);
      setProofPreview(null);
    } catch { /* ignore */ } finally {
      setUploading(false);
    }
  };

  // QR url may be absolute or relative
  const qrSrc = att.qr_image_url
    ? att.qr_image_url.startsWith('http') ? att.qr_image_url : `${BASE()}${att.qr_image_url}`
    : null;

  return (
    <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/10 overflow-hidden w-full">
      {/* Header */}
      <div className="px-3 py-2.5 bg-indigo-600/20 border-b border-indigo-500/20 flex items-center gap-2">
        <span className="text-indigo-300 text-xs">🛒</span>
        <span className="text-xs font-semibold text-indigo-200">Payment Request</span>
      </div>
      {/* Content */}
      <div className="p-3 space-y-3">
        <p className="text-[11px] text-slate-300 leading-relaxed">{content}</p>

        {att.payment_method === 'manual_qr' && qrSrc && (
          <div className="space-y-1.5">
            <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wide">Scan QR to pay</p>
            <div className="rounded-xl overflow-hidden bg-white p-2 w-fit mx-auto">
              <img src={qrSrc} alt="QR Code" className="w-40 h-40 object-contain" />
            </div>
          </div>
        )}

        {att.payment_method === 'manual_crypto' && att.crypto_address && (
          <div className="space-y-1.5">
            <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wide">Crypto address</p>
            <div className="flex items-center gap-2 bg-white/5 rounded-xl px-3 py-2 border border-white/10">
              <span className="text-[11px] text-slate-300 font-mono break-all flex-1">{att.crypto_address}</span>
              <button
                onClick={copyAddress}
                className="shrink-0 text-[10px] text-indigo-400 hover:text-indigo-300 font-medium transition-colors"
              >
                {copied ? '✓ Copied' : 'Copy'}
              </button>
            </div>
          </div>
        )}

        {/* Upload proof section */}
        {submitted ? (
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-3 py-2 text-center">
            <p className="text-[11px] text-emerald-400 font-medium">✓ Payment proof submitted!</p>
            <p className="text-[10px] text-slate-500 mt-0.5">Waiting for admin confirmation</p>
          </div>
        ) : (
          <div className="space-y-2">
            {proofPreview ? (
              <div className="space-y-2">
                <div className="relative w-fit mx-auto">
                  <img src={proofPreview.dataUrl} alt="proof" className="h-28 rounded-xl object-cover border border-white/10" />
                  <button
                    onClick={() => setProofPreview(null)}
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-slate-700 text-white text-[10px] flex items-center justify-center"
                  >✕</button>
                </div>
                <button
                  onClick={handleSubmitProof}
                  disabled={uploading}
                  className="w-full py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs font-semibold hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  {uploading
                    ? <><span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />Uploading...</>
                    : '📤 Submit Payment Proof'}
                </button>
              </div>
            ) : (
              <button
                onClick={() => proofInputRef.current?.click()}
                className="w-full py-2 rounded-xl border border-indigo-500/40 text-indigo-300 text-xs font-medium hover:bg-indigo-500/10 transition-colors"
              >
                📎 Upload Payment Proof
              </button>
            )}
            <input
              ref={proofInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleProofSelect(e.target.files?.[0])}
            />
          </div>
        )}

        <p className="text-[10px] text-slate-500 text-center">After payment, upload proof above</p>
      </div>
    </div>
  );
}

// ─── Inner widget (all hooks always run) ──────────────────────────────────────

function ChatWidgetInner() {
  const { user, loading: authLoading } = useAuth();

  const [open, setOpen] = useState(false);
  const [stage, setStage] = useState<'form' | 'chat'>('form');
  const [conv, setConv] = useState<ConvInfo | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [agentOnline, setAgentOnline] = useState(false);
  const [agentTyping, setAgentTyping] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [subject, setSubject] = useState('');
  const [formError, setFormError] = useState('');
  const [imagePreview, setImagePreview] = useState<{ file: File; dataUrl: string } | null>(null);
  const [uploading, setUploading] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  // Pending game context from card click — stored until user opens chat
  const pendingGame = useRef<{ gameName: string; gameSlug?: string } | null>(null);
  // Track if we already auto-created a conv for the pending game
  const autoCreating = useRef(false);

  const socketRef = useRef<Socket | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const typingTimer = useRef<NodeJS.Timeout | null>(null);

  // ── Restore session from localStorage ──────────────────────────────────────
  useEffect(() => {
    if (!user) return; // only restore sessions for logged-in users
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        setConv(JSON.parse(saved) as ConvInfo);
        setStage('chat');
      } catch { /* ignore */ }
    }
  }, [user?.id]);

  // ── Create conversation helper ─────────────────────────────────────────────
  const createConversation = useCallback(async (opts: {
    subject?: string;
    game_name?: string;
    game_slug?: string;
  }) => {
    const token = localStorage.getItem('access_token');
    const res = await fetch(`${BASE()}/api/v1/support/conversations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(opts),
    });
    if (!res.ok) throw new Error('Failed to create conversation');
    return res.json() as Promise<ConvInfo & { messages: Message[] }>;
  }, []);

  // ── Listen for open-chat event dispatched by game cards ───────────────────
  useEffect(() => {
    const handler = async (e: Event) => {
      const detail = (e as CustomEvent<{ gameName?: string; gameSlug?: string }>).detail;

      // Store game context for when the chat opens
      if (detail?.gameName) {
        pendingGame.current = { gameName: detail.gameName, gameSlug: detail.gameSlug };
      }

      setOpen(true);
      setUnreadCount(0);

      // If user is logged in AND we have game context AND no existing conv → auto-create
      if (user && detail?.gameName && !localStorage.getItem(STORAGE_KEY) && !autoCreating.current) {
        autoCreating.current = true;
        setSending(true);
        try {
          const data = await createConversation({
            game_name: detail.gameName,
            game_slug: detail.gameSlug,
          });
          const convInfo: ConvInfo = { id: data.id, status: data.status };
          setConv(convInfo);
          setMessages(data.messages ?? []);
          setStage('chat');
          localStorage.setItem(STORAGE_KEY, JSON.stringify(convInfo));
          pendingGame.current = null;
        } catch {
          // Will fall back to form
        } finally {
          setSending(false);
          autoCreating.current = false;
        }
      }
    };
    window.addEventListener('cheaptop:open-chat', handler);
    return () => window.removeEventListener('cheaptop:open-chat', handler);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, createConversation]);

  // ── Socket.io connection ───────────────────────────────────────────────────
  useEffect(() => {
    if (!conv || !user) return;

    const token = localStorage.getItem('access_token');
    const socket = io(`${BASE()}/chat`, {
      auth: token ? { token } : {},
      transports: ['websocket'],
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('join', { conversation_id: conv.id });
    });

    socket.on('message:new', (msg: Message) => {
      setMessages((prev) => (prev.find((m) => m.id === msg.id) ? prev : [...prev, msg]));
      if (!open && msg.sender_role !== 'user') {
        setUnreadCount((n) => n + 1);
      }
    });

    socket.on('agent:online', () => setAgentOnline(true));

    socket.on('typing:start', (data: { sender_role: string }) => {
      if (data.sender_role === 'agent') setAgentTyping(true);
    });

    socket.on('typing:stop', () => setAgentTyping(false));

    socket.on('conversation:updated', (data: Partial<ConvInfo>) => {
      setConv((c) => (c ? { ...c, ...data } : c));
    });

    // Fetch initial messages
    fetch(`${BASE()}/api/v1/support/conversations/${conv.id}/messages`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d?.data) setMessages(d.data); })
      .catch(() => {/* ignore */});

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conv?.id, user?.id]);

  // ── Scroll to bottom ───────────────────────────────────────────────────────
  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, open]);

  // ── Clear unread on open ───────────────────────────────────────────────────
  useEffect(() => {
    if (open) setUnreadCount(0);
  }, [open]);

  // ── Start conversation from manual form ───────────────────────────────────
  const handleStart = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSending(true);
    try {
      const pending = pendingGame.current;
      const data = await createConversation({
        subject: subject || (pending?.gameName ? `Top Up — ${pending.gameName}` : undefined),
        game_name: pending?.gameName,
        game_slug: pending?.gameSlug,
      });
      const convInfo: ConvInfo = { id: data.id, status: data.status };
      setConv(convInfo);
      setMessages(data.messages ?? []);
      setStage('chat');
      localStorage.setItem(STORAGE_KEY, JSON.stringify(convInfo));
      pendingGame.current = null;
    } catch {
      setFormError('Could not start chat. Please try again.');
    } finally {
      setSending(false);
    }
  }, [subject, createConversation]);

  // ── Send message ───────────────────────────────────────────────────────────
  const handleSend = useCallback(async () => {
    if ((!input.trim() && !imagePreview) || !socketRef.current || !conv) return;
    const content = input.trim();

    let attachment: Attachment | undefined;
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
      }
      setImagePreview(null);
    }

    setInput('');
    const tempId = `temp-${Date.now()}`;
    const tempMsg: Message = {
      id: tempId,
      sender_role: 'user',
      content,
      attachments: attachment ? [attachment] : undefined,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempMsg]);
    socketRef.current.emit(
      'message:send',
      { conversation_id: conv.id, content, attachments: attachment ? [attachment] : undefined },
      (realMsg: Message) => {
        if (realMsg?.id) {
          setMessages((prev) => prev.map((m) => (m.id === tempId ? realMsg : m)));
        }
      },
    );
  }, [input, imagePreview, conv]);

  const handleImageSelect = useCallback(async (file: File | null | undefined) => {
    if (!file) return;
    const compressed = await compressImage(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      setImagePreview({ file: compressed, dataUrl: e.target?.result as string });
    };
    reader.readAsDataURL(compressed);
  }, []);

  const handleTyping = (val: string) => {
    setInput(val);
    if (!conv || !socketRef.current) return;
    socketRef.current.emit('typing:start', { conversation_id: conv.id });
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => {
      socketRef.current?.emit('typing:stop', { conversation_id: conv.id });
    }, 2000);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const handleReset = () => {
    localStorage.removeItem(STORAGE_KEY);
    setConv(null); setMessages([]); setStage('form');
    setSubject(''); setAgentOnline(false); setAgentTyping(false);
    pendingGame.current = null;
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
      {open && (
        <div
          className="w-80 sm:w-96 rounded-2xl shadow-2xl border border-white/10 overflow-hidden flex flex-col"
          style={{ height: '520px', background: 'linear-gradient(145deg, #0f172a, #1e1b4b)', backdropFilter: 'blur(20px)' }}
        >
          {/* Header */}
          <div className="flex-shrink-0 flex items-center justify-between px-4 py-3.5 bg-gradient-to-r from-indigo-600 to-purple-600">
            <div className="flex items-center gap-2.5">
              <div className="relative">
                <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                  <Bot size={16} className="text-white" />
                </div>
                {agentOnline && <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 border-2 border-white" />}
              </div>
              <div>
                <p className="text-sm font-semibold text-white">CheapTop Support</p>
                <p className="text-[11px] text-indigo-200">
                  {agentTyping ? 'Typing...' : agentOnline ? 'Agent online' : 'Usually responds in minutes'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {stage === 'chat' && (
                <button onClick={handleReset} title="New chat" className="w-7 h-7 rounded-lg flex items-center justify-center text-indigo-200 hover:bg-white/10 hover:text-white transition-colors text-xs font-bold">
                  +
                </button>
              )}
              <button onClick={() => setOpen(false)} className="w-7 h-7 rounded-lg flex items-center justify-center text-indigo-200 hover:bg-white/10 hover:text-white transition-colors">
                <ChevronDown size={16} />
              </button>
            </div>
          </div>

          {/* Not logged in */}
          {!authLoading && !user ? (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center">
                <LogIn size={24} className="text-indigo-400" />
              </div>
              <div>
                <p className="text-white font-semibold">Login to chat</p>
                <p className="text-slate-400 text-sm mt-1">You need an account to talk to our support team.</p>
              </div>
              <a
                href="/auth/login"
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-semibold hover:opacity-90 transition-opacity"
              >
                Sign In
              </a>
              <a href="/auth/register" className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors">
                Don't have an account? Register
              </a>
            </div>
          ) : authLoading ? (
            <div className="flex-1 flex items-center justify-center">
              <Loader2 size={24} className="text-indigo-400 animate-spin" />
            </div>
          ) : sending && stage === 'form' ? (
            /* Auto-creating conv for game card click */
            <div className="flex-1 flex flex-col items-center justify-center gap-3">
              <Loader2 size={28} className="text-indigo-400 animate-spin" />
              <p className="text-slate-400 text-sm">Opening chat...</p>
            </div>
          ) : stage === 'form' ? (
            /* Manual form — only subject field needed (user is identified) */
            <form onSubmit={handleStart} className="flex-1 flex flex-col justify-between p-4">
              <div className="space-y-3">
                <div className="text-center py-4">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 flex items-center justify-center mx-auto mb-3">
                    <MessageCircle size={22} className="text-indigo-400" />
                  </div>
                  <h3 className="text-white font-semibold text-base">Hi, {user?.full_name?.split(' ').pop() ?? 'there'}! 👋</h3>
                  <p className="text-slate-400 text-sm mt-1">What can we help you with?</p>
                </div>
                {pendingGame.current?.gameName && (
                  <div className="flex items-center gap-2 bg-indigo-500/10 border border-indigo-500/20 rounded-xl px-3 py-2">
                    <span className="text-sm text-indigo-300">🎮</span>
                    <span className="text-sm text-indigo-200 font-medium">{pendingGame.current.gameName}</span>
                  </div>
                )}
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Subject (optional)</label>
                  <input
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g. Haven't received top-up..."
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-500/60 transition-colors"
                  />
                </div>
                {formError && <p className="text-xs text-red-400">{formError}</p>}
              </div>
              <button
                type="submit"
                disabled={sending}
                className="w-full mt-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-semibold hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {sending
                  ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  : <><span>Start Chat</span><MessageCircle size={15} /></>}
              </button>
            </form>
          ) : (
            <>
              {/* Messages */}
              <div className="flex-1 overflow-y-auto px-4 py-3" style={{ scrollbarWidth: 'thin', scrollbarColor: '#4338ca transparent' }}>
                {messages.map((msg, i, arr) => {
                  const prevMsg = arr[i - 1];
                  const showDate = !prevMsg || new Date(msg.created_at).toDateString() !== new Date(prevMsg.created_at).toDateString();
                  const attachments: Attachment[] = Array.isArray(msg.attachments) ? msg.attachments : [];
                  if (msg.sender_role === 'system') {
                    const orderAtt = attachments.find(a => a.type === 'order');
                    return (
                      <div key={msg.id}>
                        {showDate && (
                          <div className="flex items-center gap-2 my-3">
                            <div className="flex-1 h-px bg-white/10" />
                            <span className="text-[10px] text-slate-500 px-2">{formatDateSep(msg.created_at)}</span>
                            <div className="flex-1 h-px bg-white/10" />
                          </div>
                        )}
                        {orderAtt ? (
                          <div className="my-3">
                            <UserOrderCard att={orderAtt} content={msg.content} />
                          </div>
                        ) : (
                          <div className="flex justify-center my-3">
                            <span className="text-[11px] text-slate-500 bg-white/5 rounded-full px-3 py-1 whitespace-pre-wrap text-center">{msg.content}</span>
                          </div>
                        )}
                      </div>
                    );
                  }
                  const isUser = msg.sender_role === 'user';
                  return (
                    <div key={msg.id} className="mb-1">
                      {showDate && (
                        <div className="flex items-center gap-2 my-3">
                          <div className="flex-1 h-px bg-white/10" />
                          <span className="text-[10px] text-slate-500 px-2">{formatDateSep(msg.created_at)}</span>
                          <div className="flex-1 h-px bg-white/10" />
                        </div>
                      )}
                      <div className={`flex items-end gap-2 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
                        {!isUser && (
                          <div className="w-6 h-6 rounded-full flex-shrink-0 bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
                            <Bot size={11} className="text-white" />
                          </div>
                        )}
                        <div className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${isUser ? 'bg-indigo-600 text-white rounded-br-sm' : 'bg-white/8 text-slate-200 rounded-bl-sm border border-white/8'}`}>
                          {msg.content && <p className="whitespace-pre-wrap">{msg.content}</p>}
                          {attachments.filter(att => att.url && att.type !== 'order').map((att, ai) => (
                            <a key={ai} href={`${BASE()}${att.url}`} target="_blank" rel="noreferrer" className="block mt-1.5">
                              <img src={`${BASE()}${att.url}`} alt={att.name} className="max-w-full rounded-xl max-h-48 object-cover" />
                            </a>
                          ))}
                          <div className={`mt-1 text-[10px] ${isUser ? 'text-indigo-300 text-right' : 'text-slate-500'}`}>
                            {formatTime(msg.created_at)}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {agentTyping && (
                  <div className="flex items-end gap-2">
                    <div className="w-6 h-6 rounded-full flex-shrink-0 bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
                      <Bot size={11} className="text-white" />
                    </div>
                    <div className="bg-white/8 border border-white/8 rounded-2xl rounded-bl-sm px-3.5 py-2.5">
                      <div className="flex gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                    </div>
                  </div>
                )}
                <div ref={endRef} />
              </div>

              {conv?.status === 'closed' ? (
                <div className="flex-shrink-0 px-4 pb-4">
                  <div className="text-center text-xs text-slate-500 bg-white/5 rounded-xl py-3">
                    This conversation is closed.
                    <button onClick={handleReset} className="block mx-auto mt-1 text-indigo-400 hover:text-indigo-300 font-medium">Start a new chat</button>
                  </div>
                </div>
              ) : (
                <div className="flex-shrink-0 px-3 pb-3">
                  {/* Image preview */}
                  {imagePreview && (
                    <div className="relative mb-2 inline-block">
                      <img src={imagePreview.dataUrl} alt="preview" className="h-24 rounded-xl object-cover border border-white/10" />
                      <button
                        onClick={() => setImagePreview(null)}
                        className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-slate-700 flex items-center justify-center text-white"
                      >
                        <XCircle size={14} />
                      </button>
                    </div>
                  )}
                  <div className="flex items-end gap-1.5 bg-white/5 border border-white/8 rounded-2xl p-2">
                    {/* Gallery */}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex-shrink-0 w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-indigo-400 hover:bg-white/5 transition-colors"
                      title="Attach image"
                    >
                      <ImageIcon size={16} />
                    </button>
                    {/* Camera */}
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="flex-shrink-0 w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-indigo-400 hover:bg-white/5 transition-colors"
                      title="Take photo"
                    >
                      <Camera size={16} />
                    </button>
                    <textarea
                      rows={1}
                      value={input}
                      onChange={(e) => handleTyping(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="Type a message..."
                      className="flex-1 resize-none bg-transparent text-sm text-white placeholder-slate-500 outline-none px-2 py-1 max-h-24"
                    />
                    <button
                      onClick={handleSend}
                      disabled={(!input.trim() && !imagePreview) || uploading}
                      className="flex-shrink-0 w-8 h-8 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 flex items-center justify-center text-white hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-all active:scale-95"
                    >
                      {uploading ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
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
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Bubble button */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative w-14 h-14 rounded-2xl shadow-2xl flex items-center justify-center text-white transition-all duration-300 active:scale-95"
        style={{
          background: open ? 'linear-gradient(135deg, #4338ca, #7c3aed)' : 'linear-gradient(135deg, #6366f1, #8b5cf6)',
          boxShadow: open ? 'none' : '0 8px 32px rgba(99,102,241,0.5)',
        }}
        aria-label="Open support chat"
      >
        {open ? <X size={22} /> : <MessageCircle size={22} />}
        {!open && unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-5 h-5 rounded-full bg-red-500 text-white text-[11px] font-bold flex items-center justify-center px-1 border-2 border-slate-900">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>
    </div>
  );
}

// ─── Wrapper: hide on admin pages ─────────────────────────────────────────────

export function ChatWidget() {
  const pathname = usePathname();
  if (pathname.startsWith('/admin')) return null;
  return <ChatWidgetInner />;
}
