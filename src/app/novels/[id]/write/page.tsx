'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function WriteEpisodePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [epNumber, setEpNumber] = useState<number>(1);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [authorNote, setAuthorNote] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!id) return;
    supabase.from('episodes').select('episode_number').eq('novel_id', id).order('episode_number', { ascending: false }).limit(1).then(({ data }) => {
      if (data && data.length > 0) setEpNumber(data[0].episode_number + 1);
    });
  }, [id]);

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const { data, error } = await supabase.from('episodes').insert({ novel_id: id, episode_number: epNumber, title: title.trim(), content, author_note: authorNote.trim() }).select().single();
    if (!error && data) {
      await supabase.from('novels').update({ updated_at: new Date().toISOString() }).eq('id', id);
      router.push(`/novels/${id}/episodes/${data.id}`);
    } else alert('회차 업로드 실패: ' + error?.message);
    setLoading(false);
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-bold text-zinc-100">새 회차 연재하기</h1>
      <form onSubmit={handlePublish} className="mt-6 space-y-5 rounded-2xl border border-zinc-800 bg-[#10121b] p-6">
        <div className="grid grid-cols-4 gap-3">
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">회차 번호</label>
            <input type="number" required min={1} value={epNumber} onChange={(e) => setEpNumber(Number(e.target.value))} className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-zinc-100" />
          </div>
          <div className="col-span-3">
            <label className="block text-xs text-zinc-400 mb-1.5">소제목</label>
            <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="예: 1. 젖은 구두와 새벽 두 시" className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-sm text-zinc-100" />
          </div>
        </div>
        <div>
          <div className="flex justify-between items-center mb-1.5">
            <label className="text-xs text-zinc-400">본문 작성</label>
            <span className="text-xs text-zinc-500">공백 포함 {content.length.toLocaleString()}자</span>
          </div>
          <textarea required rows={18} value={content} onChange={(e) => setContent(e.target.value)} placeholder="이곳에 이야기를 적어주세요..." className="w-full rounded-xl border border-zinc-800 bg-[#0b0c12] p-5 text-[15px] leading-8 text-zinc-100" />
        </div>
        <div>
          <label className="block text-xs text-zinc-400 mb-1.5">작가의 말 (선택)</label>
          <textarea rows={2} value={authorNote} onChange={(e) => setAuthorNote(e.target.value)} className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-sm text-zinc-200" />
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={() => router.back()} className="rounded-xl border border-zinc-700 px-5 py-2.5 text-sm text-zinc-300">취소</button>
          <button type="submit" disabled={loading} className="rounded-xl bg-violet-600 px-6 py-2.5 text-sm font-semibold text-white">{loading ? '발행 중...' : '회차 발행하기'}</button>
        </div>
      </form>
    </div>
  );
}
