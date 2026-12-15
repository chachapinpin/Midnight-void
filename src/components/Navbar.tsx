'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { checkIsAdmin } from '@/lib/admin';
import { Moon, PenTool, LogOut, User, X } from 'lucide-react';

export default function Navbar() {
  const [user, setUser] = useState<any>(null);
  const [nickname, setNickname] = useState<string>('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [inputNick, setInputNick] = useState('');
  const [birthYear, setBirthYear] = useState('');
  const [authMsg, setAuthMsg] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      const currentUser = data.user ?? null;
      setUser(currentUser);
      checkIsAdmin(currentUser?.email).then(setIsAdmin);
      if (currentUser) fetchProfile(currentUser.id);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const sessionUser = session?.user ?? null;
      setUser(sessionUser);
      checkIsAdmin(sessionUser?.email).then(setIsAdmin);
      if (sessionUser) fetchProfile(sessionUser.id);
      else {
        setNickname('');
        setIsAdmin(false);
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  async function fetchProfile(userId: string) {
    const { data } = await supabase
      .from('profiles')
      .select('nickname')
      .eq('id', userId)
      .single();
    if (data) setNickname(data.nickname);
  }

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setAuthMsg('');

    if (isSignUp) {
      if (!inputNick.trim()) {
        setAuthMsg('작가/독자 필명을 입력해 주세요.');
        setLoading(false);
        return;
      }
      const parsedYear = birthYear ? parseInt(birthYear, 10) : null;
      if (parsedYear && (parsedYear < 1920 || parsedYear > new Date().getFullYear())) {
        setAuthMsg('올바른 출생연도 4자리를 입력해 주세요.');
        setLoading(false);
        return;
      }

      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) {
        setAuthMsg(error.message);
      } else if (data.user) {
        await supabase.from('profiles').upsert({
          id: data.user.id,
          email,
          nickname: inputNick.trim(),
          birth_year: parsedYear,
        });
        setNickname(inputNick.trim());
        setShowAuth(false);
        setEmail('');
        setPassword('');
        setInputNick('');
        setBirthYear('');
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
        {/* 1단: 로고 & 우측 액션 버튼 (모바일 줄바꿈 방지) */}
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 px-4 sm:h-16">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex shrink-0 items-center gap-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-violet-500/30 bg-violet-600/20 text-violet-300 sm:h-9 sm:w-9">
                <Moon className="h-4 w-4" />
              </div>
              <span className="whitespace-nowrap text-sm font-bold tracking-wider text-zinc-100 sm:text-lg">
                MIDNIGHT VOID
              </span>
            </Link>

            {/* PC/태블릿용 가로 메뉴 */}
            <nav className="hidden items-center gap-5 text-sm font-medium md:flex">
              <Link href="/" className="whitespace-nowrap text-zinc-300 transition hover:text-white">
                홈
              </Link>
              <Link href="/?genre=BL" className="whitespace-nowrap text-zinc-300 transition hover:text-indigo-300">
                BL
              </Link>
              <Link href="/?genre=GL" className="whitespace-nowrap text-zinc-300 transition hover:text-emerald-300">
                GL
              </Link>
              <Link href="/?genre=로맨스" className="whitespace-nowrap text-zinc-300 transition hover:text-rose-300">
                로맨스
              </Link>
              <Link href="/notices" className="whitespace-nowrap text-zinc-300 transition hover:text-violet-300">
                공지
              </Link>
            </nav>
          </div>

          {/* 우측 버튼 영역 */}
          <div className="flex shrink-0 items-center gap-2">
            {user ? (
              <>
                <Link
                  href="/novels/new"
                  className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-violet-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-violet-500 sm:px-4 sm:text-sm"
                >
                  <PenTool className="h-3.5 w-3.5" />
                  <span>새 작품 등록</span>
                </Link>
                <span className="hidden items-center gap-1.5 whitespace-nowrap text-sm text-zinc-400 sm:flex">
                  <User className="h-3.5 w-3.5 text-violet-400" />
                  <span>{nickname || (isAdmin ? '관리자' : '작가님')}</span>
                </span>
                {isAdmin && (
                  <Link
                    href="/admin"
                    className="shrink-0 whitespace-nowrap rounded-md border border-violet-500/40 bg-violet-600/20 px-2 py-1 text-[11px] font-medium text-violet-300 hover:bg-violet-600/35 sm:text-xs"
                  >
                    회원관리
                  </Link>
                )}
                <button
                  onClick={() => supabase.auth.signOut()}
                  title="로그아웃"
                  className="shrink-0 rounded-full p-1.5 text-zinc-400 hover:bg-zinc-800 sm:p-2"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <button
                onClick={() => {
                  setIsSignUp(false);
                  setShowAuth(true);
                  setAuthMsg('');
                }}
                className="shrink-0 whitespace-nowrap rounded-full border border-zinc-700 bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-zinc-200 hover:border-violet-500/50 sm:px-4 sm:text-sm"
              >
                로그인 / 가입
              </button>
            )}
          </div>
        </div>

        {/* 2단: 모바일 전용 카테고리 줄 (세로 꺾임 완벽 해결) */}
        <nav className="flex items-center justify-around border-t border-zinc-800/60 px-2 py-2 text-xs font-medium md:hidden">
          <Link href="/" className="whitespace-nowrap px-2 py-1 text-zinc-300 hover:text-white">
            홈
          </Link>
          <Link href="/?genre=BL" className="whitespace-nowrap px-2 py-1 text-zinc-300 hover:text-indigo-300">
            BL
          </Link>
          <Link href="/?genre=GL" className="whitespace-nowrap px-2 py-1 text-zinc-300 hover:text-emerald-300">
            GL
          </Link>
          <Link href="/?genre=로맨스" className="whitespace-nowrap px-2 py-1 text-zinc-300 hover:text-rose-300">
            로맨스
          </Link>
          <Link href="/notices" className="whitespace-nowrap px-2 py-1 text-zinc-300 hover:text-violet-300">
            공지
          </Link>
        </nav>
      </header>

      {/* 로그인 / 회원가입 모달 */}
      {showAuth && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-sm rounded-2xl border border-zinc-800 bg-[#11131c] p-6 shadow-2xl">
            <button
              onClick={() => setShowAuth(false)}
              className="absolute right-4 top-4 text-zinc-500 hover:text-zinc-300"
            >
              <X className="h-5 w-5" />
            </button>
            <h2 className="text-xl font-bold text-zinc-100">
              {isSignUp ? 'Midnight Void 합류하기' : '다시 오신 걸 환영합니다'}
            </h2>
            <form onSubmit={handleAuth} className="mt-5 space-y-3.5">
              {isSignUp && (
                <>
                  <div>
                    <label className="mb-1 block text-xs text-zinc-400">필명 (닉네임)</label>
                    <input
                      type="text"
                      required
                      value={inputNick}
                      onChange={(e) => setInputNick(e.target.value)}
                      placeholder="예: 밤의기록자"
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-zinc-100"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-zinc-400">출생연도 (4자리)</label>
                    <input
                      type="number"
                      required
                      min={1920}
                      max={new Date().getFullYear()}
                      value={birthYear}
                      onChange={(e) => setBirthYear(e.target.value)}
                      placeholder="예: 1998"
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-zinc-100"
                    />
                  </div>
                </>
              )}
              <div>
                <label className="mb-1 block text-xs text-zinc-400">이메일</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-zinc-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">비밀번호 (6자 이상)</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-zinc-100"
                />
              </div>
              {authMsg && <p className="text-xs text-rose-400">{authMsg}</p>}
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-violet-600 py-2.5 text-sm font-semibold text-white hover:bg-violet-500"
              >
                {loading ? '처리 중...' : isSignUp ? '가입 완료' : '로그인'}
              </button>
            </form>
            <div className="mt-4 text-center text-xs text-zinc-400">
              {isSignUp ? '이미 계정이 있으신가요? ' : '처음이신가요? '}
              <button
                onClick={() => {
                  setIsSignUp(!isSignUp);
                  setAuthMsg('');
                }}
                className="font-semibold text-violet-400 hover:underline"
              >
                {isSignUp ? '로그인하기' : '회원가입하기'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}