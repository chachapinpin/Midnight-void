"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const ADMIN_EMAIL = "chachaping1021@gmail.com";

type Notice = {
  id: string;
  title: string;
  content: string;
  is_pinned: boolean;
  created_at: string;
};

export default function NoticesPage() {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [isPinned, setIsPinned] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  const fetchNotices = async () => {
    const { data } = await supabase
      .from("notices")
      .select("*")
      .order("is_pinned", { ascending: false })
      .order("created_at", { ascending: false });
    if (data) {
      setNotices(data);
      if (data.length > 0 && !openId) setOpenId(data[0].id);
    }
    setLoading(false);
  };

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setIsAdmin(data.user?.email === ADMIN_EMAIL);
    });
    fetchNotices();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setSubmitting(true);
    const { error } = await supabase.from("notices").insert([
      { title: title.trim(), content: content.trim(), is_pinned: isPinned },
    ]);
    setSubmitting(false);
    if (error) {
      alert("공지 등록 중 오류가 발생했습니다: " + error.message);
      return;
    }
    setTitle("");
    setContent("");
    setIsPinned(true);
    setShowForm(false);
    fetchNotices();
  };

  const togglePin = async (notice: Notice) => {
    await supabase
      .from("notices")
      .update({ is_pinned: !notice.is_pinned })
      .eq("id", notice.id);
    fetchNotices();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("이 공지를 삭제하시겠습니까?")) return;
    await supabase.from("notices").delete().eq("id", id);
    fetchNotices();
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100">
      <header className="border-b border-zinc-800/80 bg-[#09090b]/90 backdrop-blur sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href="/" className="font-bold tracking-wider text-white">
              MIDNIGHT VOID
            </Link>
            <nav className="flex items-center gap-4 text-sm text-zinc-400">
              <Link href="/" className="hover:text-white transition">홈</Link>
              <Link href="/?genre=BL" className="hover:text-white transition">BL</Link>
              <Link href="/?genre=GL" className="hover:text-white transition">GL</Link>
              <Link href="/?genre=로맨스" className="hover:text-white transition">로맨스</Link>
              <Link href="/notices" className="text-purple-400 font-semibold">공지</Link>
            </nav>
          </div>
          <Link
            href="/"
            className="text-xs px-3 py-1.5 rounded-lg border border-zinc-700 text-zinc-300 hover:bg-zinc-800 transition"
          >
            메인으로 돌아가기
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-10">
        <div className="flex items-center justify-between mb-6">
          <div>
            <span className="text-xs font-semibold tracking-widest text-purple-400 uppercase">
              NOTICE BOARD
            </span>
            <h1 className="text-2xl font-bold text-white mt-1">공지사항</h1>
          </div>
          {isAdmin && (
            <button
              onClick={() => setShowForm(!showForm)}
              className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-sm font-medium transition"
            >
              {showForm ? "작성 닫기" : "+ 새 공지 작성"}
            </button>
          )}
        </div>

        {isAdmin && showForm && (
          <form
            onSubmit={handleCreate}
            className="mb-8 p-5 rounded-2xl bg-zinc-900/90 border border-purple-500/40 space-y-4"
          >
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5">공지 제목</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="예: [안내] Midnight Void 이용 규칙 및 연재 안내"
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white focus:outline-none focus:border-purple-500"
                required
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5">공지 내용</label>
              <textarea
                rows={6}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="독자들에게 안내할 공지 내용을 입력해 주세요."
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white focus:outline-none focus:border-purple-500 whitespace-pre-wrap"
                required
              />
            </div>
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPinned}
                  onChange={(e) => setIsPinned(e.target.checked)}
                  className="accent-purple-600 w-4 h-4"
                />
                메인 페이지 작품 목록 최상단에 고정 노출
              </label>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-semibold disabled:opacity-50"
              >
                {submitting ? "등록 중..." : "공지 등록하기"}
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="text-center py-16 text-zinc-500 text-sm">공지사항을 불러오는 중...</div>
        ) : notices.length === 0 ? (
          <div className="text-center py-16 rounded-2xl border border-dashed border-zinc-800 text-zinc-500 text-sm">
            등록된 공지사항이 없습니다.
          </div>
        ) : (
          <div className="space-y-3">
            {notices.map((notice) => {
              const isOpen = openId === notice.id;
              return (
                <div
                  key={notice.id}
                  className={`rounded-2xl border transition ${
                    notice.is_pinned
                      ? "bg-purple-950/20 border-purple-500/40"
                      : "bg-zinc-900/60 border-zinc-800"
                  }`}
                >
                  <div
                    onClick={() => setOpenId(isOpen ? null : notice.id)}
                    className="p-4 sm:p-5 flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {notice.is_pinned && (
                        <span className="shrink-0 px-2 py-0.5 text-[11px] font-bold rounded-md bg-purple-600/30 text-purple-300 border border-purple-500/40">
                          고정 공지
                        </span>
                      )}
                      <h2 className="font-semibold text-zinc-100 truncate">{notice.title}</h2>
                    </div>
                    <span className="shrink-0 text-xs text-zinc-500">
                      {new Date(notice.created_at).toLocaleDateString("ko-KR")}
                    </span>
                  </div>

                  {isOpen && (
                    <div className="px-4 sm:px-5 pb-5 pt-2 border-t border-zinc-800/80">
                      <p className="text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap">
                        {notice.content}
                      </p>
                      {isAdmin && (
                        <div className="mt-4 pt-3 border-t border-zinc-800/60 flex justify-end gap-2">
                          <button
                            onClick={() => togglePin(notice)}
                            className="px-3 py-1.5 rounded-lg text-xs border border-zinc-700 text-zinc-300 hover:bg-zinc-800"
                          >
                            {notice.is_pinned ? "상단 고정 해제" : "상단 고정하기"}
                          </button>
                          <button
                            onClick={() => handleDelete(notice.id)}
                            className="px-3 py-1.5 rounded-lg text-xs border border-red-900/60 text-red-400 hover:bg-red-950/40"
                          >
                            삭제
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
