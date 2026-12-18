import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { m } from 'framer-motion';
import { ArrowRight, BarChart3, Eye, EyeOff, Lock, Mail, Trophy, User, Zap } from 'lucide-react';
import { toast } from 'react-toastify';
import api, { SESSION_EXPIRED_FLAG } from '../api';
import { Spinner } from '../components/ui';
import type { Role } from '../types/models';

interface LoginProps {
  onLogin: (token: string, role: Role) => void;
}

const REMEMBER_EMAIL_KEY = 'c3_remember_email';

export default function Login({ onLogin }: LoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(REMEMBER_EMAIL_KEY);
    if (saved) setEmail(saved);
    if (sessionStorage.getItem(SESSION_EXPIRED_FLAG)) {
      sessionStorage.removeItem(SESSION_EXPIRED_FLAG);
      toast.info('Your session expired. Please sign in again.');
    }
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email || !/\S+@\S+\.\S+/.test(email)) {
      toast.error('Please enter a valid email address.');
      return;
    }
    if (!password || password.length < 4) {
      toast.error('Password must be at least 4 characters.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/api/auth/login', { email, password });
      toast.success('Login successful! Redirecting...');
      localStorage.setItem(REMEMBER_EMAIL_KEY, email);
      setTimeout(() => onLogin(res.data.token, res.data.role), 900);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Login failed. Please check your credentials.');
      setLoading(false);
    }
  };

  const inputClasses =
    'h-12 w-full rounded-xl border border-[#d6e0f2] bg-white pl-11 text-[15px] text-[#101b35] outline-none transition placeholder:text-slate-400 hover:border-[#b8c8e6] focus:border-[#1045c5] focus:bg-white focus:ring-4 focus:ring-[#1045c5]/15 disabled:cursor-not-allowed disabled:opacity-60';
  const iconClasses = 'pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-slate-400';

  const features = [
    { icon: Zap, title: 'Mock Tests', sub: 'Practice smarter', tone: 'text-[#16b8f4]' },
    { icon: BarChart3, title: 'Track Progress', sub: 'See your improvement', tone: 'text-[#16b8f4]' },
    { icon: Trophy, title: 'Be Exam Ready', sub: 'Achieve more', tone: 'text-amber-300' },
  ];

  return (
    <div className="flex min-h-dvh flex-col bg-[#f5f8ff] text-[#101b35] lg:h-dvh lg:overflow-hidden">
      <div className="grid min-h-0 flex-1 lg:grid-cols-2">
        {/* Brand panel (desktop and large tablets) */}
        <aside className="relative hidden bg-gradient-to-br from-[#0c379c] via-[#1045c5] to-[#1457e0] text-white lg:flex lg:flex-col">
          {/* Curved division into the form panel */}
          <svg
            aria-hidden="true"
            className="absolute inset-y-0 -right-px h-full w-16 text-[#f5f8ff] xl:w-20"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            fill="currentColor"
          >
            <path d="M100 0 H55 C 30 30, 30 70, 55 100 H100 Z" />
          </svg>

          <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_10%,rgba(22,184,244,0.18),transparent_55%),radial-gradient(ellipse_at_10%_100%,rgba(22,184,244,0.12),transparent_50%)]" />
          <div className="relative flex min-h-0 flex-1 flex-col px-10 pb-10 pt-10 xl:px-14 xl:pb-12 xl:pt-12">
            {/* Logo + name */}
            <div className="flex items-center gap-4">
              <img src="/C3AppLogo-128.png" alt="" className="size-16 shrink-0 rounded-2xl bg-white object-contain p-2 shadow-lg shadow-blue-950/25" />
              <div className="leading-tight">
                <p className="text-2xl font-bold tracking-tight">C³ Institute</p>
                <p className="mt-0.5 text-sm text-blue-100">Educational Platform</p>
              </div>
            </div>

            <div className="my-auto py-10">
            {/* Hero */}
            <div className="max-w-[34rem] pr-8">
              <h1 className="text-4xl font-extrabold leading-[1.12] tracking-tight xl:text-[3.4rem] xl:leading-[1.08]">
                <span className="block">Your exam preparation,</span>
                <span className="block text-[#16b8f4]">all in one place.</span>
              </h1>
              <svg aria-hidden="true" className="mt-1 text-[#16b8f4]" width="230" height="10" viewBox="0 0 230 10" fill="none">
                <path d="M3 6 C 60 1, 150 1, 227 6" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              </svg>
              <p className="mt-5 max-w-md text-base leading-7 text-blue-100/90 xl:text-lg xl:leading-8">
                Take mock tests, attempt the daily challenge and review your results after every attempt.
              </p>
            </div>

            {/* Feature highlights: three equal columns, separators sit in the gaps */}
            <div className="@container mt-10 w-full max-w-[40rem] border-t border-white/15 pt-4 xl:mt-12">
              <ul className="grid grid-cols-[repeat(3,minmax(0,1fr))] gap-x-6 py-5">
                {features.map(({ icon: Icon, title, sub, tone }) => (
                  <li
                    key={title}
                    className="relative flex min-w-0 flex-col items-start gap-3 @[38rem]:flex-row @[38rem]:items-center before:absolute before:-left-3 before:inset-y-0 before:w-px before:bg-gradient-to-b before:from-transparent before:via-white/35 before:to-transparent first:before:hidden"
                  >
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-white/20 to-white/5 ring-1 ring-white/20">
                      <Icon className={`size-5 ${tone}`} />
                    </span>
                    <span className="min-w-0 leading-tight">
                      <span className="block whitespace-nowrap text-[15px] font-semibold text-white">{title}</span>
                      <span className="mt-1 block text-xs leading-snug text-blue-100/80">{sub}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            </div>
          </div>
        </aside>

        {/* Sign-in form */}
        <main id="main" className="flex items-center justify-center px-4 py-8 sm:px-8">
          <m.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-[440px] p-2 sm:p-4"
          >
            <div className="mb-6 flex items-center justify-center gap-2.5 lg:hidden">
              <img src="/C3AppLogo-128.png" alt="" className="size-9 object-contain" />
              <span className="text-lg font-bold">C³ Institute</span>
            </div>

            <div className="mb-5 text-center">
              <span className="mx-auto mb-2.5 flex size-12 items-center justify-center rounded-full bg-[#e8f0ff]">
                <User className="size-6 fill-[#1045c5] text-[#1045c5]" />
              </span>
              <h2 className="text-3xl font-bold tracking-tight">Welcome back</h2>
              <p className="mt-1.5 text-sm text-slate-500">Sign in with your registered email to continue.</p>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
              <div>
                <label htmlFor="login-email" className="mb-1.5 block text-sm font-semibold">
                  Email address
                </label>
                <div className="relative">
                  <Mail className={iconClasses} aria-hidden="true" />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    disabled={loading}
                    required
                    className={`${inputClasses} pr-4`}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="mb-1.5 block text-sm font-semibold">
                  Password
                </label>
                <div className="relative">
                  <Lock className={iconClasses} aria-hidden="true" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    disabled={loading}
                    required
                    className={`${inputClasses} pr-12`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-1.5 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition-colors hover:text-[#101b35] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1045c5]"
                  >
                    {showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1045c5] text-base font-semibold text-white shadow-[0_8px_20px_-8px_rgba(16,69,197,0.7)] transition hover:bg-[#0c379c] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16b8f4] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-65"
              >
                {loading ? (
                  <>
                    <Spinner className="size-5 text-white" /> Signing in...
                  </>
                ) : (
                  <>
                    Sign in <ArrowRight className="size-5" />
                  </>
                )}
              </button>
              <p className="text-center text-xs text-slate-500 sm:whitespace-nowrap">
                <span className="font-semibold text-[#1045c5]">Forgot your password?</span> Contact C³ Institute to reset it.
              </p>
            </form>
          </m.div>
        </main>
      </div>

    </div>
  );
}
