'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { checkIsAdmin } from '@/lib/admin';
import { ShieldCheck, ShieldAlert, Search, ArrowLeft } from 'lucide-react';

export default function AdminPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    init();
  }, []);

  async function init() {
    const { data: { user } } = await supabase.auth.getUser();
    const ok = await checkIsAdmin(user?.email);
    if (!ok) {
      router.replace('/');
      return;
    }
    await fetchUsers();
    setLoading(false);
  }

  async function fetchUsers() {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      alert('회원 목록 조회 오류: ' + error.message);
    } else if (data) {
      setUsers(data);
    }
  }

  async function toggleAdult(targetUser: any) {
    setUpdatingId(targetUser.id);
    try {
      const nextVal = !targetUser.is_adult_verified;
      const { data, error } = await supabase
        .from('profiles')
        .update({ is_adult_verified: nextVal })
        .eq('id', targetUser.id)
        .select();

      if (error) {
        alert('변경 실패: ' + error.message);
      } else if (!data || data.length === 0) {
        alert('DB 업데이트 권한이 없거나 대상 회원을 찾을 수 없습니다.');
      } else {
        setUsers((prev) =>
          prev.map((u) => (u.id === targetUser.id ? { ...u, is_adult_verified: nextVal } : u))
        );
      }
    } finally {
      setUpdatingId(null);
    }
  }

  const filtered = users.filter((u) =>
    (u.nickname || '').toLowerCase().includes(search.toLowerCase()) ||
    (u.email || '').toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return <div className="py-24 text-center text-sm text-zinc-500">관리자 권한 확인 중...</div>;
  }

  const currentYear = new Date().getFullYear();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <p className="text-xs font-bold tracking-widest text-violet-400">ADMIN DASHBOARD</p>
          <h1 className="mt-1 text-2xl font-bold text-zinc-100">회원 · 성인 인증 관리</h1>
          <p className="mt-1 text-sm text-zinc-400">승인된 회원은 19세 미만 이용불가 작품 본문을 열람할 수 있습니다.</p>
        </div>
        <Link href="/" className="flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs text-zinc-300 hover:bg-zinc-800">
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>메인으로</span>
        </Link>
      </div>

      <div className="relative mb-6">
        <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="닉네임 또는 이메일 검색..."
          className="w-full rounded-xl border border-zinc-800 bg-zinc-900/80 pl-10 pr-4 py-2.5 text-sm text-zinc-100"
        />
      </div>

      <div className="space-y-3">
        {filtered.map((u) => {
          const age = u.birth_year ? currentYear - u.birth_year : null;
          return (
            <div key={u.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-800/90 bg-zinc-900/50 px-5 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-zinc-100">{u.nickname || '미설정'}</span>
                  <span className="rounded bg-zinc-800 px-2 py-0.5 text-[11px] text-zinc-400">일반회원</span>
                  {u.birth_year ? (
                    <span className={`rounded px-2 py-0.5 text-[11px] font-medium ${age !== null && age >= 19 ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'}`}>
                      {u.birth_year}년생 (만 {age}세)
                    </span>
                  ) : (
                    <span className="rounded bg-zinc-800/70 px-2 py-0.5 text-[11px] text-zinc-500">출생연도 미입력</span>
                  )}
                </div>
                <p className="mt-1 text-xs text-zinc-400">{u.email}</p>
              </div>

              <button
                onClick={() => toggleAdult(u)}
                disabled={updatingId === u.id}
                className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  u.is_adult_verified
                    ? 'bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-600/30'
                    : 'bg-rose-600 text-white hover:bg-rose-500'
                }`}
              >
                {u.is_adult_verified ? (
                  <>
                    <ShieldCheck className="h-4 w-4" />
                    <span>성인 인증 완료 (취소)</span>
                  </>
                ) : (
                  <>
                    <ShieldAlert className="h-4 w-4" />
                    <span>{updatingId === u.id ? '처리 중...' : '성인 인증 승인'}</span>
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}