'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { checkIsAdmin } from '@/lib/admin';
import {
  Megaphone,
  Pin,
  Plus,
  Trash2,
  X,
  ShieldCheck,
  Upload,
  Clock,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';

export default function NoticesPage() {
  const [previewForm, setPreviewForm] = useState(false);
  const [activeTab, setActiveTab] = useState<'notices' | 'adult'>('notices');
  const [notices, setNotices] = useState<any[]>([]);
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  // 공지 작성 상태
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [saving, setSaving] = useState(false);

  // 성인인증 신청 상태
  const [myRequests, setMyRequests] = useState<any[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [submittingReq, setSubmittingReq] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('tab') === 'adult') {
        setActiveTab('adult');
      }
    }
    init();
  }, []);

  async function init() {
    const { data: { user: u } } = await supabase.auth.getUser();
    setUser(u);
    if (u) {
      const adminOk = await checkIsAdmin(u.email);
      setIsAdmin(adminOk);
      const { data: p } = await supabase.from('profiles').select('*').eq('id', u.id).single();
      if (p) setProfile(p);
      await fetchMyRequests(u.id);
    }
    await fetchNotices();
    setLoading(false);
  }

  async function fetchNotices() {
    const { data } = await supabase
      .from('notices')
      .select('*')
      .order('is_pinned', { ascending: false })
      .order('created_at', { ascending: false });
    if (data) setNotices(data);
  }

  async function fetchMyRequests(uid: string) {
    const { data } = await supabase
      .from('adult_requests')
      .select('*')
      .eq('user_id', uid)
      .order('created_at', { ascending: false });
    if (data) setMyRequests(data);
  }

  async function handleCreateNotice(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setSaving(true);
    const { error } = await supabase.from('notices').insert({
      title: title.trim(),
      content: content.trim(),
      is_pinned: isPinned,
      author_email: user?.email,
    });
    if (error) {
      alert('공지 등록 오류: ' + error.message);
    } else {
      setTitle('');
      setContent('');
      setIsPinned(false);
      setShowModal(false);
      await fetchNotices();
    }
    setSaving(false);
  }

  async function togglePin(item: any) {
    await supabase.from('notices').update({ is_pinned: !item.is_pinned }).eq('id', item.id);
    await fetchNotices();
  }

  async function deleteNotice(id: string) {
    if (!confirm('이 공지사항을 삭제할까요?')) return;
    await supabase.from('notices').delete().eq('id', id);
    await fetchNotices();
  }

  async function handleAdultRequestSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    if (!file) {
      alert('생년월일과 이름 외 정보를 가린 신분증 이미지를 첨부해 주세요.');
      return;
    }
    if (!agreed) {
      alert('개인정보 수집·파기 및 허위 기재 책임 안내에 동의해 주세요.');
      return;
    }

    setSubmittingReq(true);
    try {
      const ext = file.name.split('.').pop() || 'jpg';
      const filePath = `${user.id}/${Date.now()}.${ext}`;

      const { error: uploadErr } = await supabase.storage
        .from('adult-verifications')
        .upload(filePath, file, { upsert: false });

      if (uploadErr) {
        alert('이미지 업로드 실패: ' + uploadErr.message);
        return;
      }

      const { error: insertErr } = await supabase.from('adult_requests').insert({
        user_id: user.id,
        email: user.email,
        nickname: profile?.nickname || '',
        birth_year: profile?.birth_year || null,
        image_path: filePath,
        status: 'pending',
      });

      if (insertErr) {
        alert('신청 접수 실패: ' + insertErr.message);
        return;
      }

      alert('성인인증 신청이 접수되었습니다. 관리자 확인 즉시 첨부 이미지는 영구 파기됩니다.');
      setFile(null);
      setAgreed(false);
      await fetchMyRequests(user.id);
    } finally {
      setSubmittingReq(false);
    }
  }

  const hasPending = myRequests.some((r) => r.status === 'pending');

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-widest text-violet-400">NOTICE & VERIFICATION</p>
          <h1 className="mt-1 text-2xl font-bold text-zinc-100">공지 · 성인인증 안내</h1>
        </div>
        {isAdmin && activeTab === 'notices' && (
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500"
          >
            <Plus className="h-4 w-4" />
            <span>새 공지 작성</span>
          </button>
        )}
      </div>

      {/* 하위 탭 전환 */}
      <div className="mb-8 flex gap-2 border-b border-zinc-800 pb-3">
        <button
          onClick={() => setActiveTab('notices')}
          className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === 'notices'
              ? 'bg-violet-600 text-white'
              : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Megaphone className="h-4 w-4" />
          <span>공지사항</span>
        </button>
        <button
          onClick={() => setActiveTab('adult')}
          className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === 'adult'
              ? 'bg-rose-600 text-white'
              : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <ShieldCheck className="h-4 w-4" />
          <span>성인인증 신청 (1:1 비밀)</span>
        </button>
      </div>

      {loading ? (
        <div className="py-20 text-center text-sm text-zinc-500">불러오는 중...</div>
      ) : activeTab === 'notices' ? (
        notices.length === 0 ? (
          <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/40 py-16 text-center text-sm text-zinc-500">
            등록된 공지사항이 없습니다.
          </div>
        ) : (
          <div className="space-y-4">
            {notices.map((item) => (
              <article
                key={item.id}
                className={`rounded-2xl border p-6 transition ${
                  item.is_pinned
                    ? 'border-violet-500/40 bg-violet-950/15'
                    : 'border-zinc-800/90 bg-zinc-900/50'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-2">
                    {item.is_pinned && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-violet-600/25 px-2 py-0.5 text-xs font-semibold text-violet-300">
                        <Pin className="h-3 w-3" /> 고정
                      </span>
                    )}
                    <h2 className="text-lg font-bold text-zinc-100">{item.title}</h2>
                  </div>
                  {isAdmin && (
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => togglePin(item)}
                        className="rounded-lg border border-zinc-700 px-2.5 py-1 text-xs text-zinc-300 hover:bg-zinc-800"
                      >
                        {item.is_pinned ? '고정 해제' : '상단 고정'}
                      </button>
                      <button
                        onClick={() => deleteNotice(item.id)}
                        className="rounded-lg p-1.5 text-zinc-400 hover:bg-rose-950/50 hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-zinc-300">
                  {item.content}
                </p>
                <p className="mt-4 text-xs text-zinc-500">
                  {new Date(item.created_at).toLocaleDateString('ko-KR')}
                </p>
              </article>
            ))}
          </div>
        )
      ) : (
        <div className="space-y-6">
          <div className="rounded-2xl border border-rose-500/30 bg-rose-950/15 p-6">
            <h2 className="flex items-center gap-2 text-base font-bold text-rose-200">
              <ShieldCheck className="h-5 w-5 text-rose-400" />
              <span>19세 미만 이용불가 열람을 위한 성인인증 안내</span>
            </h2>
            <ul className="mt-3 space-y-1.5 text-sm leading-relaxed text-zinc-300">
              <li>• 주민등록증, 운전면허증 또는 PASS 모바일 신분증 화면에서 <strong className="text-white">생년월일(연·월·일)과 성명만 남기고 사진·주소·주민등록번호 뒷자리를 모두 가린 이미지</strong>를 첨부해 주세요.</li>
              <li>• 신청 내역과 첨부 이미지는 <strong className="text-white">본인과 관리자 외에는 절대 열람할 수 없으며</strong>, 관리자가 생년월일을 확인하고 승인(또는 반려)하는 즉시 서버에서 <strong className="text-rose-300">영구 삭제</strong>됩니다.</li>
            </ul>
          </div>

          {!user ? (
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-10 text-center text-sm text-zinc-400">
              로그인 후 성인인증을 신청하실 수 있습니다. 우측 상단에서 먼저 로그인해 주세요.
            </div>
          ) : profile?.is_adult_verified ? (
            <div className="flex items-center gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-950/20 p-6 text-emerald-200">
              <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-400" />
              <div>
                <p className="font-bold">성인 인증이 완료된 계정입니다.</p>
                <p className="mt-0.5 text-xs text-emerald-300/80">19세 미만 이용불가 작품의 모든 회차를 제한 없이 열람하실 수 있습니다.</p>
              <button type="button" onClick={() => setPreviewForm(true)} className="mt-3 rounded-lg border border-emerald-500/40 bg-emerald-950/80 px-3 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-900/60">신청 화면 미리보기</button>
              </div>
            </div>
          ) : (
            <>
              {myRequests.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-sm font-bold text-zinc-300">내 성인인증 신청 내역</h3>
                  {myRequests.map((req) => (
                    <div
                      key={req.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900/70 px-4 py-3.5 text-sm"
                    >
                      <div>
                        <span className="text-xs text-zinc-400">
                          신청일: {new Date(req.created_at).toLocaleString('ko-KR')}
                        </span>
                        {req.status === 'rejected' && req.reject_reason && (
                          <p className="mt-1 text-xs text-rose-400">반려 사유: {req.reject_reason}</p>
                        )}
                      </div>
                      <div>
                        {req.status === 'pending' && (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-300">
                            <Clock className="h-3.5 w-3.5" /> 관리자 확인 대기중
                          </span>
                        )}
                        {req.status === 'approved' && (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5" /> 승인 완료
                          </span>
                        )}
                        {req.status === 'rejected' && (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-300">
                            <AlertCircle className="h-3.5 w-3.5" /> 반려됨 (재신청 가능)
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {!hasPending && (
                <form
                  onSubmit={handleAdultRequestSubmit}
                  className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6"
                >
                  <h3 className="text-base font-bold text-zinc-100">성인인증 신청서 제출</h3>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                      가림 처리된 신분증 이미지 (JPG, PNG, WEBP)
                    </label>
                    <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-700 bg-zinc-950/60 p-6 text-center hover:border-rose-500/50">
                      <Upload className="h-6 w-6 text-zinc-400" />
                      <span className="text-sm text-zinc-300">
                        {file ? file.name : '클릭하여 가림 신분증 이미지 선택'}
                      </span>
                      <span className="text-xs text-zinc-500">주민번호 뒷자리·사진·주소 가림 필수</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => setFile(e.target.files?.[0] || null)}
                      />
                    </label>
                  </div>

                  <label className="flex items-start gap-2.5 text-xs text-zinc-300">
                    <input
                      type="checkbox"
                      checked={agreed}
                      onChange={(e) => setAgreed(e.target.checked)}
                      className="mt-0.5 rounded border-zinc-700 bg-zinc-900"
                    />
                    <span>
                      성인 여부 확인 목적의 이미지 임시 제출 및 확인 즉시 영구 파기에 동의하며, 타인 신분증 도용이나 위조 시 계정 영구 정지 및 법적 책임이 따름을 확인합니다.
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={submittingReq}
                    className="w-full rounded-xl bg-rose-600 py-3 text-sm font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
                  >
                    {submittingReq ? '안전하게 업로드 중...' : '성인인증 신청 제출하기'}
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-lg rounded-2xl border border-zinc-800 bg-[#11131c] p-6">
            <button onClick={() => setShowModal(false)} className="absolute right-4 top-4 text-zinc-500 hover:text-zinc-300">
              <X className="h-5 w-5" />
            </button>
            <h2 className="text-lg font-bold text-zinc-100">새 공지사항 작성</h2>
            <form onSubmit={handleCreateNotice} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">제목</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="공지 제목을 입력하세요"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-zinc-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">내용</label>
                <textarea
                  required
                  rows={6}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="공지 내용을 입력하세요"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-zinc-100"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-zinc-300">
                <input
                  type="checkbox"
                  checked={isPinned}
                  onChange={(e) => setIsPinned(e.target.checked)}
                />
                <span>목록 최상단에 고정하기</span>
              </label>
              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-xl bg-violet-600 py-2.5 text-sm font-semibold text-white hover:bg-violet-500"
              >
                {saving ? '등록 중...' : '공지 등록하기'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}