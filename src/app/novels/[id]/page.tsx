'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { Bookmark, PenLine, Eye, ChevronRight, ArrowLeft } from 'lucide-react';

export default function NovelDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [novel, setNovel] = useState<any>(null);
  const [episodes, setEpisodes] = useState<any[]>([]);
  const [user, setUser] = useState<any>(null);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => { if (id) loadData(); }, [id]);

  async function loadData() {
    setLoading(true);
    const { data: { user: currentUser } } = await supabase.auth.getUser();
    setUser(currentUser);
    const { data: novelData } = await supabase.from('novels').select('*, profiles(nickname)').eq('id', id).single();
    setNovel(novelData);
    const { data: epData } = await supabase.from('episodes').select('id, episode_number, title, view_count, created_at').eq('novel_id', id).order('episode_number', { ascending: true });
    setEpisodes(epData || []);
    if (currentUser && novelData) {
      const { data: bm } = await supabase.from('bookmarks').select('*').eq('user_id', currentUser.id).eq('novel_id', id).single();
      setIsBookmarked(!!bm);
    }
    setLoading(false);
  }

  async function toggleBookmark() {
    if (!user) { alert('선호작 등록은 로그인 후 이용할 수 있습니다.'); return; }
    if (isBookmarked) {
      await supabase.from('bookmarks').delete().eq('user_id', user.id).eq('novel_id', id);
      setIsBookmarked(false);
    } else {
      await supabase.from('bookmarks').insert({ user_id: user.id, novel_id: id });
      setIsBookmarked(true);
    }
  }

  if (loading) return <div className="py-20 text-center text-sm text-zinc-500">불러오는 중...</div>;
  if (!novel) return <div className="py-20 text-center text-sm text-zinc-400">작품을 찾을 수 없습니다.</div>;
  const isAuthor = user && user.id === novel.author_id;

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200">
        <ArrowLeft className="h-3.5 w-3.5" /><span>목록으로</span>
      </Link>

      {/* 시리즈 스타일 작품 상세 헤더 (좌측 표지 + 우측 소개) */}
      <div className="flex flex-col gap-6 rounded-3xl border border-zinc-800/90 bg-[#10121b] p-6 sm:flex-row sm:p-8">
        <div className="mx-auto w-44 shrink-0 sm:mx-0 sm:w-48">
          <div className="aspect-[2/3] w-full overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 shadow-xl">
            {novel.cover_url ? (
              <img src={novel.cover_url} alt={novel.title} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full flex-col justify-between bg-gradient-to-b from-[#1b1f3b] to-[#0b0d1a] p-4">
                <span className="text-[10px] tracking-widest text-white/40">MIDNIGHT VOID</span>
                <p className="font-serif text-base font-bold text-zinc-100">{novel.title}</p>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded-md border border-violet-500/30 bg-violet-500/15 px-2.5 py-0.5 text-xs font-semibold text-violet-300">
                  {novel.genre}
                </span>
                <span className="text-xs text-zinc-400">{novel.status}</span>
                <span className="flex items-center gap-1 text-xs text-zinc-400">
                  <Eye className="h-3.5 w-3.5" /> {novel.view_count || 0}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={toggleBookmark}
                  className={`flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium ${
                    isBookmarked
                      ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                      : 'border-zinc-700 bg-zinc-900 text-zinc-300'
                  }`}
                >
                  <Bookmark className={`h-3.5 w-3.5 ${isBookmarked ? 'fill-rose-400 text-rose-400' : ''}`} />
                  <span>{isBookmarked ? '선호작 등록됨' : '선호작 추가'}</span>
                </button>
                {isAuthor && (
                  <Link
                    href={`/novels/${novel.id}/write`}
                    className="flex items-center gap-1.5 rounded-full bg-violet-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-violet-500"
                  >
                    <PenLine className="h-3.5 w-3.5" /><span>새 회차 쓰기</span>
                  </Link>
                )}
              </div>
            </div>

            <h1 className="mt-4 text-2xl font-bold text-zinc-100 sm:text-3xl">{novel.title}</h1>
            <p className="mt-1 text-sm font-medium text-violet-300/90">{novel.profiles?.nickname || '작가'}</p>

            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-zinc-300">
              {novel.synopsis || '작품 소개가 없습니다.'}
            </p>
          </div>

          {novel.tags && novel.tags.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-1.5 pt-4 border-t border-zinc-800/70">
              {novel.tags.map((t: string, idx: number) => (
                <span key={idx} className="rounded-lg bg-zinc-900 px-2.5 py-1 text-xs text-zinc-400">
                  #{t}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 연재 회차 리스트 */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-zinc-200">연재 회차 ({episodes.length}화)</h2>
          {episodes.length > 0 && (
            <Link href={`/novels/${novel.id}/episodes/${episodes[0].id}`} className="text-xs font-medium text-violet-400 hover:underline">
              첫화부터 읽기 →
            </Link>
          )}
        </div>
        {episodes.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 py-12 text-center text-sm text-zinc-500">
            아직 등록된 회차가 없습니다.
          </div>
        ) : (
          <div className="divide-y divide-zinc-800/80 overflow-hidden rounded-2xl border border-zinc-800 bg-[#10121b]">
            {episodes.map((ep) => (
              <Link key={ep.id} href={`/novels/${novel.id}/episodes/${ep.id}`} className="flex items-center justify-between px-5 py-4 hover:bg-zinc-800/40">
                <div>
                  <span className="mr-2.5 text-xs font-semibold text-violet-400">{ep.episode_number}화</span>
                  <span className="text-sm font-medium text-zinc-200">{ep.title}</span>
                  <div className="mt-1 flex items-center gap-3 text-[11px] text-zinc-500">
                    <span>{new Date(ep.created_at).toLocaleDateString('ko-KR')}</span>
                    <span>조회 {ep.view_count || 0}</span>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-zinc-600" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
