'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { checkIsAdmin } from '@/lib/admin';
import {
  ShieldCheck,
  ShieldAlert,
  Search,
  ArrowLeft,
  Eye,
  XCircle,
  CheckCircle2,
  X,
} from 'lucide-react';

export default function AdminPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewReq, setPreviewReq] = useState<any | null>(null);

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
    await Promise.all([fetchUsers(), fetchRequests()]);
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

  async function fetchRequests() {
    const { data } = await supabase
      .from('adult_requests')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: true });
    if (data) setRequests(data);
  }

  async function openVerificationImage(req: any) {
    if (!req.image_path) {
      alert('첨부된 이미지 경로가 없습니다.');
      return;
    }
    const { data, error } = await supabase.storage
      .from('adult-verifications')
      .createSignedUrl(req.image_path, 300);

    if (error || !data?.signedUrl) {
      alert('이미지 불러오기 실패: ' + (error?.message || '파일 없음'));
      return;
    }
    setPreviewReq(req);
    setPreviewUrl(data.signedUrl);
  }

  async function handleApproveRequest(req: any) {
    setUpdatingId(req.user_id);
    try {
      const { error: profErr } = await supabase
        .from('profiles')
        .update({ is_adult_verified: true })
        .eq('id', req.user_id);

      if (profErr) {
        alert('회원 승인 실패: ' + profErr.message);
        return;
      }

      await supabase
        .from('adult_requests')
        .update({ status: 'approved', image_path: null })
        .eq('id', req.id);

      if (req.image_path) {
        await supabase.storage.from('adult-verifications').remove([req.image_path]);
      }

      setPreviewUrl(null);
      setPreviewReq(null);
      await Promise.all([fetchUsers(), fetchRequests()]);
      alert('성인 인증이 승인되었으며, 제출된 신분증 이미지는 서버에서 즉시 영구 삭제되었습니다.');
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleRejectRequest(req: any) {
    const reason = prompt('반려 사유를 입력해 주세요 (예: 생년월일이 가려져 확인이 어렵습니다).');
    if (reason === null) return;
    setUpdatingId(req.user_id);
    try {
      await supabase
        .from('adult_requests')
        .update({
          status: 'rejected',
          reject_reason: reason.trim() || '신분증 확인 불가로 재제출이 필요합니다.',
          image_path: null,
        })
        .eq('id', req.id);

      if (req.image_path) {
        await supabase.storage.from('adult-verifications').remove([req.image_path]);
      }

      setPreviewUrl(null);
      setPreviewReq(null);
      await fetchRequests();
      alert('반려 처리되었으며, 제출된 이미지는 서버에서 즉시 영구 삭제되었습니다.');
    } finally {
      setUpdatingId(null);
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
          <p className="mt-1 text-sm text-zinc-400">신청된 신분증 확인 후 승인하면 이미지는 즉시 파기됩니다.</p>
        </div>
        <Link href="/" className="flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs text-zinc-300 hover:bg-zinc-800">
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>메인으로</span>
        </Link>
      </div>

      {/* 성인인증 신청 대기 목록 */}
      {requests.length > 0 && (
        <section className="mb-8 rounded-2xl border border-rose-500/40 bg-rose-950/15 p-5">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-rose-300">
            <ShieldAlert className="h-4 w-4" />
            <span>성인인증 신청 대기 ({requests.length}건)</span>
          </h2>
          <div className="space-y-2.5">
            {requests.map((req) => (
              <div
                key={req.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900/90 px-4 py-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-zinc-100">{req.nickname || '닉네임 미설정'}</span>
                    {req.birth_year && (
                      <span className="rounded bg-zinc-800 px-2 py-0.5 text-[11px] text-zinc-300">
                        입력 출생연도: {req.birth_year}년
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    {req.email} · {new Date(req.created_at).toLocaleString('ko-KR')}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => openVerificationImage(req)}
                    className="flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-700"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>신분증 확인</span>
                  </button>
                  <button
                    onClick={() => handleApproveRequest(req)}
                    disabled={updatingId === req.user_id}
                    className="flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>승인+이미지파기</span>
                  </button>
                  <button
                    onClick={() => handleRejectRequest(req)}
                    disabled={updatingId === req.user_id}
                    className="flex items-center gap-1 rounded-lg bg-rose-600/80 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    <span>반려</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 전체 회원 목록 */}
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
                    <span>{updatingId === u.id ? '처리 중...' : '수동 성인 인증 승인'}</span>
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* 신분증 미리보기 모달 */}
      {previewUrl && previewReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-lg rounded-2xl border border-zinc-800 bg-[#11131c] p-5">
            <button
              onClick={() => {
                setPreviewUrl(null);
                setPreviewReq(null);
              }}
              className="absolute right-4 top-4 text-zinc-400 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-base font-bold text-zinc-100">
              {previewReq.nickname || previewReq.email} 님 제출 신분증 확인
            </h3>
            <p className="mt-1 text-xs text-zinc-400">
              가입 시 입력 출생연도: <strong className="text-zinc-200">{previewReq.birth_year || '미입력'}년</strong>
            </p>
            <div className="mt-4 max-h-[60vh] overflow-auto rounded-xl border border-zinc-800 bg-black p-2">
              <img src={previewUrl} alt="성인인증 제출 이미지" className="mx-auto max-h-[55vh] rounded object-contain" />
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => handleRejectRequest(previewReq)}
                className="rounded-xl bg-rose-600/80 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
              >
                반려 + 이미지 파기
              </button>
              <button
                onClick={() => handleApproveRequest(previewReq)}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                성인 승인 + 이미지 즉시 파기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}