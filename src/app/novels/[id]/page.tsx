'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import {
  BookOpen,
  Plus,
  ArrowLeft,
  ShieldAlert,
  User,
  Trash2,
  Sparkles,
} from 'lucide-react';

export default function NovelDetailPage() {
  const params = useParams();
  const router = useRouter();
  const novelId = params?.id as string;

  const [novel, setNovel] = useState<any>(null);
  const [episodes, setEpisodes] = useState<any[]>([]);
  const [isEditingSynopsis, setIsEditingSynopsis] = useState(false);
  const [synopsisDraft, setSynopsisDraft] = useState("");
  const [savingSynopsis, setSavingSynopsis] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!novelId) return;
    init();
  }, [novelId]);

  async function init() {
    setLoading(true);
    const { data: { user: currentUser } } = await supabase.auth.getUser();
    setUser(currentUser);

    const [{ data: novelData }, { data: epData }] = await Promise.all([
      supabase.from('novels').select('*').eq('id', novelId).single(),
      supabase
        .from('episodes')
        .select('*')
        .eq('novel_id', novelId)
        .order('episode_number', { ascending: true })
        .order('created_at', { ascending: true }),
    ]);

    if (novelData) setNovel(novelData);
    if (epData) setEpisodes(epData);
    setLoading(false);
  }

  async function handleDeleteNovel() {
    if (!confirm('정말 이 작품과 모든 회차를 삭제할까요? 삭제 후 복구할 수 없습니다.')) return;
    const { error } = await supabase.from('novels').delete().eq('id', novelId);
    if (error) {
      alert('삭제 실패: ' + error.message);
      return;
    }
    router.push('/');
  }

  if (loading) {
    return <div className="py-24 text-center text-sm text-zinc-500">작품 정보를 불러오는 중...</div>;
  }

  if (!novel) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <p className="text-sm text-zinc-400">존재하지 않거나 삭제된 작품입니다.</p>
        <Link
          href="/"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2 text-xs text-zinc-300 hover:bg-zinc-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>메인으로 돌아가기</span>
        </Link>
      </div>
    );
  }

  const isAuthor = user && user.id === novel.author_id;
  const workType = novel.work_type || '1차 창작';
  const isSecond = workType === '2차 창작';

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      {/* 상단 네비게이션 */}
      <div className="mb-6 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs text-zinc-300 hover:bg-zinc-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>작품 목록으로</span>
        </Link>

        {isAuthor && (
          <div className="flex items-center gap-2">
            <Link
              href={`/novels/${novelId}/write`}
              className="flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>새 회차 쓰기</span>
            </Link>
            <button
              onClick={handleDeleteNovel}
              className="flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-400 hover:border-rose-500/40 hover:text-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>작품 삭제</span>
            </button>
          </div>
        )}
      </div>

      {/* 작품 헤더 카드 */}
      <section className="overflow-hidden rounded-3xl border border-zinc-800/90 bg-[#11131c]/90 p-6 sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row">
          {/* 표지 */}
          <div className="mx-auto aspect-[2/3] w-44 shrink-0 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 sm:mx-0">
            {novel.cover_url ? (
              <img
                src={novel.cover_url}
                alt={novel.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-zinc-900 to-zinc-950 p-4 text-center">
                <BookOpen className="mb-2 h-7 w-7 text-zinc-600" />
                <span className="text-xs font-medium text-zinc-400">{novel.title}</span>
              </div>
            )}
          </div>

          {/* 작품 메타 정보 */}
          <div className="flex flex-1 flex-col justify-between">
            <div>
              {/* 배지 줄: 장르 + 1차/2차 구분 + 19세 등급 */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-violet-600/20 border border-violet-500/30 px-2.5 py-1 text-xs font-bold text-violet-300">
                  {novel.genre}
                </span>

                <span
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                    isSecond
                      ? 'bg-indigo-600/25 border border-indigo-500/40 text-indigo-300'
                      : 'bg-zinc-800/90 border border-zinc-700/70 text-zinc-300'
                  }`}
                >
                  {workType}
                </span>

                {novel.is_adult && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-rose-600/25 border border-rose-500/40 px-2.5 py-1 text-xs font-bold text-rose-300">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    <span>19세 미만 이용불가</span>
                  </span>
                )}
              </div>

              {/* 제목 */}
              <h1 className="mt-3 text-2xl font-extrabold text-zinc-100 sm:text-3xl">
                {novel.title}
              </h1>

              {/* 작가명 & 2차 창작 원작 표기 */}
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-zinc-400">
                <span className="inline-flex items-center gap-1.5 text-zinc-300">
                  <User className="h-3.5 w-3.5 text-violet-400" />
                  <span>{novel.author_name || '작가'}</span>
                </span>

                {isSecond && novel.original_work && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-indigo-950/50 border border-indigo-500/25 px-2.5 py-0.5 text-xs text-indigo-300">
                    <Sparkles className="h-3 w-3" />
                    <span>원작: {novel.original_work}</span>
                  </span>
                )}
              </div>

              {/* 시놉시스 */}
              {novel.description && (
                <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-zinc-300">
                  {novel.description}
                </p>
              )}
            </div>

            {/* 태그 목록 */}
            {Array.isArray(novel.tags) && novel.tags.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-1.5 pt-3 border-t border-zinc-800/80">
                {novel.tags.map((tag: string, idx: number) => (
                  <span
                    key={idx}
                    className="rounded-lg bg-zinc-900 px-2.5 py-1 text-xs text-zinc-400"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 회차 목록 */}
      <section className="mt-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-zinc-100">
            연재 회차 <span className="ml-1 text-sm font-normal text-zinc-500">({episodes.length}화)</span>
          </h2>
          {isAuthor && (
            <Link
              href={`/novels/${novelId}/write`}
              className="text-xs font-semibold text-violet-400 hover:underline"
            >
              + 회차 추가하기
            </Link>
          )}
        </div>

        {episodes.length === 0 ? (
          <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/40 py-14 text-center text-sm text-zinc-500">
            아직 등록된 회차가 없습니다.
          </div>
        ) : (
          <div className="space-y-2.5">
            {episodes.map((ep, idx) => (
              <Link
                key={ep.id}
                href={`/novels/${novelId}/episodes/${ep.id}`}
                className="flex items-center justify-between gap-4 rounded-2xl border border-zinc-800/90 bg-zinc-900/50 px-5 py-4 transition hover:border-violet-500/50 hover:bg-zinc-900"
              >
                <div className="flex items-center gap-3 overflow-hidden">
                  <span className="shrink-0 text-xs font-bold text-violet-400">
                    {ep.episode_number || idx + 1}화
                  </span>
                  <span className="truncate text-sm font-semibold text-zinc-100">
                    {ep.title}
                  </span>
                </div>
                <span className="shrink-0 text-xs text-zinc-500">
                  {new Date(ep.created_at).toLocaleDateString('ko-KR')}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}