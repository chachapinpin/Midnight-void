"use client";


import PinnedNoticeBanner from "@/components/PinnedNoticeBanner";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Search, Sparkles, BookOpen, Eye } from "lucide-react";

const CREATION_TYPES = ["전체", "1차 창작", "2차 창작"] as const;
const POPULAR_TAGS = ["현대물", "시대물", "오피스", "판타지", "후회공", "다정수", "쌍방구원", "애증", "캠퍼스", "단편"];

function NovelCatalog() {
  const searchParams = useSearchParams();
  const currentGenre = searchParams.get("genre") || "전체";

  const [novels, setNovels] = useState<any[]>([]);
  const [selectedType, setSelectedType] = useState<string>("전체");
  const [selectedTag, setSelectedTag] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortBy, setSortBy] = useState<"latest" | "popular">("latest");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setSelectedType("전체");
    setSelectedTag("");
  }, [currentGenre]);

  useEffect(() => {
    fetchNovels();
  }, [currentGenre, selectedType, sortBy]);

  async function fetchNovels() {
    setLoading(true);
    let query = supabase.from("novels").select("*");
    if (currentGenre !== "전체") query = query.eq("genre", currentGenre);
    if (selectedType !== "전체") query = query.eq("work_type", selectedType);
    query = sortBy === "latest" ? query.order("updated_at", { ascending: false }) : query.order("view_count", { ascending: false });
    const { data } = await query;
    setNovels(data || []);
    setLoading(false);
  }

  const filteredNovels = novels.filter((novel) => {
    const matchesTag = !selectedTag || (novel.tags && novel.tags.includes(selectedTag));
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      novel.title.toLowerCase().includes(q) ||
      (novel.synopsis && novel.synopsis.toLowerCase().includes(q)) ||
      (novel.tags && novel.tags.some((t: string) => t.toLowerCase().includes(q))) ||
      ((novel.author_name || novel.profiles?.nickname) && novel.profiles.nickname.toLowerCase().includes(q));
    return matchesTag && matchesSearch;
  });

  const genreBadgeColor = (g: string) =>
    g === "BL" ? "bg-indigo-600/90 text-white" : g === "GL" ? "bg-emerald-600/90 text-white" : "bg-rose-600/90 text-white";
  const defaultCoverGradient = (g: string) =>
    g === "BL" ? "from-[#1b1f3b] via-[#13162b] to-[#0b0d1a]" : g === "GL" ? "from-[#132f2b] via-[#0e211f] to-[#091413]" : "from-[#331826] via-[#211019] to-[#12090e]";

  return (
    <div className="space-y-6">
      {currentGenre === "전체" ? (
        <section className="rounded-3xl border border-zinc-800/80 bg-gradient-to-br from-[#151728] via-[#0e1019] to-[#1a1224] p-7 sm:p-10">
          <div className="max-w-xl space-y-2.5">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>MIDNIGHT VOID SERIES</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-100 sm:text-3xl">
              밤이 깊어질수록 선명해지는 우리의 이야기.
            </h1>
            <p className="text-sm leading-relaxed text-zinc-400">
              Midnight Void.
            </p>
          </div>
        </section>
      ) : (
        <div className="space-y-4">
          <div className="flex items-end justify-between">
            <div>
              <span className="text-xs font-semibold tracking-wider text-violet-400">CATEGORY</span>
              <h1 className="mt-0.5 text-2xl font-bold text-zinc-100 sm:text-3xl">{currentGenre}</h1>
            </div>
            <span className="text-xs text-zinc-400">총 {filteredNovels.length}작품</span>
          </div>

          <div className="flex items-center gap-6 border-b border-zinc-800">
            {CREATION_TYPES.map((t) => {
              const active = selectedType === t;
              return (
                <button
                  key={t}
                  onClick={() => setSelectedType(t)}
                  className={
                    "relative pb-3 text-sm font-bold transition " +
                    (active ? "text-white" : "text-zinc-500 hover:text-zinc-300")
                  }
                >
                  {t}
                  {active && (
                    <span className="absolute bottom-0 left-0 right-0 h-[2.5px] rounded-full bg-violet-500" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <section className="space-y-3">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-1.5">
            {POPULAR_TAGS.map((tag) => (
              <button
                key={tag}
                onClick={() => setSelectedTag(selectedTag === tag ? "" : tag)}
                className={
                  "rounded-lg border px-2.5 py-1 text-xs transition " +
                  (selectedTag === tag
                    ? "border-violet-500 bg-violet-500/20 text-violet-200"
                    : "border-zinc-800/80 bg-zinc-900/50 text-zinc-400 hover:border-zinc-700")
                }
              >
                #{tag}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="relative flex-1 sm:w-52">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="작품명, 작가, 원작 검색"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900/90 py-1.5 pl-8 pr-3 text-xs text-zinc-200 focus:border-violet-500 focus:outline-none"
              />
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "latest" | "popular")}
              className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-300"
            >
              <option value="latest">최신순</option>
              <option value="popular">조회수순</option>
            </select>
          </div>
        </div>
      </section>

      {loading ? (
        <div className="py-20 text-center text-sm text-zinc-500">서재를 불러오는 중...</div>
      ) : filteredNovels.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-800 py-20 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-zinc-600" />
          <p className="mt-3 text-sm text-zinc-400">
            {currentGenre === "전체"
              ? "등록된 작품이 없습니다."
              : `${currentGenre} · ${selectedType} 카테고리에 등록된 작품이 없습니다.`}
          </p>
          <p className="mt-1 text-xs text-zinc-500">우측 상단 새 작품 등록을 눌러 첫 작품을 올려보세요!</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {filteredNovels.map((novel) => (
            <Link key={novel.id} href={"/novels/" + novel.id} className="group block space-y-2.5">
              <div className="relative aspect-[2/3] w-full overflow-hidden rounded-xl border border-zinc-800/90 bg-zinc-900 shadow-lg transition duration-300 group-hover:-translate-y-1 group-hover:border-violet-500/50">
                {novel.cover_url ? (
                  <img src={novel.cover_url} alt={novel.title} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                ) : (
                  <div className={"flex h-full w-full flex-col justify-between bg-gradient-to-b " + defaultCoverGradient(novel.genre) + " p-4"}>
                    <span className="text-[10px] tracking-widest text-white/40">MIDNIGHT VOID</span>
                    <div>
                      <p className="font-serif text-base font-bold leading-snug text-zinc-100 line-clamp-3">{novel.title}</p>
                      <p className="mt-2 text-[11px] text-zinc-400">{(novel.author_name || novel.profiles?.nickname) || "작가"}</p>
                    </div>
                  </div>
                )}
                <div className="absolute left-2 top-2 flex items-center gap-1">
                  <span className={"rounded px-1.5 py-0.5 text-[10px] font-bold shadow " + genreBadgeColor(novel.genre)}>{novel.genre}</span>
                  <span className={"rounded px-1.5 py-0.5 text-[10px] font-bold shadow " + ((novel.work_type || "1차 창작") === "2차 창작" ? "bg-indigo-600/90 text-white" : "bg-zinc-900/85 text-zinc-200 border border-zinc-700/70")}>{(novel.work_type || "1차 창작") === "2차 창작" ? "2차" : "1차"}</span>
                  <span className="rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-medium text-zinc-200">{novel.work_type === "2차 창작" ? "2차" : "1차"}</span>
                </div>
                <span className="absolute bottom-2 right-2 flex items-center gap-1 rounded bg-black/65 px-1.5 py-0.5 text-[10px] text-zinc-200">
                  <Eye className="h-3 w-3" /> {novel.view_count || 0}
                </span>
              </div>
              <div className="space-y-1 px-0.5">
                <h3 className="text-sm font-bold text-zinc-100 group-hover:text-violet-300 transition line-clamp-1">{novel.title}</h3>
                <p className="text-xs text-zinc-400 line-clamp-1">{(novel.author_name || novel.profiles?.nickname) || "익명 작가"} · <span className="text-zinc-500">{novel.status}</span></p>
                {novel.tags && novel.tags.length > 0 && (
                  <p className="text-[11px] text-zinc-500 line-clamp-1">{novel.tags.slice(0, 3).map((t: string) => "#" + t).join(" ")}</p>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-sm text-zinc-500">로딩 중...</div>}>
      <NovelCatalog />
    </Suspense>
  );
}