'use client';
import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Navbar } from '@/components/public/Navbar';
import { Footer } from '@/components/public/Footer';
import { useAuth } from '@/hooks/useAuth';
import { useRouter } from 'next/navigation';
import { User, LogOut, Shield, Eye, EyeOff, Lock } from 'lucide-react';

interface Profile {
  id: string;
  full_name: string;
  email: string;
  roles?: { role: { name: string } }[];
  created_at: string;
}

export default function AccountPage() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const [showPwForm, setShowPwForm] = useState(false);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');
  const [pwLoading, setPwLoading] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [loading, user, router]);

  const { data: profile } = useQuery<Profile>({
    queryKey: ['profile'],
    queryFn: () => api.get('/api/v1/auth/me'),
    enabled: !!user,
  });

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  const isAdmin = profile?.roles?.some((r) =>
    ['admin', 'super_admin'].includes(r.role?.name ?? '')
  );

  const roleName = profile?.roles?.[0]?.role?.name ?? 'user';

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError('');
    setPwSuccess('');
    if (newPw !== confirmPw) { setPwError('Mật khẩu mới không khớp'); return; }
    if (newPw.length < 8) { setPwError('Mật khẩu mới phải có ít nhất 8 ký tự'); return; }
    setPwLoading(true);
    try {
      await api.post('/api/v1/auth/change-password', {
        current_password: currentPw,
        new_password: newPw,
      });
      setPwSuccess('Đổi mật khẩu thành công');
      setCurrentPw(''); setNewPw(''); setConfirmPw('');
      setShowPwForm(false);
    } catch (e: unknown) {
      setPwError(e instanceof Error ? e.message : 'Đổi mật khẩu thất bại');
    } finally {
      setPwLoading(false);
    }
  };

  if (loading || !user) return null;

  return (
    <div className="min-h-screen">
      <Navbar />

      <div className="pt-24 pb-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="glass-strong rounded-3xl p-8 mb-6 flex flex-col sm:flex-row items-center sm:items-start gap-6 animate-fade-in-up">
            <div className="relative">
              <div className="h-20 w-20 rounded-2xl bg-linear-to-br from-brand-600 to-accent-600 flex items-center justify-center shadow-xl shadow-brand-600/30 animate-glow-pulse flex-shrink-0">
                <span className="text-2xl font-black text-white">
                  {(profile?.full_name ?? user?.email ?? 'U')[0].toUpperCase()}
                </span>
              </div>
              {isAdmin && (
                <div className="absolute -bottom-1 -right-1 h-6 w-6 flex items-center justify-center rounded-lg bg-yellow-500 shadow-lg">
                  <Shield size={12} className="text-yellow-900" />
                </div>
              )}
            </div>

            <div className="flex-1 text-center sm:text-left">
              <h1 className="text-2xl font-extrabold text-white">{profile?.full_name ?? '—'}</h1>
              <p className="text-slate-400 text-sm mt-1">{profile?.email}</p>
              <div className="flex flex-wrap gap-2 mt-3 justify-center sm:justify-start">
                <span className="text-xs px-3 py-1 rounded-full bg-brand-600/20 text-brand-300 border border-brand-500/20 capitalize font-medium">
                  {roleName}
                </span>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="flex items-center gap-2 text-sm text-slate-400 hover:text-red-400 transition-colors glass rounded-xl px-4 py-2.5 hover:border-red-500/20 hover:bg-red-500/5"
            >
              <LogOut size={15} />
              Sign Out
            </button>
          </div>

          {/* Profile */}
          <div className="glass-strong rounded-2xl p-7 space-y-6">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <User size={18} /> Account Info
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {[
                { label: 'Full Name', value: profile?.full_name },
                { label: 'Email', value: profile?.email },
                { label: 'Account Type', value: roleName },
                {
                  label: 'Member Since',
                  value: profile?.created_at
                    ? new Date(profile.created_at).toLocaleDateString('vi-VN', {
                        year: 'numeric', month: 'long', day: 'numeric',
                      })
                    : '—',
                },
              ].map(({ label, value }) => (
                <div key={label} className="glass rounded-xl p-4">
                  <p className="text-xs text-slate-500 uppercase tracking-widest font-medium mb-1">{label}</p>
                  <p className="text-white font-semibold capitalize">{value ?? '—'}</p>
                </div>
              ))}
            </div>

            {/* Change password section */}
            <div className="pt-4 border-t border-white/8">
              {pwSuccess && (
                <div className="mb-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 px-4 py-3 text-sm text-emerald-400">
                  {pwSuccess}
                </div>
              )}
              {!showPwForm ? (
                <button
                  onClick={() => { setShowPwForm(true); setPwSuccess(''); setPwError(''); }}
                  className="flex items-center gap-2 text-sm text-slate-400 hover:text-white glass rounded-xl px-4 py-2.5 transition-all hover:bg-white/10"
                >
                  <Lock size={14} />
                  Đổi mật khẩu
                </button>
              ) : (
                <form onSubmit={handleChangePassword} className="space-y-4 max-w-sm">
                  <p className="text-sm font-semibold text-white flex items-center gap-2">
                    <Lock size={14} /> Đổi mật khẩu
                  </p>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">Mật khẩu hiện tại</label>
                    <div className="relative">
                      <input
                        type={showCurrent ? 'text' : 'password'}
                        value={currentPw}
                        onChange={(e) => setCurrentPw(e.target.value)}
                        required
                        placeholder="••••••••"
                        className="w-full px-4 py-2.5 pr-10 bg-white/5 border border-white/10 rounded-xl text-white text-sm placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500/60 transition-all"
                      />
                      <button type="button" onClick={() => setShowCurrent(!showCurrent)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors">
                        {showCurrent ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">Mật khẩu mới</label>
                    <div className="relative">
                      <input
                        type={showNew ? 'text' : 'password'}
                        value={newPw}
                        onChange={(e) => setNewPw(e.target.value)}
                        required
                        minLength={8}
                        placeholder="Tối thiểu 8 ký tự"
                        className="w-full px-4 py-2.5 pr-10 bg-white/5 border border-white/10 rounded-xl text-white text-sm placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500/60 transition-all"
                      />
                      <button type="button" onClick={() => setShowNew(!showNew)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors">
                        {showNew ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">Xác nhận mật khẩu mới</label>
                    <input
                      type="password"
                      value={confirmPw}
                      onChange={(e) => setConfirmPw(e.target.value)}
                      required
                      placeholder="Nhập lại mật khẩu mới"
                      className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white text-sm placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500/60 transition-all"
                    />
                  </div>

                  {pwError && (
                    <div className="rounded-xl bg-red-500/10 border border-red-500/20 px-4 py-2.5 text-sm text-red-400">
                      {pwError}
                    </div>
                  )}

                  <div className="flex gap-3">
                    <button
                      type="submit"
                      disabled={pwLoading}
                      className="shimmer-surface bg-linear-to-r from-brand-600 to-accent-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-60 disabled:cursor-not-allowed transition-all hover:opacity-90"
                    >
                      {pwLoading ? 'Đang lưu...' : 'Lưu thay đổi'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowPwForm(false);
                        setPwError('');
                        setCurrentPw(''); setNewPw(''); setConfirmPw('');
                      }}
                      className="glass text-slate-400 hover:text-white px-5 py-2.5 rounded-xl text-sm transition-all hover:bg-white/10"
                    >
                      Hủy
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
