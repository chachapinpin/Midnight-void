"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { checkIsAdmin } from "@/lib/admin";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type Notice = {
  id: string;
  title: string;
  created_at: string;
};

export default function PinnedNoticeBanner() {
  const [pinnedNotices, setPinnedNotices] = useState<Notice[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      checkIsAdmin(data.user?.email).then(setIsAdmin);
    });

    supabase
      .from("notices")
      .select("id, title, created_at")
      .eq("is_pinned", true)
      .order("created_at", { ascending: false })
      .limit(3)
      .then(({ data }) => {
        if (data) setPinnedNotices(data);
      });
  }, []);

  if (pinnedNotices.length === 0 && !isAdmin) return null;

  return (
    <div className="mb-5 space-y-2">
      {pinnedNotices.map((notice) => (
        <Link
          key={notice.id}
          href="/notices"
          className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-purple-950/30 border border-purple-500/35 hover:border-purple-400/60 hover:bg-purple-950/45 transition group"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="shrink-0 px-2 py-0.5 text-[11px] font-bold tracking-wider rounded bg-purple-600 text-white">
              NOTICE
            </span>
            <span className="text-sm font-medium text-zinc-100 group-hover:text-purple-200 truncate">
              {notice.title}
            </span>
          </div>
          <span className="shrink-0 text-xs text-purple-300/80 group-hover:translate-x-0.5 transition">
            전체 공지 &rarr;
          </span>
        </Link>
      ))}

      {pinnedNotices.length === 0 && isAdmin && (
        <Link
          href="/notices"
          className="flex items-center justify-between px-4 py-2.5 rounded-xl border border-dashed border-purple-500/40 text-xs text-purple-300 hover:bg-purple-950/20 transition"
        >
          <span>📌 등록된 상단 고정 공지가 없습니다. 클릭해서 첫 공지를 작성해 보세요.</span>
          <span>공지 작성 &rarr;</span>
        </Link>
      )}
    </div>
  );
}
