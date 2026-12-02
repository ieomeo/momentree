import { timeLetterAPI } from '../services/api';
import { gardenHint } from '../components/GardenMood';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import styled from '@emotion/styled';
import CrisisModal from '../components/CrisisModal';
import { Button, ErrorText, Field, Input, Select, Textarea } from '../components/ui';
import { useMe } from '../hooks/useMe';
import { postAPI } from '../services/api';
import { countCrisisKeywords } from '../services/crisis';
import { errorMessage } from '../services/format';
import { load, save } from '../services/storage';
import { ALL_CATEGORIES, CATEGORIES, NOTICE_CATEGORY } from '../types';
import type { Category, PostView } from '../types';
import { color } from '../styles/theme';

interface WriteForm {
  category: Category | '시간 봉투' | '';
  title: string;
  content: string;
}

const DRAFT_KEY = 'momentree-draft';
const EMPTY_FORM: WriteForm = { category: '', title: '', content: '' };

const Wrap = styled.form`
  max-width: 720px;
  margin: 0 auto;
`;

const Guide = styled.p`
  background: ${color.greenSoft};
  border-radius: 10px;
  padding: 0.8rem 1rem;
  margin-bottom: 1rem;
`;

const Actions = styled.div`
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 0.6rem;
  flex-wrap: wrap;
`;

export default function WritePage() {
  const { id } = useParams();
  const { data: me } = useMe();
  const post = useQuery({ queryKey: ['post', id], queryFn: () => postAPI.get(id!), enabled: !!id });
  if (!me) return <p>계정을 확인하는 중이에요.</p>;
  if (!id) return <DraftShelf key={me.id} userId={me.id} />;
  if (post.isPending) return <p>글을 불러오는 중이에요.</p>;
  if (post.isError) return <p>{errorMessage(post.error)}</p>;
  if (post.data.authorId !== me?.id) return <p>자신이 쓴 글만 수정할 수 있어요.</p>;
  return <PostForm key={`${me.id}:${id}`} userId={me.id} existing={post.data} />;
}

const LetterField = styled(Field)`
  margin-block: 1.25rem;
  display: grid;
  gap: .65rem;
  > label { display: grid; gap: .6rem; }
  > p { margin: 0; line-height: 1.6; }
`;
const LetterSelect = styled(Select)`
  appearance: none;
  padding-inline-end: 3rem;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='m4 6 4 4 4-4' fill='none' stroke='%2374523c' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-size: 1rem;
  background-position: right 1.1rem center;
  @media (forced-colors: active) { appearance: auto; background-image: none; }
`;

const DraftSelect = styled.select`
  font: inherit; color: inherit; background: #f8f5eb;
  border: 1px solid #d8decb; border-radius: 10px;
  padding: .45rem .7rem; max-width: min(65vw, 18rem);
  &:focus-visible { outline: 2px solid #738359; outline-offset: 2px; }
`;

function DraftShelf({ userId }: { userId: string }) {
  const [slot, setSlot] = useState(0);
  const [, refresh] = useState(0);
  const slots = Array.from({ length: 8 }, (_, i) => i);
  const drafts = slots.map(i => load<WriteForm | null>(`${DRAFT_KEY}:${userId}:${i ? `new-${i}` : 'new'}`, null));
  return <>
    <div style={{display:'flex',flexWrap:'wrap',alignItems:'center',gap:'.75rem',maxWidth:720,margin:'0 auto 1rem'}}>
      <label>임시글 보관함 <DraftSelect value={slot} onChange={e=>setSlot(Number(e.target.value))}>
        {slots.map(i=><option key={i} value={i}>{i+1}. {drafts[i]?.title?.trim().slice(0,40) || drafts[i]?.content?.trim().slice(0,28) || (drafts[i] ? '제목 없는 초안' : '빈 칸')}</option>)}
      </DraftSelect></label>
      <Button type="button" $variant="sand" disabled={drafts.every(Boolean)} onClick={()=>setSlot(drafts.findIndex(d=>!d))}>빈 초안 열기</Button>
    </div>
    <PostForm key={slot} userId={userId} slot={slot} onDiscard={()=>refresh(n=>n+1)} />
  </>;
}

