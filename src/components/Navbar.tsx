'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { checkIsAdmin } from '@/lib/admin';
import { Moon, PenTool, LogOut, User, X } from 'lucide-react';

export default function Navbar() {
  const [user, setUser] = useState<any>(null);
  const [nickname, setNickname] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [inputNick, setInputNick] = useState('');
  const [inputBirthYear, setInputBirthYear] = useState('');
  const [authMsg, setAuthMsg] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
      if (data.user) {
        supabase.from('profiles').select('nickname').eq('id', data.user.id).single().then(({ data: p }) => {
          if (p?.nickname) setNickname(p.nickname);
        });
        checkIsAdmin(data.user.email).then(setIsAdmin);
      }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        supabase.from('profiles').select('nickname').eq('id', session.user.id).single().then(({ data: p }) => {
          if (p?.nickname) setNickname(p.nickname);
        });
        checkIsAdmin(session.user.email).then(setIsAdmin);
      } else {
        setNickname('');
        setIsAdmin(false);
      }
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setAuthMsg('');
    if (isSignUp) {
      if (!inputNick.trim()) {
        setAuthMsg('필명을 입력해 주세요.');
        setLoading(false);
        return;
      }
      const parsedYear = Number(inputBirthYear.trim());
      const currentYear = new Date().getFullYear();
      if (!parsedYear || parsedYear < 1920 || parsedYear > currentYear) {
        setAuthMsg('올바른 출생연도 4자리(예: 1998)를 입력해 주세요.');
        setLoading(false);
        return;
      }
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            nickname: inputNick.trim(),
            birth_year: parsedYear,
          },
        },
      });
      if (error) {
        setAuthMsg(error.message);
      } else if (data.user) {
        await supabase.from('profiles').upsert({
          id: data.user.id,
          email: data.user.email,
          nickname: inputNick.trim(),
          birth_year: parsedYear,
        });
        setNickname(inputNick.trim());
        setShowAuth(false);
        setEmail('');
        setPassword('');
        setInputNick('');
        setInputBirthYear('');
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setAuthMsg('이메일 또는 비밀번호를 확인해 주세요.');
      else {
        setShowAuth(false);
        setEmail('');
        setPassword('');
      }
    }
    setLoading(false);
  }

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-[#090a0f]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600/20 border border-violet-500/30 text-violet-300">
                <Moon className="h-4 w-4" />
              </div>
              <span className="text-lg font-bold tracking-wider text-zinc-100">MIDNIGHT VOID</span>
            </Link>
            <nav className="flex items-center gap-5 text-sm font-medium">
              <Link href="/" className="text-zinc-300 hover:text-white transition">홈</Link>
              <Link href="/?genre=BL" className="text-zinc-300 hover:text-indigo-300 transition">BL</Link>
              <Link href="/?genre=GL" className="text-zinc-300 hover:text-emerald-300 transition">GL</Link>
              <Link href="/?genre=로맨스" className="text-zinc-300 hover:text-rose-300 transition">로맨스</Link>
              <Link href="/notices" className="text-zinc-300 hover:text-violet-300 transition">공지</Link>
            </nav>
          </div>
          <div className="flex items-center gap-3">
            {user ? (
              <>
                <Link href="/novels/new" className="flex items-center gap-1.5 rounded-full bg-violet-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-violet-500">
                  <PenTool className="h-3.5 w-3.5" />
                  <span>새 작품 등록</span>
                </Link>
                <span className="hidden items-center gap-1.5 text-sm text-zinc-400 sm:flex">
                  <User className="h-3.5 w-3.5 text-violet-400" />
                  <span>{nickname || (isAdmin ? '관리자' : '작가님')}</span>
                  {isAdmin && (
                    <Link href="/admin" className="ml-1 rounded-md border border-violet-500/40 bg-violet-600/20 px-2 py-0.5 text-xs font-medium text-violet-300 hover:bg-violet-600/35">
                      회원관리
                    </Link>
                  )}
                </span>
                <button onClick={() => supabase.auth.signOut()} title="로그아웃" className="rounded-full p-2 text-zinc-400 hover:bg-zinc-800">
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <button onClick={() => { setIsSignUp(false); setShowAuth(true); setAuthMsg(''); }} className="rounded-full border border-zinc-700 bg-zinc-900 px-4 py-1.5 text-sm font-medium text-zinc-200 hover:border-violet-500/50">
                로그인 / 회원가입
              </button>
            )}
          </div>
        </div>
      </header>
      {showAuth && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-sm rounded-2xl border border-zinc-800 bg-[#11131c] p-6 shadow-2xl">
            <button onClick={() => setShowAuth(false)} className="absolute right-4 top-4 text-zinc-500 hover:text-zinc-300"><X className="h-5 w-5" /></button>
            <h2 className="text-xl font-bold text-zinc-100">{isSignUp ? 'Midnight Void 합류하기' : '다시 오신 걸 환영합니다'}</h2>
            <form onSubmit={handleAuth} className="mt-5 space-y-3.5">
              {isSignUp && (
                <>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">필명 (닉네임)</label>
                    <input type="text" required value={inputNick} onChange={(e) => setInputNick(e.target.value)} placeholder="예: 밤의기록자" className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-zinc-100" />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">출생연도 (4자리)</label>
                    <input type="number" required min={1920} max={new Date().getFullYear()} value={inputBirthYear} onChange={(e) => setInputBirthYear(e.target.value)} placeholder="예: 1998" className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-zinc-100" />
                  </div>
                </>
              )}
              <div>
                <label className="block text-xs text-zinc-400 mb-1">이메일</label>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-zinc-100" />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">비밀번호 (6자 이상)</label>
                <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-zinc-100" />
              </div>
              {authMsg && <p className="text-xs text-rose-400">{authMsg}</p>}
              <button type="submit" disabled={loading} className="w-full rounded-xl bg-violet-600 py-2.5 text-sm font-semibold text-white hover:bg-violet-500">
                {loading ? '처리 중...' : isSignUp ? '가입 완료' : '로그인'}
              </button>
            </form>
            <div className="mt-4 text-center text-xs text-zinc-400">
              {isSignUp ? '이미 계정이 있으신가요? ' : '처음이신가요? '}
              <button onClick={() => { setIsSignUp(!isSignUp); setAuthMsg(''); }} className="font-semibold text-violet-400 hover:underline">
                {isSignUp ? '로그인하기' : '회원가입하기'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}