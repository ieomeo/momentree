import { STAGES } from '../components/GardenGallery';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { ProfileAvatar } from '../components/AuthorProfile';
import { Button, Card, Textarea } from '../components/ui';
import { useMe } from '../hooks/useMe';
import { profileAPI, socialAPI, SUBSCRIBE_COST } from '../services/api';
import { errorMessage, timeAgo } from '../services/format';

export default function ProfilePage() {
  const { id = '' } = useParams();
  return <Profile key={id} id={id} />;
}
function Profile({id}: {id: string}) {
  const [page,setPage] = useState(0), [open,setOpen] = useState(false), [body,setBody] = useState(''), [busy,setBusy] = useState(false);
  const me = useMe().data;
  const qc = useQueryClient();
  const q = useQuery({queryKey: ['profile',id,page], queryFn: () => profileAPI.get(id,page*20)});
  const [subBusy,setSubBusy]=useState(false);
  const subscribed=me?.subscribed.includes(id) ?? false;
  const subscribe=async()=>{
    if(subBusy || subscribed || !me) return;
    if(!me.isSuperAdmin && !window.confirm(`나뭇잎 ${SUBSCRIBE_COST}개를 사용하여 구독할까요?`)) return;
    setSubBusy(true);
    try { await socialAPI.subscribe(id); await Promise.all([qc.invalidateQueries({queryKey:['me']}),qc.invalidateQueries({queryKey:['subscribed-accounts']}),qc.invalidateQueries({queryKey:['leaf-logs']})]); toast.success('구독했어요.'); } catch(e){toast.error(errorMessage(e));} finally{setSubBusy(false);}
  };
  const p = q.data;
  if (!p) return <p>{q.isError ? errorMessage(q.error) : '프로필을 불러오는 중이에요.'}</p>;
  const step=p.fixedGrowth?14:Math.max(0,Math.min(14,(p.growthStep ?? 1)-1));
  return <Card>
    <Link to="/feed" style={{display:'block', width:'fit-content'}}>← 피드로</Link>
    <h2 style={{display:'flex', alignItems:'center', gap:'.5rem', flexWrap:'wrap'}}><ProfileAvatar avatar={p.avatar} size={48} />{p.nickname}
      {!p.own && <><Button onClick={() => setOpen(!open)}>쪽지</Button><Button $variant="sand" disabled={!me || subscribed || subBusy} onClick={()=>void subscribe()}>{subscribed?'구독 중':'구독'}</Button></>}
    </h2>
    <figure style={{margin:'1rem 0',padding:'.8rem',border:'1px solid #d8decb',borderRadius:14,background:'#fbfaf4',maxWidth:step>=11?640:240}}>
      <img src={`/growth/${step+1}.webp`} alt={STAGES[step][1]} loading="lazy" style={{display:'block',width:'100%',height:step>=11?'clamp(145px, 30vw, 260px)':150,objectFit:step>=11?'cover':'contain',borderRadius:9}} />
      <figcaption style={{marginTop:'.55rem'}}>정원 {step+1}단계 · {STAGES[step][1]}</figcaption>
    </figure>
    <p style={{whiteSpace:'pre-wrap', overflowWrap:'anywhere'}}>{p.bio || '아직 작성한 자기소개가 없어요.'}</p>
    {open && <form onSubmit={async e => {
      e.preventDefault(); if (busy) return; setBusy(true);
      try { await profileAPI.send(id,body); setBody(''); setOpen(false); void qc.invalidateQueries({queryKey:['direct-inbox','sent']}); toast.success('쪽지를 보냈어요.'); void qc.invalidateQueries({queryKey:['me']}); void qc.invalidateQueries({queryKey:['leaf-logs']}); }
      catch(e) { toast.error(errorMessage(e)); } finally { setBusy(false); }
    }}><label>쪽지 내용 <Textarea style={{display:'block',minHeight:104}} value={body} onChange={e=>setBody(e.target.value)} maxLength={1000} required /></label>
    <p>{me?.isSuperAdmin ? '총괄 운영자는 나뭇잎이 차감되지 않아요.' : '한 번 보내면 나뭇잎 30개가 소모돼요.'} 쪽지함에서는 답장할 수 없어요.</p><Button type="submit" disabled={busy || !body.trim()}>보내기</Button></form>}
    <h3>공개 글</h3>
    {!p.posts.length && <p>볼 수 있는 공개 글이 없어요.</p>}
    <ul style={{display:'grid', gap:'.7rem'}}>{p.posts.map(post => <li key={post.id} style={{margin:0}}>
      <Link to={`/post/${post.id}`} style={{display:'block', padding:'.85rem 1rem', border:'1px solid #d8decb', borderRadius:12, background:'#fbfcf8', overflowWrap:'anywhere'}}>
        <strong style={{display:'block'}}>{post.title}</strong>
        <span style={{display:'block', marginTop:'.25rem', fontSize:'.85rem', color:'#686355'}}>{post.category} · {timeAgo(post.created_at)}</span>
      </Link>
    </li>)}</ul>
    {(page > 0 || p.more) && <nav aria-label="공개 글 페이지" style={{display:'flex', gap:'.75rem', alignItems:'center', flexWrap:'wrap'}}><Button disabled={!page} onClick={()=>setPage(page-1)}>이전</Button> {page+1} <Button disabled={!p.more} onClick={()=>setPage(page+1)}>다음</Button></nav>}
  </Card>;
}