function PostForm({ existing, userId, slot = 0, onDiscard }: { existing?: PostView; userId: string; slot?: number; onDiscard?: () => void }) {
  const key = `${DRAFT_KEY}:${userId}:${existing?.id ?? (slot ? `new-${slot}` : "new")}`;
  const [restored, setRestored] = useState(() => load<WriteForm | null>(key, null));
  const base: WriteForm = existing ? { category: existing.category, title: existing.title, content: existing.content } : EMPTY_FORM;
  const [draftStatus, setDraftStatus] = useState("");
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: me } = useMe();
  const isAdmin = me?.role === 'admin';
  const { register, handleSubmit, reset, watch, formState: { errors, isSubmitting } } = useForm<WriteForm>({
    defaultValues: restored ?? base,
  });
  useEffect(() => {
    const sub = watch((values, { name }) => {
      if (!name) return; // 초기화·임시글 지우기는 입력 변경이 아니에요.
      try {
        if (values.category || values.title || values.content) save(key, values);
        else localStorage.removeItem(key);
        setDraftStatus('이 브라우저에 자동 저장했어요.');
        onDiscard?.();
      } catch {
        setDraftStatus('이 브라우저에 저장할 수 없어요. 창을 닫기 전에 글을 복사해 주세요.');
      }
    });
    return () => sub.unsubscribe();
  }, [key, watch, onDiscard]);
  // 공지글 카테고리는 운영자에게만 보입니다.
  const categories: readonly Category[] = existing ? (existing.category === NOTICE_CATEGORY ? [NOTICE_CATEGORY] : CATEGORIES)
    : isAdmin ? ALL_CATEGORIES : CATEGORIES;
  const [crisis, setCrisis] = useState<{ values: WriteForm; count: number } | null>(null);

  const [music,setMusic] = useState(!!existing?.hasAudio);
  const [audio,setAudio] = useState<File|null>(null);
  const [audioConsent,setAudioConsent] = useState(false);
  const [period,setPeriod] = useState('week');
  const [saving, setSaving] = useState(false);
  const publish = async (values: WriteForm, keywordCount: number) => {
    if (values.category === '' || saving) return;
    setSaving(true);
    try {
      if (values.category === '시간 봉투') {
        const result=await timeLetterAPI.seal(values.title,values.content,period);
        try {localStorage.removeItem(key);} catch { /* 저장 완료 */ }
        await qc.invalidateQueries({queryKey:['time-letters',userId]});
        toast.success(`${result.opensOn}에 열리는 편지를 봉인했어요.`);
        navigate('/me?tab=letters');
        return;
      }
      const wantsAudio = values.category === '가사' && music;
      if (wantsAudio && (!existing?.hasAudio || audio) && (!audio || !audioConsent)) throw new Error('음원 파일을 고르고 업로드 기준에 동의해주세요.');
      const audioPath = wantsAudio ? (audio ? await postAPI.uploadAudio(audio) : undefined) : null;
      const input = { audioPath, audioConsent, category: values.category, title: values.title.trim(), content: values.content.trim() };
      const post = existing ? await postAPI.update(existing.id, input) : await postAPI.create(input, keywordCount);
      try { localStorage.removeItem(key); } catch { /* 게시 성공은 저장소 오류와 별개예요. */ }
      await qc.invalidateQueries();
      toast.success(existing ? '글을 수정했어요 🌿' : values.category === NOTICE_CATEGORY ? '공지글이 등록됐어요 📌' : '글이 등록됐어요 🌿');
      gardenHint(userId, values.category, keywordCount > 0);
      navigate(`/post/${post.id}`);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const onSubmit = async (values: WriteForm) => {
    if(values.category==='시간 봉투') return publish(values,0);
    const count = countCrisisKeywords(`${values.title} ${values.content}`);
    if (count > 0) {
      setCrisis({ values, count }); // 위기 안내를 먼저 보여줍니다.
      return;
    }
    await publish(values, 0);
  };

  const discardDraft = () => {
    if (!window.confirm('이 브라우저에 저장된 초안을 지울까요?')) return;
    try { localStorage.removeItem(key); } catch { setDraftStatus('초안을 지울 수 없어요.'); return; }
    reset(base);
    setRestored(null);
    setDraftStatus('초안을 지웠어요.');
    onDiscard?.();
  };

  return (
    <Wrap onSubmit={handleSubmit(onSubmit)} noValidate>
      <fieldset disabled={saving || !!crisis} style={{border: 0, padding: 0, minInlineSize: 0}}>
      {existing && <h2>글 수정</h2>}
      <Field>
        <Select {...register('category', { required: '카테고리를 선택해주세요' })}>
          <option value="">카테고리 선택</option>
          {!existing && <option value="시간 봉투">미래에 열어보는 기록 (시간 봉투)</option>}
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </Select>
        {errors.category && <ErrorText>{errors.category.message}</ErrorText>}
        {isAdmin && watch('category') === NOTICE_CATEGORY && (
          <p style={{ color: color.notice, fontSize: '0.85rem', marginTop: '0.3rem' }}>
            공지글은 서재 맨 위에 파란 테두리로 고정돼요.
          </p>
        )}
      </Field>
      <Field>
        <Input placeholder="제목" {...register('title', { required: '제목을 입력해주세요', maxLength: { value: 60, message: '60자 이하로 입력해주세요' } })} />
        {errors.title && <ErrorText>{errors.title.message}</ErrorText>}
      </Field>
      <Field>
        <Textarea
          placeholder="마음을 짧게 적어보세요. 시, 가사, 일기 모두 좋아요."
          {...register('content', { required: '내용을 입력해주세요', maxLength: { value: 1000, message: '1000자 이하로 입력해주세요' } })}
        />
        {errors.content && <ErrorText>{errors.content.message}</ErrorText>}
      </Field>
      <Guide>서로의 마음을 읽어주는 공간이에요. 구체적인 방법·수단 묘사는 올릴 수 없어요.</Guide>
      <p role="status" style={{marginBottom: '0.85rem'}}>{draftStatus || (restored ? '이 브라우저에서 마지막으로 쓰던 글을 불러왔어요.' : '작성 중인 글은 이 브라우저에만 자동 저장돼요.')}</p>
      {watch('category') === '시간 봉투' && <LetterField><label>편지를 열 시점 <LetterSelect value={period} onChange={e=>setPeriod(e.target.value)}><option value="week">일주일 뒤</option><option value="month">한 달 뒤</option><option value="threeMonths">3달 뒤</option><option value="sixMonths">6개월 뒤</option><option value="year">1년 뒤</option></LetterSelect></label><p>서재에는 공개되지 않아요. 열리는 날(한국 시간)부터 나만 읽을 수 있어요.</p></LetterField>}
      {watch('category') === '가사' && music && <fieldset style={{marginBlock:'1rem',padding:'1rem',border:'1px solid #d8decb',borderRadius:10}}>
        <legend>음악 첨부</legend>
        <p>본인이 직접 쓴 가사로 AI를 이용해 만든 음악만 올릴 수 있어요. 기존 대중가요 등 타인의 저작물을 무단으로 올릴 수 없습니다.</p>
        <label>음원 파일 (MP3·M4A, 10MB 이하) <input type="file" accept=".mp3,.m4a" disabled={saving} onChange={e=>setAudio(e.target.files?.[0] ?? null)} /></label>
        {existing?.hasAudio && !audio && <p>새 파일을 고르지 않으면 기존 음원이 유지돼요.</p>}
        <p><label><input type="checkbox" checked={audioConsent} onChange={e=>setAudioConsent(e.target.checked)} /> 업로드 기준을 확인했고, 이 음원을 게시할 권한이 있습니다.</label></p>
      </fieldset>}
      <Actions>
        {existing && <Button type="button" $variant="sand" disabled={saving} onClick={() => navigate(`/post/${existing.id}`)}>나가기</Button>}
        <Button type="button" $variant="sand" disabled={saving} onClick={discardDraft}>초안 지우기</Button>
        {watch('category') === '가사' && <label style={{display:'inline-flex',alignItems:'center',gap:'.45rem'}}><input type="checkbox" checked={music} disabled={saving} onChange={e=>setMusic(e.target.checked)} /> 음악</label>}
        <Button type="submit" disabled={isSubmitting || saving}>{existing ? '수정 저장' : watch('category')==='시간 봉투' ? '편지 봉인하기' : '등록하기'}</Button>
      </Actions>

      </fieldset>
      {crisis && (
        <CrisisModal
          onEdit={() => setCrisis(null)}
          onPublish={async () => {
            const pending = crisis;
            setCrisis(null);
            await publish(pending.values, pending.count);
          }}
        />
      )}
    </Wrap>
  );
}
