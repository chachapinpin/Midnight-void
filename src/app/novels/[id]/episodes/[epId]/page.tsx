'use client';


import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { checkIsAdultVerified } from '@/lib/adult';
import { ArrowLeft, ChevronLeft, ChevronRight, Settings2, MessageSquare } from 'lucide-react';

export default function EpisodeReaderPage() {
  const { id, epId } = useParams<{ id: string; epId: string }>();
  const [episode, setEpisode] = useState<any>(null);
  const [novel, setNovel] = useState<any>(null);
  const [allEpisodes, setAllEpisodes] = useState<any[]>([]);
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState('');
  const [user, setUser] = useState<any>(null);
  const [isAdultBlocked, setIsAdultBlocked] = useState(false);

  const [fontSize, setFontSize] = useState<number>(17);
  const [lineHeight, setLineHeight] = useState<number>(1.95);
  const [theme, setTheme] = useState<'dark' | 'sepia' | 'light'>('dark');
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    loadData();
  }, [id, epId]);

  async function loadData() {
    const { data: userData } = await supabase.auth.getUser();
    const currentUser = userData.user;
    setUser(currentUser);

    const [{ data: novelData }, { data: epData }, { data: epList }] = await Promise.all([
      supabase.from('novels').select('*').eq('id', id).single(),
      supabase.from('episodes').select('*').eq('id', epId).single(),
      supabase.from('episodes').select('id, episode_number, title').eq('novel_id', id).order('episode_number', { ascending: true }),
    ]);

    if (novelData) setNovel(novelData);
    if (epData) setEpisode(epData);
    if (epList) setAllEpisodes(epList);

    if (novelData?.is_adult) {
      const isAuthor = currentUser?.id && novelData.author_id === currentUser.id;
      const verified = await checkIsAdultVerified(currentUser?.id);
      if (!isAuthor && !verified) {
        setIsAdultBlocked(true);
        return;
      }
    }

    loadComments();
  }

  async function loadComments() {
    const { data } = await supabase
      .from('comments')
      .select('*, profiles(nickname)')
      .eq('episode_id', epId)
      .order('created_at', { ascending: true });
    if (data) setComments(data);
  }

  async function handleComment(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !newComment.trim()) return;
    await supabase.from('comments').insert({
      episode_id: epId,
      user_id: user.id,
      content: newComment.trim(),
    });
    setNewComment('');
    loadComments();
  }

  if (isAdultBlocked) {
    return (
      <div className="min-h-screen bg-[#09090b] text-zinc-100 flex items-center justify-center px-4">
        <div className="max-w-md w-full p-7 rounded-2xl bg-zinc-900 border border-red-900/50 text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-full bg-red-600/20 border border-red-500/40 flex items-center justify-center text-red-400 font-extrabold text-lg">
            19
          </div>
          <h2 className="text-xl font-bold text-white">성인 인증이 필요한 작품입니다</h2>
          <p className="text-sm text-zinc-400 leading-relaxed">
            이 작품은 19세 미만 이용불가 등급으로 설정되어 있습니다.<br />
            로그인 후 관리자의 성인 연령 확인이 승인된 회원만 열람할 수 있습니다.
          </p>
<Link
  href="/notices?tab=adult"
  className="inline-flex items-center justify-center rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-500 transition"
>
  성인인증 신청하기
</Link>
        </div>
      </div>
    );
  }

  if (!episode || !novel) {
    return <div className="py-24 text-center text-sm text-zinc-500">회차를 불러오는 중...</div>;
  }

  const currentIndex = allEpisodes.findIndex((e) => e.id === epId);
  const prevEp = currentIndex > 0 ? allEpisodes[currentIndex - 1] : null;
  const nextEp = currentIndex < allEpisodes.length - 1 ? allEpisodes[currentIndex + 1] : null;

  const themeClass =
    theme === 'sepia'
      ? 'bg-[#f4ecd8] text-[#3b3226]'
      : theme === 'light'
      ? 'bg-zinc-100 text-zinc-900'
      : 'bg-[#090a0f] text-zinc-200';

  return (
    <div className={`min-h-screen transition-colors duration-200 ${themeClass}`}>
      <div className="sticky top-16 z-30 border-b border-zinc-800/40 bg-inherit/90 backdrop-blur">
        <div className="mx-auto flex h-12 max-w-3xl items-center justify-between px-4 text-xs">
          <Link href={`/novels/${id}`} className="flex items-center gap-1.5 opacity-80 hover:opacity-100">
            <ArrowLeft className="h-4 w-4" />
            <span className="truncate max-w-[180px]">{novel.title}</span>
          </Link>
          <button onClick={() => setShowSettings(!showSettings)} className="flex items-center gap-1 rounded-lg border border-zinc-700/50 px-2.5 py-1 opacity-80 hover:opacity-100">
            <Settings2 className="h-3.5 w-3.5" />
            <span>뷰어 설정</span>
          </button>
        </div>
        {showSettings && (
          <div className="border-t border-zinc-800/40 bg-zinc-900/95 px-4 py-3 text-xs text-zinc-200">
            <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <span className="text-zinc-400">배경</span>
                <button onClick={() => setTheme('dark')} className="rounded bg-zinc-800 px-2.5 py-1">다크</button>
                <button onClick={() => setTheme('sepia')} className="rounded bg-[#e6d8b5] px-2.5 py-1 text-zinc-900">미색</button>
                <button onClick={() => setTheme('light')} className="rounded bg-white px-2.5 py-1 text-zinc-900">화이트</button>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-zinc-400">글자</span>
                <button onClick={() => setFontSize((s) => Math.max(14, s - 1))} className="rounded bg-zinc-800 px-2 py-1">-</button>
                <span>{fontSize}px</span>
                <button onClick={() => setFontSize((s) => Math.min(24, s + 1))} className="rounded bg-zinc-800 px-2 py-1">+</button>
              </div>
            </div>
          </div>
        )}
      </div>

      <article className="mx-auto max-w-3xl px-5 py-12">
        <div className="mb-8 border-b border-zinc-800/40 pb-6">
          <p className="text-xs font-semibold text-violet-400">{episode.episode_number}화</p>
          <h1 className="mt-1 text-2xl font-bold">{episode.title}</h1>
        </div>
        <div style={{ fontSize: `${fontSize}px`, lineHeight }} className="whitespace-pre-line font-serif tracking-normal">
          {episode.content}
        </div>
        {episode.author_note && (
          <div className="mt-12 rounded-2xl border border-zinc-800/50 bg-zinc-900/40 p-5 text-sm">
            <p className="mb-1.5 text-xs font-semibold text-violet-400">작가의 말</p>
            <p className="whitespace-pre-line leading-relaxed opacity-90">{episode.author_note}</p>
          </div>
        )}
        <div className="mt-10 flex items-center justify-between border-y border-zinc-800/40 py-4 text-sm">
          {prevEp ? (
            <Link href={`/novels/${id}/episodes/${prevEp.id}`} className="flex items-center gap-1 hover:text-violet-400">
              <ChevronLeft className="h-4 w-4" />
              <span>이전화</span>
            </Link>
          ) : <span className="opacity-30">첫 화입니다</span>}
          <Link href={`/novels/${id}`} className="text-xs opacity-70 hover:opacity-100">목록</Link>
          {nextEp ? (
            <Link href={`/novels/${id}/episodes/${nextEp.id}`} className="flex items-center gap-1 hover:text-violet-400">
              <span>다음화</span>
              <ChevronRight className="h-4 w-4" />
            </Link>
          ) : <span className="opacity-30">마지막 화입니다</span>}
        </div>
      </article>

      <section className="mx-auto max-w-3xl px-5 pb-20">
        <div className="mb-4 flex items-center gap-2 text-sm font-semibold">
          <MessageSquare className="h-4 w-4 text-violet-400" />
          <span>댓글 {comments.length}</span>
        </div>
        <form onSubmit={handleComment} className="mb-6 flex gap-2">
          <input type="text" value={newComment} onChange={(e) => setNewComment(e.target.value)} placeholder={user ? '작가님께 응원의 댓글을 남겨주세요...' : '로그인 후 댓글을 남길 수 있습니다.'} disabled={!user} className="flex-1 rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-sm text-zinc-100" />
          <button type="submit" disabled={!user} className="rounded-xl bg-zinc-100 px-4 py-2.5 text-sm font-semibold text-zinc-900 disabled:opacity-40">등록</button>
        </form>
        <div className="divide-y divide-zinc-800/70">
          {comments.map((c) => (
            <div key={c.id} className="py-3.5">
              <div className="flex items-center justify-between text-xs text-zinc-500">
                <span className="font-semibold text-zinc-300">{c.profiles?.nickname || '독자'}</span>
                <span>{new Date(c.created_at).toLocaleDateString('ko-KR')}</span>
              </div>
              <p className="mt-1.5 text-sm text-zinc-300">{c.content}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}