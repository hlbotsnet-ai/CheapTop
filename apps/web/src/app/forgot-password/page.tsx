'use client';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Link from 'next/link';
import { Zap, Mail, CheckCircle } from 'lucide-react';
import { api } from '@/lib/api';

const schema = z.object({
  email: z.string().email('Email không hợp lệ'),
});
type FormData = z.infer<typeof schema>;

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    setError('');
    try {
      await api.post('/api/v1/auth/forgot-password', { email: data.email });
      setSent(true);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Có lỗi xảy ra');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-16">
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute top-0 left-1/4 w-[500px] h-[400px] rounded-full opacity-20"
          style={{ background: 'radial-gradient(ellipse, rgba(99,102,241,0.5) 0%, transparent 70%)' }} />
      </div>

      <div className="w-full max-w-sm animate-fade-in-up">
        <div className="mb-8 text-center">
          <Link href="/" className="inline-flex flex-col items-center gap-2">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-linear-to-br from-brand-600 to-accent-600 shadow-xl shadow-brand-600/40 animate-glow-pulse">
              <Zap size={28} className="text-white" strokeWidth={2.5} />
            </div>
            <span className="text-2xl font-extrabold text-gradient">CheapTop</span>
          </Link>
          <h1 className="mt-4 text-xl font-bold text-white">Quên mật khẩu</h1>
          <p className="mt-1 text-sm text-slate-400">Nhập email để nhận link đặt lại mật khẩu</p>
        </div>

        <div className="glass-strong rounded-3xl p-8">
          {sent ? (
            <div className="text-center space-y-4">
              <CheckCircle size={48} className="mx-auto text-emerald-400" />
              <h2 className="text-lg font-bold text-white">Kiểm tra email của bạn</h2>
              <p className="text-sm text-slate-400">
                Nếu email tồn tại trong hệ thống, bạn sẽ nhận được link đặt lại mật khẩu trong vài phút.
              </p>
              <Link href="/login" className="block text-sm text-brand-400 hover:text-brand-300 transition-colors">
                Quay lại đăng nhập
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Email</label>
                <div className="relative">
                  <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    {...register('email')}
                    type="email"
                    placeholder="you@example.com"
                    autoComplete="email"
                    autoFocus
                    className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500/60 transition-all"
                  />
                </div>
                {errors.email && <p className="text-xs text-red-400 mt-1">{errors.email.message}</p>}
              </div>

              {error && (
                <div className="rounded-xl bg-red-500/10 border border-red-500/20 px-4 py-3 text-sm text-red-400">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="shimmer-surface w-full bg-linear-to-r from-brand-600 to-accent-600 hover:opacity-90 text-white py-3.5 rounded-xl font-bold text-sm transition-all hover:scale-[1.02] disabled:opacity-60 disabled:cursor-not-allowed shadow-lg shadow-brand-600/30"
              >
                {isSubmitting ? (
                  <span className="inline-flex items-center justify-center gap-2">
                    <span className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                    Đang gửi...
                  </span>
                ) : 'Gửi link đặt lại mật khẩu'}
              </button>

              <div className="text-center text-sm text-slate-400">
                <Link href="/login" className="text-brand-400 hover:text-brand-300 transition-colors">
                  Quay lại đăng nhập
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
