import { checkIsAdultVerified } from "@/lib/adult";
'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { ArrowLeft, ChevronLeft, ChevronRight, Settings2, MessageSquare } from 'lucide-react';

export default function EpisodeReaderPage() {
  const { id, epId } = useParams<{ id: string; epId: string }>();
  const [episode, setEpisode] = useState<any>(null);
  const [isAdultBlocked, setIsAdultBlocked] = useState(false);
  const [novel, setNovel] = useState<any>(null);
  const [allEpisodes, setAllEpisodes] = useState<any[]>([]);
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState('');
  const [user, setUser] = useState<any>(null);
  const [fontSize, setFontSize] = useState<number>(17);
  const [lineHeight, setLineHeight] = useState<number>(1.95);
  const [theme, setTheme] = useState<'void' | 'sepia' | 'light'>('void');
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => { if (id && epId) loadEpisode(); }, [id, epId]);

  async function loadEpisode() {
    const { data: { user: currentUser } } = await supabase.auth.getUser();
    setUser(currentUser);
    const { data: novelData } = await supabase.from('novels').select('title, view_count').eq('id', id).single();
    setNovel(novelData);
    const { data: epData } = await supabase.from('episodes').select('*').eq('id', epId).single();
    setEpisode(epData);
        if (novelData?.is_adult) {
          const isAuthor = currentUser?.id && novelData.author_id === currentUser.id;
          const verified = await checkIsAdultVerified(currentUser?.id);
          if (!isAuthor && !verified) {
            setIsAdultBlocked(true);
          }
        }
    if (epData) await supabase.from('episodes').update({ view_count: (epData.view_count || 0) + 1 }).eq('id', epId);
    if (novelData) await supabase.from('novels').update({ view_count: (novelData.view_count || 0) + 1 }).eq('id', id);
    const { data: listData } = await supabase.from('episodes').select('id, episode_number, title').eq('novel_id', id).order('episode_number', { ascending: true });
    setAllEpisodes(listData || []);
    fetchComments();
  }

  async function fetchComments() {
    const { data } = await supabase.from('comments').select('*, profiles(nickname)').eq('episode_id', epId).order('created_at', { ascending: true });
    setComments(data || []);
  }

  async function handleAddComment(e: React.FormEvent) {
    e.preventDefault();
    if (!user) { alert('댓글 작성은 로그인 후 가능합니다.'); return; }
    if (!newComment.trim()) return;
    await supabase.from('comments').insert({ episode_id: epId, user_id: user.id, content: newComment.trim() });
    setNewComment('');
    fetchComments();
  }

  if (!episode) return <div className="py-20 text-center text-sm text-zinc-500">본문을 불러오는 중...</div>;
  const currentIdx = allEpisodes.findIndex((e) => e.id === epId);
  const prevEp = currentIdx > 0 ? allEpisodes[currentIdx - 1] : null;
  const nextEp = currentIdx >= 0 && currentIdx < allEpisodes.length - 1 ? allEpisodes[currentIdx + 1] : null;
  const readerThemeClass = theme === 'void' ? 'bg-[#0b0c12] text-zinc-200 border-zinc-800/80' : theme === 'sepia' ? 'bg-[#f4ecd8] text-[#3a3125] border-[#dfd3b8]' : 'bg-[#fafafa] text-zinc-900 border-zinc-200';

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
          <a
            href="/"
            className="inline-block px-5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-sm font-medium text-zinc-200 transition"
          >
            목록으로 돌아가기
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between rounded-2xl border border-zinc-800 bg-[#10121b] px-4 py-3">
        <Link href={`/novels/${id}`} className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200">
          <ArrowLeft className="h-4 w-4" /><span className="line-clamp-1 max-w-[160px] sm:max-w-xs">{novel?.title || '목록'}</span>
        </Link>
        <button onClick={() => setShowSettings(!showSettings)} className="flex items-center gap-1.5 rounded-lg border border-zinc-700 px-3 py-1.5 text-xs text-zinc-300">
          <Settings2 className="h-3.5 w-3.5 text-violet-400" /><span>뷰어 설정</span>
        </button>
      </div>
      {showSettings && (
        <div className="grid grid-cols-1 gap-4 rounded-2xl border border-zinc-800 bg-[#121420] p-4 text-xs sm:grid-cols-3">
          <div>
            <span className="block text-zinc-400 mb-2">배경 테마</span>
            <div className="flex gap-1.5">
              <button onClick={() => setTheme('void')} className={`flex-1 rounded-lg py-1.5 border ${theme === 'void' ? 'border-violet-500 bg-zinc-900 text-white' : 'border-zinc-700 text-zinc-400'}`}>미드나잇</button>
              <button onClick={() => setTheme('sepia')} className={`flex-1 rounded-lg py-1.5 border ${theme === 'sepia' ? 'border-violet-500 bg-[#f4ecd8] text-zinc-900' : 'border-zinc-700 text-zinc-400'}`}>미색</button>
              <button onClick={() => setTheme('light')} className={`flex-1 rounded-lg py-1.5 border ${theme === 'light' ? 'border-violet-500 bg-white text-zinc-900' : 'border-zinc-700 text-zinc-400'}`}>화이트</button>
            </div>
          </div>
          <div>
            <span className="block text-zinc-400 mb-2">글자 크기 ({fontSize}px)</span>
            <div className="flex gap-1.5">
              <button onClick={() => setFontSize((s) => Math.max(14, s - 1))} className="flex-1 rounded-lg border border-zinc-700 py-1.5">작게 -</button>
              <button onClick={() => setFontSize((s) => Math.min(24, s + 1))} className="flex-1 rounded-lg border border-zinc-700 py-1.5">크게 +</button>
            </div>
          </div>
          <div>
            <span className="block text-zinc-400 mb-2">줄 간격 ({lineHeight})</span>
            <div className="flex gap-1.5">
              <button onClick={() => setLineHeight(1.7)} className={`flex-1 rounded-lg border py-1.5 ${lineHeight === 1.7 ? 'border-violet-500 text-violet-300' : 'border-zinc-700'}`}>좁게</button>
              <button onClick={() => setLineHeight(1.95)} className={`flex-1 rounded-lg border py-1.5 ${lineHeight === 1.95 ? 'border-violet-500 text-violet-300' : 'border-zinc-700'}`}>보통</button>
              <button onClick={() => setLineHeight(2.25)} className={`flex-1 rounded-lg border py-1.5 ${lineHeight === 2.25 ? 'border-violet-500 text-violet-300' : 'border-zinc-700'}`}>넓게</button>
            </div>
          </div>
        </div>
      )}
      <article className={`rounded-3xl border px-6 py-10 sm:px-12 sm:py-14 ${readerThemeClass}`}>
        <div className="mb-10 border-b border-current/10 pb-6">
          <span className="text-xs font-semibold opacity-60">{episode.episode_number}화</span>
          <h1 className="mt-1 text-xl font-bold sm:text-2xl">{episode.title}</h1>
        </div>
        <div style={{ fontSize: `${fontSize}px`, lineHeight }} className="space-y-5 whitespace-pre-line break-keep">{episode.content}</div>
        {episode.author_note && (
          <div className="mt-12 rounded-2xl bg-current/5 p-5 text-sm">
            <div className="text-xs font-bold opacity-70 mb-1.5">작가의 말</div>
            <p className="whitespace-pre-line leading-relaxed opacity-90">{episode.author_note}</p>
          </div>
        )}
      </article>
      <div className="grid grid-cols-2 gap-3">
        {prevEp ? <Link href={`/novels/${id}/episodes/${prevEp.id}`} className="flex items-center justify-center gap-1.5 rounded-2xl border border-zinc-800 bg-[#10121b] py-3.5 text-sm text-zinc-300"><ChevronLeft className="h-4 w-4" /><span>이전화 ({prevEp.episode_number}화)</span></Link> : <div className="rounded-2xl border border-zinc-900 bg-zinc-950/50 py-3.5 text-center text-sm text-zinc-600">첫 회차입니다</div>}
        {nextEp ? <Link href={`/novels/${id}/episodes/${nextEp.id}`} className="flex items-center justify-center gap-1.5 rounded-2xl bg-violet-600 py-3.5 text-sm font-semibold text-white"><span>다음화 ({nextEp.episode_number}화)</span><ChevronRight className="h-4 w-4" /></Link> : <Link href={`/novels/${id}`} className="rounded-2xl border border-zinc-800 bg-[#10121b] py-3.5 text-center text-sm text-zinc-300">목록으로 이동</Link>}
      </div>
      <section className="rounded-3xl border border-zinc-800 bg-[#10121b] p-6 space-y-5">
        <div className="flex items-center gap-2 text-sm font-bold text-zinc-200"><MessageSquare className="h-4 w-4 text-violet-400" /><span>독자 감상평 ({comments.length})</span></div>
        <form onSubmit={handleAddComment} className="flex gap-2">
          <input type="text" value={newComment} onChange={(e) => setNewComment(e.target.value)} placeholder={user ? '작가님께 응원의 댓글을 남겨주세요...' : '로그인 후 댓글을 남길 수 있습니다.'} className="flex-1 rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-sm text-zinc-100" />
          <button type="submit" className="rounded-xl bg-zinc-100 px-4 py-2.5 text-sm font-semibold text-zinc-900">등록</button>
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
