'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { ImagePlus } from 'lucide-react';

export default function NewNovelPage() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [isAdult, setIsAdult] = useState(false);
  const [genre, setGenre] = useState<'BL' | 'GL' | '로맨스'>('BL');
  const [synopsis, setSynopsis] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [loading, setLoading] = useState(false);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCoverFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      alert('먼저 로그인해 주세요.');
      setLoading(false);
      return;
    }

    const { data: profile } = await supabase.from('profiles').select('id').eq('id', user.id).single();
    if (!profile) {
      await supabase.from('profiles').insert({ id: user.id, nickname: user.email?.split('@')[0] || '작가' });
    }

    let uploadedCoverUrl = '';
    if (coverFile) {
      const ext = coverFile.name.split('.').pop();
      const filePath = `${user.id}/${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage.from('covers').upload(filePath, coverFile);
      if (!uploadError) {
        const { data: publicData } = supabase.storage.from('covers').getPublicUrl(filePath);
        uploadedCoverUrl = publicData.publicUrl;
      }
    }

    const tags = tagInput.split(/[,\s#]+/).map((t) => t.trim()).filter(Boolean);
    const { data, error } = await supabase
      .from('novels')
      .insert({
        author_id: user.id,
        is_adult: isAdult,
        title: title.trim(),
        genre,
        synopsis: synopsis.trim(),
        cover_url: uploadedCoverUrl || null,
        tags,
      })
      .select()
      .single();

    setLoading(false);
    if (error) alert('작품 등록 오류: ' + error.message);
    else if (data) router.push(`/novels/${data.id}`);
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold text-zinc-100">새 작품 등록</h1>
      <form onSubmit={handleSubmit} className="mt-6 space-y-5 rounded-2xl border border-zinc-800 bg-[#10121b] p-6">
        {/* 표지 이미지 업로드 */}
        <div>
          <label className="block text-xs text-zinc-400 mb-2">작품 표지 이미지 (권장 비율 2:3 / 미등록 시 기본 표지 자동 적용)</label>
          <div className="flex items-center gap-5">
            <label className="flex h-44 w-32 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed border-zinc-700 bg-zinc-900/80 hover:border-violet-500 transition">
              {previewUrl ? (
                <img src={previewUrl} alt="표지 미리보기" className="h-full w-full object-cover" />
              ) : (
                <div className="flex flex-col items-center text-zinc-500">
                  <ImagePlus className="h-6 w-6 mb-1.5" />
                  <span className="text-[11px]">표지 선택</span>
                </div>
              )}
              <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
            </label>
            <div className="text-xs text-zinc-400 space-y-1">
              <p>• JPG, PNG, WEBP 이미지를 지원합니다.</p>
              <p>• 직접 디자인한 북커버나 일러스트를 올리면 메인과 장르 시리즈 목록에 바로 노출됩니다.</p>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs text-zinc-400 mb-2">장르 선택</label>
          <div className="grid grid-cols-3 gap-2.5">
            {(['BL', 'GL', '로맨스'] as const).map((g) => (
              <button type="button" key={g} onClick={() => setGenre(g)} className={`rounded-xl border py-2.5 text-sm font-semibold ${genre === g ? 'border-violet-500 bg-violet-600/20 text-violet-200' : 'border-zinc-800 bg-zinc-900 text-zinc-400'}`}>{g}</button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs text-zinc-400 mb-1.5">작품 제목</label>
          <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="예: 자정의 경계선 너머" className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-sm text-zinc-100" />
        </div>

        <div>
          <label className="block text-xs text-zinc-400 mb-1.5">작품 소개 (시놉시스)</label>
          <textarea rows={5} value={synopsis} onChange={(e) => setSynopsis(e.target.value)} placeholder="독자들이 표지를 눌렀을 때 보게 될 작품 설명을 적어주세요." className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm text-zinc-100" />
        </div>

        <div>
          <label className="block text-xs text-zinc-400 mb-1.5">키워드 태그</label>
          <input type="text" value={tagInput} onChange={(e) => setTagInput(e.target.value)} placeholder="예: #현대물 #오피스 #후회공 #다정수" className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-sm text-zinc-100" />
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={() => router.back()} className="rounded-xl border border-zinc-700 px-5 py-2.5 text-sm text-zinc-300">취소</button>
          <label className="flex items-center gap-2.5 p-3.5 rounded-xl bg-red-950/20 border border-red-900/40 cursor-pointer">
            <input
              type="checkbox"
              checked={isAdult}
              onChange={(e) => setIsAdult(e.target.checked)}
              className="w-4 h-4 accent-red-600"
            />
            <div>
              <span className="text-sm font-semibold text-red-400">19세 미만 이용불가 (성인 작품)</span>
              <p className="text-xs text-zinc-400">체크 시 성인 인증이 승인된 회원만 본문을 열람할 수 있습니다.</p>
            </div>
          </label>
          <button type="submit" disabled={loading} className="rounded-xl bg-violet-600 px-6 py-2.5 text-sm font-semibold text-white">{loading ? '등록 중...' : '작품 생성하기'}</button>
        </div>
      </form>
    </div>
  );
}
