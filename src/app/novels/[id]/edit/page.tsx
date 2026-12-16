'use client';

import { useEffect } from "react";
import { useState } from 'react';
import { useParams,  useRouter  } from "next/navigation";
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { ImagePlus, ShieldAlert } from 'lucide-react';

const GENRES = ['BL', '로맨스'] as const;
const WORK_TYPES = ['1차 창작', '2차 창작'] as const;

export default function EditNovelPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  useEffect(() => { if (!id) return; (async () => { const { data: n } = await supabase.from("novels").select("*").eq("id", id).single(); if (!n) return; if (n.title) setTitle(n.title); if (n.genre) setGenre(n.genre); setWorkType(n.work_type || n.creation_type || "1차 창작"); if (n.original_work) setOriginalWork(n.original_work); setDescription(n.description || n.synopsis || ""); setIsAdult(!!n.is_adult); if (n.cover_url) setCoverPreview(n.cover_url); })(); }, [id]);
  const [genre, setGenre] = useState<(typeof GENRES)[number]>('BL');
  const [workType, setWorkType] = useState<(typeof WORK_TYPES)[number]>('1차 창작');
  const [originalWork, setOriginalWork] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [isAdult, setIsAdult] = useState(false);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function handleCoverChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      alert('작품 제목을 입력해 주세요.');
      return;
    }

    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        alert('로그인 후 작품을 등록할 수 있습니다.');
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('nickname')
        .eq('id', user.id)
        .single();

      let coverUrl: string | null = null;
      if (coverFile) {
        const ext = coverFile.name.split('.').pop() || 'jpg';
        const filePath = `${user.id}/${Date.now()}.${ext}`;
        const { error: uploadErr } = await supabase.storage
          .from('covers')
          .upload(filePath, coverFile, { upsert: true });
        if (!uploadErr) {
          const { data: pub } = supabase.storage.from('covers').getPublicUrl(filePath);
          coverUrl = pub.publicUrl;
        }
      }

      const parsedTags = tagsInput
        .split(/[\s,]+/)
        .map((t) => t.replace(/^#/, '').trim())
        .filter(Boolean);

    const { data: prof } = await supabase.from("profiles").select("nickname").eq("id", user.id).maybeSingle();
    const { data: inserted, error } = await supabase
        .from('novels')
        .update({
                  title: title.trim(),
          description: description.trim(),
          genre,
          work_type: workType,
        creation_type: workType,
          original_work: workType === '2차 창작' ? originalWork.trim() || null : null,
          tags: parsedTags,
          cover_url: coverUrl,
          is_adult: isAdult,
                  }).eq("id", id)
        .select()
        .single();

      if (error) {
        alert('작품 등록 오류: ' + error.message);
        return;
      }

      router.push(`/novels/${inserted.id}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="mb-6 text-2xl font-bold text-zinc-100">작품 설정 수정</h1>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-3xl border border-zinc-800/90 bg-[#11131c]/90 p-6 sm:p-8"
      >
        {/* 작품 표지 이미지 */}
        <div>
          <label className="mb-2 block text-xs font-medium text-zinc-400">
            작품 표지 이미지 (권장 비율 2:3 / 미등록 시 기본 표지 자동 적용)
          </label>
          <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
            <label className="relative flex h-44 w-32 shrink-0 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-zinc-700 bg-zinc-950/70 text-zinc-500 transition hover:border-violet-500/60 hover:text-zinc-300">
              {coverPreview ? (
                <img src={coverPreview} alt="표지 미리보기" className="h-full w-full object-cover" />
              ) : (
                <>
                  <ImagePlus className="mb-1.5 h-6 w-6" />
                  <span className="text-xs">표지 선택</span>
                </>
              )}
              <input type="file" accept="image/*" onChange={handleCoverChange} className="hidden" />
            </label>
            <ul className="space-y-1.5 text-xs leading-relaxed text-zinc-400">
              <li>• JPG, PNG, WEBP 이미지를 지원합니다.</li>
              <li>• 직접 디자인한 북커버나 일러스트를 올리면 메인과 장르 시리즈 목록에 바로 노출됩니다.</li>
            </ul>
          </div>
        </div>

        {/* 장르 선택 */}
        <div>
          <label className="mb-2 block text-xs font-medium text-zinc-400">장르 선택</label>
          <div className="grid grid-cols-3 gap-3">
            {GENRES.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGenre(g)}
                className={`rounded-xl border py-2.5 text-sm font-semibold transition ${
                  genre === g
                    ? 'border-violet-500 bg-violet-600/20 text-white'
                    : 'border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        {/* 창작 구분 (1차 / 2차) */}
        <div>
          <label className="mb-2 block text-xs font-medium text-zinc-400">창작 구분</label>
          <div className="grid grid-cols-2 gap-3">
            {WORK_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setWorkType(type)}
                className={`rounded-xl border py-2.5 text-sm font-semibold transition ${
                  workType === type
                    ? 'border-indigo-500 bg-indigo-600/20 text-white'
                    : 'border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                }`}
              >
                {type === '1차 창작' ? '1차 창작 (오리지널)' : '2차 창작 (팬픽/패러디)'}
              </button>
            ))}
          </div>

          {workType === '2차 창작' && (
            <div className="mt-3">
              <label className="mb-1.5 block text-xs text-zinc-400">
                원작 / 기반 작품명 (선택)
              </label>
              <input
                type="text"
                value={originalWork}
                onChange={(e) => setOriginalWork(e.target.value)}
                placeholder="예: 원작 드라마/소설명 또는 커플링 표기"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950/70 px-4 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-indigo-500/60 focus:outline-none"
              />
            </div>
          )}
        </div>

        {/* 작품 제목 */}
        <div>
          <label className="mb-2 block text-xs font-medium text-zinc-400">작품 제목</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="예: 자정의 경계선 너머"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950/70 px-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-violet-500/60 focus:outline-none"
          />
        </div>

        {/* 작품 소개 */}
        <div>
          <label className="mb-2 block text-xs font-medium text-zinc-400">작품 소개 (시놉시스)</label>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="독자들이 표지를 눌렀을 때 보게 될 작품 설명을 적어주세요."
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950/70 px-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-violet-500/60 focus:outline-none"
          />
        </div>

        {/* 키워드 태그 */}
        <div>
          <label className="mb-2 block text-xs font-medium text-zinc-400">키워드 태그</label>
          <input
            type="text"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            placeholder="예: #현대물 #오피스 #후회공 #다정수"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950/70 px-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-violet-500/60 focus:outline-none"
          />
        </div>

        {/* 하단 성인 등급 + 버튼 */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <Link
            href="/"
            className="rounded-xl border border-zinc-800 bg-zinc-900 px-5 py-3 text-sm font-medium text-zinc-300 hover:bg-zinc-800"
          >
            취소
          </Link>

          <label className="flex flex-1 cursor-pointer items-center gap-3 rounded-xl border border-rose-500/30 bg-rose-950/20 px-4 py-2.5">
            <input
              type="checkbox"
              checked={isAdult}
              onChange={(e) => setIsAdult(e.target.checked)}
              className="h-4 w-4 rounded border-zinc-700 bg-zinc-900 accent-rose-600"
            />
            <div>
              <p className="flex items-center gap-1 text-xs font-bold text-rose-300">
                <ShieldAlert className="h-3.5 w-3.5" />
                <span>19세 미만 이용불가 (성인 작품)</span>
              </p>
              <p className="text-[11px] text-zinc-400">
                체크 시 성인 인증이 승인된 회원만 본문을 열람할 수 있습니다.
              </p>
            </div>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-50"
          >
            {loading ? '저장 중...' : '작품 생성하기'}
          </button>
        </div>
      </form>
    </div>
  );
}