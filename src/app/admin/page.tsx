"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@supabase/supabase-js";
import { checkIsAdmin } from "@/lib/admin";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type Member = {
  id: string;
  email: string;
  nickname: string;
  created_at: string;
  is_adult: boolean;
};

export default function AdminPage() {
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadMembers = async () => {
    setLoading(true);
    const [{ data: profiles }, { data: adultRows }] = await Promise.all([
      supabase.from("profiles").select("*").order("created_at", { ascending: false }),
      supabase.from("adult_users").select("user_id"),
    ]);

    const adultSet = new Set((adultRows || []).map((r) => r.user_id));
    const list: Member[] = (profiles || []).map((p) => ({
      id: p.id,
      email: p.email || "",
      nickname: p.nickname || "-",
      created_at: p.created_at,
      is_adult: adultSet.has(p.id),
    }));
    setMembers(list);
    setLoading(false);
  };

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      const ok = await checkIsAdmin(data.user?.email);
      setAuthorized(ok);
      if (ok) loadMembers();
    });
  }, []);

  const toggleAdult = async (member: Member) => {
    setBusyId(member.id);
    if (member.is_adult) {
      const { error } = await supabase.from("adult_users").delete().eq("user_id", member.id);
      if (error) alert("해제 오류: " + error.message);
    } else {
      const { error } = await supabase
        .from("adult_users")
        .insert([{ user_id: member.id, email: member.email }]);
      if (error) alert("승인 오류: " + error.message);
    }
    await loadMembers();
    setBusyId(null);
  };

  if (authorized === null) {
    return (
      <div className="min-h-screen bg-[#09090b] text-zinc-400 flex items-center justify-center text-sm">
        권한을 확인하는 중...
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="min-h-screen bg-[#09090b] text-zinc-100 flex items-center justify-center px-4">
        <div className="max-w-md w-full p-7 rounded-2xl bg-zinc-900 border border-zinc-800 text-center space-y-4">
          <h2 className="text-lg font-bold text-white">관리자 전용 페이지입니다</h2>
          <p className="text-sm text-zinc-400">접근 권한이 없습니다.</p>
          <Link href="/" className="inline-block px-4 py-2 rounded-xl bg-purple-600 text-sm text-white">
            홈으로 돌아가기
          </Link>
        </div>
      </div>
    );
  }

  const filtered = members.filter(
    (m) =>
      m.email.toLowerCase().includes(search.toLowerCase()) ||
      m.nickname.toLowerCase().includes(search.toLowerCase())
  );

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
              <Link href="/notices" className="hover:text-white transition">공지</Link>
              <Link href="/admin" className="text-purple-400 font-semibold">회원관리</Link>
            </nav>
          </div>
          <Link
            href="/"
            className="text-xs px-3 py-1.5 rounded-lg border border-zinc-700 text-zinc-300 hover:bg-zinc-800 transition"
          >
            메인으로
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <span className="text-xs font-semibold tracking-widest text-purple-400 uppercase">
              ADMIN DASHBOARD
            </span>
            <h1 className="text-2xl font-bold text-white mt-1">회원 · 성인 인증 관리</h1>
            <p className="text-xs text-zinc-400 mt-1">
              승인된 회원은 19세 미만 이용불가 작품 본문을 열람할 수 있습니다.
            </p>
          </div>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="닉네임 또는 이메일 검색..."
            className="px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white focus:outline-none focus:border-purple-500 w-full sm:w-64"
          />
        </div>

        {loading ? (
          <div className="text-center py-16 text-zinc-500 text-sm">회원 목록을 불러오는 중...</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 rounded-2xl border border-dashed border-zinc-800 text-zinc-500 text-sm">
            일치하는 회원이 없습니다.
          </div>
        ) : (
          <div className="space-y-2.5">
            {filtered.map((m) => (
              <div
                key={m.id}
                className="p-4 rounded-2xl bg-zinc-900/70 border border-zinc-800 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-zinc-100 truncate">{m.nickname}</span>
                    {m.is_adult ? (
                      <span className="px-2 py-0.5 text-[11px] font-bold rounded bg-red-600/20 text-red-400 border border-red-500/40">
                        19+ 인증완료
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 text-[11px] rounded bg-zinc-800 text-zinc-400">
                        일반회원
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-400 truncate mt-0.5">{m.email}</p>
                </div>

                <button
                  onClick={() => toggleAdult(m)}
                  disabled={busyId === m.id}
                  className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-semibold transition disabled:opacity-50 ${
                    m.is_adult
                      ? "border border-zinc-700 text-zinc-300 hover:bg-zinc-800"
                      : "bg-red-600 hover:bg-red-500 text-white"
                  }`}
                >
                  {busyId === m.id
                    ? "처리 중..."
                    : m.is_adult
                    ? "인증 취소"
                    : "성인 인증 승인"}
                </button>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
