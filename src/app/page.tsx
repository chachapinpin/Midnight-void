'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { BookOpen, Sparkles, Search, Pin, Megaphone } from 'lucide-react';

const GENRES = ['전체', 'BL', 'GL', '로맨스'] as const;
const WORK_TYPES = ['전체', '1차 창작', '2차 창작'] as const;

function HomeContent() {
  const searchParams = useSearchParams();
  const initialGenre = searchParams.get('genre');

  const [novels, setNovels] = useState<any[]>([]);
  const [pinnedNotice, setPinnedNotice] = useState<any | null>(null);
  const [selectedGenre, setSelectedGenre] = useState<string>(
    initialGenre && ['BL', 'GL', '로맨스'].includes(initialGenre) ? initialGenre : '전체'
  );
  const [selectedWorkType, setSelectedWorkType] = useState<string>('전체');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const g = searchParams.get('genre');
    if (g && ['BL', 'GL', '로맨스'].includes(g)) {
      setSelectedGenre(g);
    } else {
      setSelectedGenre('전체');
    }
  }, [searchParams]);

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    const [{ data: novelData }, { data: noticeData }] = await Promise.all([
      supabase.from('novels').select('*').order('created_at', { ascending: false }),
      supabase
        .from('notices')
        .select('*')
        .eq('is_pinned', true)
        .order('created_at', { ascending: false })
        .limit(1),
    ]);

    if (novelData) setNovels(novelData);
    if (noticeData && noticeData.length > 0) setPinnedNotice(noticeData[0]);
    setLoading(false);
  }

  const filteredNovels = novels.filter((novel) => {
    const matchGenre = selectedGenre === '전체' || novel.genre === selectedGenre;
    const currentType = novel.work_type || '1차 창작';
    const matchWorkType = selectedWorkType === '전체' || currentType === selectedWorkType;

    const q = searchQuery.trim().toLowerCase();
    const matchQuery =
      !q ||
      (novel.title || '').toLowerCase().includes(q) ||
      (novel.author_name || '').toLowerCase().includes(q) ||
      (novel.original_work || '').toLowerCase().includes(q) ||
      (Array.isArray(novel.tags) && novel.tags.some((t: string) => t.toLowerCase().includes(q)));

    return matchGenre && matchWorkType && matchQuery;
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      {/* 히어로 배너 */}
      <section className="relative overflow-hidden rounded-3xl border border-zinc-800/90 bg-gradient-to-br from-[#141624] via-[#0e101a] to-[#090a0f] p-8 sm:p-10">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/30 bg-violet-600/15 px-3 py-1 text-xs font-semibold text-violet-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>FREE WEB NOVEL ARCHIVE</span>
          </p>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-zinc-100 sm:text-4xl">
            밤이 깊어질수록 선명해지는 이야기,{' '}
            <span className="bg-gradient-to-r from-violet-400 to-rose-400 bg-clip-text text-transparent">
              MIDNIGHT VOID
            </span>
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-zinc-400 sm:text-base">
            BL · GL · 로맨스 1차 오리지널부터 2차 창작까지 자유롭게 연재하고 감상하는 무료 웹소설 공간입니다.
          </p>
        </div>
      </section>

      {/* 상단 고정 공지 배너 */}
      {pinnedNotice && (
        <Link
          href="/notices"
          className="mt-6 flex items-center justify-between gap-3 rounded-2xl border border-violet-500/35 bg-violet-950/20 px-5 py-3.5 text-sm transition hover:border-violet-400/60 hover:bg-violet-950/30"
        >
          <div className="flex items-center gap-2.5 overflow-hidden">
            <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-violet-600/30 px-2 py-0.5 text-xs font-bold text-violet-200">
              <Pin className="h-3 w-3" /> 공지
            </span>
            <span className="truncate font-medium text-zinc-100">{pinnedNotice.title}</span>
          </div>
          <span className="shrink-0 text-xs text-violet-300">자세히 보기 →</span>
        </Link>
      )}

      {/* 필터 & 검색 바 */}
      <section className="mt-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* 장르 필터 */}
          <div className="flex flex-wrap items-center gap-2">
            {GENRES.map((g) => (
              <button
                key={g}
                onClick={() => setSelectedGenre(g)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  selectedGenre === g
                    ? 'bg-violet-600 text-white shadow-sm'
                    : 'border border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                }`}
              >
                {g}
              </button>
            ))}

            <span className="mx-1 hidden h-4 w-px bg-zinc-800 sm:inline-block" />

            {/* 1차 / 2차 창작 필터 */}
            {WORK_TYPES.map((type) => (
              <button
                key={type}
                onClick={() => setSelectedWorkType(type)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  selectedWorkType === type
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'border border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                }`}
              >
                {type === '전체' ? '1차·2차 전체' : type}
              </button>
            ))}
          </div>

          {/* 제목 · 작가 · 원작 · 태그 검색 */}
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="제목, 작가, 원작, 태그 검색..."
              className="w-full rounded-full border border-zinc-800 bg-zinc-900/80 pl-9 pr-4 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-violet-500/60 focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* 작품 목록 그리드 */}
      <section className="mt-6">
        {loading ? (
          <div className="py-24 text-center text-sm text-zinc-500">작품 목록을 불러오는 중...</div>
        ) : filteredNovels.length === 0 ? (
          <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/40 py-20 text-center">
            <BookOpen className="mx-auto mb-2 h-7 w-7 text-zinc-600" />
            <p className="text-sm text-zinc-400">조건에 맞는 등록된 작품이 없습니다.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {filteredNovels.map((novel) => {
              const typeLabel = novel.work_type || '1차 창작';
              const isSecond = typeLabel === '2차 창작';

              return (
                <Link
                  key={novel.id}
                  href={`/novels/${novel.id}`}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-800/90 bg-[#11131c]/80 transition hover:-translate-y-1 hover:border-violet-500/50"
                >
                  {/* 표지 영역 */}
                  <div className="relative aspect-[2/3] w-full overflow-hidden bg-zinc-900">
                    {novel.cover_url ? (
                      <img
                        src={novel.cover_url}
                        alt={novel.title}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-zinc-900 to-zinc-950 p-4 text-center">
                        <BookOpen className="mb-2 h-6 w-6 text-zinc-600" />
                        <span className="line-clamp-2 text-xs font-medium text-zinc-400">
                          {novel.title}
                        </span>
                      </div>
                    )}

                    {/* 좌측 상단: 장르 + 1차/2차 배지 */}
                    <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1">
                      <span className="rounded-md bg-black/75 px-2 py-0.5 text-[10px] font-bold text-violet-300 backdrop-blur-sm">
                        {novel.genre}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold backdrop-blur-sm ${
                          isSecond
                            ? 'bg-indigo-600/85 text-white'
                            : 'bg-zinc-900/85 text-zinc-200 border border-zinc-700/70'
                        }`}
                      >
                        {isSecond ? '2차' : '1차'}
                      </span>
                    </div>

                    {/* 우측 상단: 19세 등급 배지 */}
                    {novel.is_adult && (
                      <span className="absolute right-2.5 top-2.5 rounded-md bg-rose-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white shadow">
                        19
                      </span>
                    )}
                  </div>

                  {/* 작품 정보 */}
                  <div className="flex flex-1 flex-col justify-between p-3.5">
                    <div>
                      <h2 className="line-clamp-1 text-sm font-bold text-zinc-100 group-hover:text-violet-300">
                        {novel.title}
                      </h2>
                      <p className="mt-1 text-xs text-zinc-400">
                        {novel.author_name || '작가'}
                        {isSecond && novel.original_work ? ` · ${novel.original_work}` : ''}
                      </p>
                    </div>

                    {Array.isArray(novel.tags) && novel.tags.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1">
                        {novel.tags.slice(0, 2).map((tag: string, idx: number) => (
                          <span
                            key={idx}
                            className="rounded bg-zinc-800/80 px-1.5 py-0.5 text-[10px] text-zinc-400"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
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

export default function HomePage() {
  return (
    <Suspense fallback={<div className="py-24 text-center text-sm text-zinc-500">불러오는 중...</div>}>
      <HomeContent />
    </Suspense>
  );
}