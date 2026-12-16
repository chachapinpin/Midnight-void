'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Settings,
  Pencil,
  User,
  Eye,
  Heart,
  MessageSquare,
  ShieldAlert,
} from 'lucide-react';

export default function NovelDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [novel, setNovel] = useState<any>(null);
  const [episodes, setEpisodes] = useState<any[]>([]);
  const [likeMap, setLikeMap] = useState<Record<string, number>>({});
  const [commentMap, setCommentMap] = useState<Record<string, number>>({});
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [isEditingSynopsis, setIsEditingSynopsis] = useState(false);
  const [synopsisDraft, setSynopsisDraft] = useState('');
  const [savingSynopsis, setSavingSynopsis] = useState(false);

  useEffect(() => {
    fetchData();
  }, [id]);

  async function fetchData() {
    try {
      const { data: authData } = await supabase.auth.getUser();
      setUser(authData.user ?? null);

      const [{ data: novelData }, { data: epData }] = await Promise.all([
        supabase.from('novels').select('*').eq('id', id).single(),
        supabase
          .from('episodes')
          .select('*')
          .eq('novel_id', id)
          .order('episode_number', { ascending: true }),
      ]);

      if (novelData) setNovel(novelData);
      const list = epData || [];
      setEpisodes(list);

      if (list.length > 0) {
        const epIds = list.map((e) => e.id);
        const [{ data: likes }, { data: comments }] = await Promise.all([
          supabase.from('episode_likes').select('episode_id').in('episode_id', epIds),
          supabase.from('comments').select('episode_id').in('episode_id', epIds),
        ]);

        const lMap: Record<string, number> = {};
        (likes || []).forEach((row: any) => {
          lMap[row.episode_id] = (lMap[row.episode_id] || 0) + 1;
        });
        setLikeMap(lMap);

        const cMap: Record<string, number> = {};
        (comments || []).forEach((row: any) => {
          cMap[row.episode_id] = (cMap[row.episode_id] || 0) + 1;
        });
        setCommentMap(cMap);
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleDeleteNovel() {
    if (!confirm('정말 이 작품을 삭제하시겠습니까? 모든 회차도 함께 삭제됩니다.')) return;
    const { error } = await supabase.from('novels').delete().eq('id', id);
    if (error) {
      alert('작품 삭제 오류: ' + error.message);
    } else {
      router.push('/');
    }
  }

  async function handleSaveSynopsis() {
    setSavingSynopsis(true);
    const trimmed = synopsisDraft.trim();
    const { error } = await supabase
      .from('novels')
      .update({ synopsis: trimmed, description: trimmed })
      .eq('id', id);
    setSavingSynopsis(false);

    if (error) {
      alert('작품 설명 수정 오류: ' + error.message);
    } else {
      setNovel({ ...novel, synopsis: trimmed, description: trimmed });
      setIsEditingSynopsis(false);
    }
  }

  if (loading) {
    return <div className="py-24 text-center text-sm text-zinc-500">작품을 불러오는 중...</div>;
  }

  if (!novel) {
    return <div className="py-24 text-center text-sm text-zinc-500">존재하지 않는 작품입니다.</div>;
  }

  const isAuthor = user && user.id === novel.author_id;
  const totalViews = episodes.reduce((sum, ep) => sum + (ep.view_count || 0), 0);
  const totalLikes = Object.values(likeMap).reduce((sum, count) => sum + count, 0);
  const workTypeLabel = novel.work_type || novel.creation_type || '1차 창작';
  const tags: string[] = Array.isArray(novel.tags) ? novel.tags : [];

  return (
    <div className="mx-auto max-w-3xl space-y-8 pb-16">
      {/* 상단 액션 바 */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900/80 px-3.5 py-2 text-xs font-medium text-zinc-300 hover:border-zinc-700 hover:text-white sm:text-sm"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>작품 목록으로</span>
        </Link>

        {isAuthor && (
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/novels/${id}/write`}
              className="inline-flex items-center gap-1 rounded-full bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-violet-500 sm:text-sm"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>새 회차 쓰기</span>
            </Link>
            <Link
              href={`/novels/${id}/edit`}
              className="inline-flex items-center gap-1 rounded-full border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-zinc-200 hover:border-violet-500/50 sm:text-sm"
            >
              <Settings className="h-3.5 w-3.5 text-violet-400" />
              <span>작품 설정</span>
            </Link>
            <button
              type="button"
              onClick={handleDeleteNovel}
              className="inline-flex items-center gap-1 rounded-full border border-zinc-800 bg-zinc-900/80 px-3.5 py-2 text-xs font-medium text-zinc-400 hover:border-rose-500/40 hover:text-rose-400 sm:text-sm"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>작품 삭제</span>
            </button>
          </div>
        )}
      </div>

      {/* 작품 정보 카드 */}
      <section className="rounded-3xl border border-zinc-800/80 bg-[#11131c]/90 p-6 sm:p-8 shadow-xl">
        <div className="flex flex-col gap-6 sm:flex-row">
          <div className="mx-auto aspect-[3/4] w-44 shrink-0 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 sm:mx-0 sm:w-48">
            {novel.cover_url ? (
              <img
                src={novel.cover_url}
                alt={novel.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-xs text-zinc-600">
                표지 없음
              </div>
            )}
          </div>

          <div className="flex-1 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-violet-600/20 px-2.5 py-1 text-xs font-bold text-violet-300 border border-violet-500/30">
                {novel.genre || 'BL'}
              </span>
              <span className="rounded-md bg-zinc-800/90 px-2.5 py-1 text-xs font-semibold text-zinc-200 border border-zinc-700/70">
                {workTypeLabel}
              </span>
              {novel.is_adult && (
                <span className="inline-flex items-center gap-1 rounded-md bg-rose-950/80 px-2.5 py-1 text-xs font-semibold text-rose-300 border border-rose-500/40">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  <span>19세 미만 이용불가</span>
                </span>
              )}
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-zinc-100 sm:text-3xl">
              {novel.title}
            </h1>

            <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-400 sm:text-sm">
              <span className="inline-flex items-center gap-1.5 font-medium text-zinc-200">
                <User className="h-3.5 w-3.5 text-violet-400" />
                {novel.author_name || '익명 작가'}
              </span>
              <span className="inline-flex items-center gap-1">
                <Eye className="h-3.5 w-3.5 text-zinc-400" />
                총 조회수 <strong className="text-zinc-200">{totalViews.toLocaleString()}</strong>
              </span>
              <span className="inline-flex items-center gap-1">
                <Heart className="h-3.5 w-3.5 text-rose-400" />
                총 좋아요 <strong className="text-rose-400">{totalLikes.toLocaleString()}</strong>
              </span>
            </div>

            {isEditingSynopsis ? (
              <div className="space-y-2 pt-1">
                <textarea
                  rows={4}
                  value={synopsisDraft}
                  onChange={(e) => setSynopsisDraft(e.target.value)}
                  placeholder="작품 설명을 입력하세요..."
                  className="w-full rounded-xl border border-violet-500/50 bg-zinc-900 p-3 text-sm leading-relaxed text-zinc-100 focus:outline-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditingSynopsis(false)}
                    className="rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs text-zinc-300 hover:bg-zinc-700"
                  >
                    취소
                  </button>
                  <button
                    type="button"
                    disabled={savingSynopsis}
                    onClick={handleSaveSynopsis}
                    className="rounded-lg bg-violet-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-violet-500 disabled:opacity-50"
                  >
                    {savingSynopsis ? '저장 중...' : '설명 저장'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-start justify-between gap-2 pt-1">
                <p className="whitespace-pre-line text-sm leading-relaxed text-zinc-300">
                  {novel.synopsis || novel.description || '등록된 작품 설명이 없습니다.'}
                </p>
                {isAuthor && (
                  <button
                    type="button"
                    onClick={() => {
                      setSynopsisDraft(novel.synopsis || novel.description || '');
                      setIsEditingSynopsis(true);
                    }}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-zinc-700/80 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-300 hover:border-violet-500/50 hover:text-white"
                  >
                    <Pencil className="h-3 w-3 text-violet-400" />
                    <span>설명 수정</span>
                  </button>
                )}
              </div>
            )}

            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {tags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="rounded-lg border border-zinc-800 bg-zinc-900/90 px-2.5 py-1 text-xs text-zinc-400"
                  >
                    #{tag.replace(/^#+/, '')}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 연재 회차 목록 */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-zinc-100 sm:text-lg">
            연재 회차 <span className="text-sm font-normal text-zinc-400">({episodes.length}화)</span>
          </h2>
          {isAuthor && (
            <Link
              href={`/novels/${id}/write`}
              className="text-xs font-semibold text-violet-400 hover:text-violet-300"
            >
              + 회차 추가하기
            </Link>
          )}
        </div>

        {episodes.length === 0 ? (
          <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/40 py-12 text-center text-xs text-zinc-500">
            아직 등록된 회차가 없습니다.
          </div>
        ) : (
          <div className="divide-y divide-zinc-800/70 overflow-hidden rounded-2xl border border-zinc-800/80 bg-[#11131c]/70">
            {episodes.map((ep) => {
              const rawContent = ep.content || '';
              const withSpaces = rawContent.length;
              const withoutSpaces = rawContent.replace(/\s+/g, '').length;
              const epLikes = likeMap[ep.id] || 0;
              const epComments = commentMap[ep.id] || 0;

              return (
                <Link
                  key={ep.id}
                  href={`/novels/${id}/episodes/${ep.id}`}
                  className="flex items-center justify-between gap-4 px-5 py-4 transition hover:bg-zinc-800/40"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="shrink-0 text-xs font-bold text-violet-400">
                        {ep.episode_number}화
                      </span>
                      <span className="truncate text-sm font-semibold text-zinc-100">
                        {ep.title}
                      </span>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-zinc-500">
                      <span>{new Date(ep.created_at).toLocaleDateString('ko-KR')}</span>
                      <span className="inline-flex items-center gap-1 text-zinc-400">
                        <Eye className="h-3 w-3" />
                        {(ep.view_count || 0).toLocaleString()}
                      </span>
                      <span className="inline-flex items-center gap-1 text-rose-400/90">
                        <Heart className="h-3 w-3" />
                        {epLikes.toLocaleString()}
                      </span>
                      <span className="inline-flex items-center gap-1 text-zinc-400">
                        <MessageSquare className="h-3 w-3" />
                        {epComments.toLocaleString()}
                      </span>
                      <span>
                        · 공백 포함 {withSpaces.toLocaleString()}자 (제외 {withoutSpaces.toLocaleString()}자)
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
