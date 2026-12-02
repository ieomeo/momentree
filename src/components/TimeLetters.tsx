import { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import styled from '@emotion/styled';
import { timeLetterAPI } from '../services/api';
import { Button, Card } from './ui';

const Dialog=styled.dialog`
 position:fixed; inset:0; margin:auto; width:min(90vw,36rem); max-height:85dvh; overflow:auto;
 box-sizing:border-box; border:1px solid #dbcfb6; border-radius:16px; padding:1.5rem; background:#faf4e7; color:#493a29;
 &::backdrop {background:#2f281d77;}
 .envelope {width:132px;margin:1rem auto;display:block;overflow:visible;}
 .flap {transform-origin:0 10px;transform-box:view-box;}
 .opened .flap {transform:scaleY(-1);animation:unfold .35s ease-out both;}
 article {white-space:pre-wrap;overflow-wrap:anywhere;background:#fffdf7;padding:1.3rem;border:1px solid #e5dac3;border-radius:6px;margin:0 0 1rem;animation:slide .45s .15s ease-out both;}
 @keyframes unfold {from{transform:scaleY(1)}to{transform:scaleY(-1)}}
 @keyframes slide {from{transform:translateY(30px);opacity:0}to{transform:translateY(0);opacity:1}}
 @media(prefers-reduced-motion:reduce){article,.opened .flap{animation:none;}}
`;
function useLetters(userId:string) {return useQuery({queryKey:['time-letters',userId],queryFn:timeLetterAPI.list,refetchOnMount:'always',refetchOnWindowFocus:true,refetchInterval:60000});}
export function LetterArrival({userId}:{userId:string}) {
 const q=useLetters(userId), [dismissed,setDismissed]=useState(false);
 const count=q.data?.filter(x=>x.ready&&!x.opened).length??0;
 if(!count||dismissed) return null;
 return <aside style={{padding:'1rem',margin:'1rem auto',maxWidth:1050,background:'#f7efdf',borderRadius:12}} aria-label="시간 봉투 도착">
  ✉ 열어볼 수 있는 시간 봉투가 {count}통 있어요.{' '}
  <a href="/me?tab=letters" onClick={()=>setDismissed(true)}>시간 봉투 보러 가기</a>{' '}
  <Button type="button" $variant="ghost" onClick={()=>setDismissed(true)}>나중에</Button>
 </aside>;
}
export default function TimeLetters({userId}:{userId:string}) {
 const q=useLetters(userId), qc=useQueryClient(), dialog=useRef<HTMLDialogElement>(null);
 const [id,setId]=useState(''), [letter,setLetter]=useState<{title:string;body:string}|null>(null), [busy,setBusy]=useState(false), [error,setError]=useState('');
 return <Card>
  <h3>시간 봉투</h3><p>미래의 나에게 남긴 편지예요. 열리는 날이 지나도 읽을 수 있어요.</p>
  {q.isPending && <p>편지를 불러오는 중이에요.</p>}
  {q.isError && <p role="alert">편지 목록을 불러오지 못했어요. <button onClick={()=>void q.refetch()}>다시 시도</button></p>}
  {q.data?.length===0 && <p>아직 봉인한 편지가 없어요.</p>}
  {q.data?.map(x=><div key={x.id} style={{display:'flex',gap:'.7rem',alignItems:'center',flexWrap:'wrap',padding:'.75rem',border:'1px solid #e5dac3',borderRadius:10}}>
   <span>✉ {x.opensOn} · {x.opened?'읽은 편지':x.ready?'열어볼 수 있어요':'봉인 중'}</span>
   <Button type="button" $variant="sand" disabled={!x.ready||busy} onClick={()=>{setId(x.id);setLetter(null);setError('');dialog.current?.showModal();}}>{x.opened?'다시 읽기':'편지 보기'}</Button>
  </div>)}
  <Dialog ref={dialog} aria-label="시간 봉투 편지" onClose={()=>setLetter(null)}>
   <div className={letter?'opened':undefined}>
    <svg className="envelope" viewBox="0 0 132 92" aria-hidden="true"><rect x="1" y="10" width="130" height="81" rx="6" fill="#e9d2a8"/><path d="M2 90L65 36L130 90" fill="#eedcba"/><path className="flap" d="M2 10H130L66 62Z" fill="#d4ab74"/><circle cx="66" cy="57" r="8" fill="#9c6046"/></svg>
    {letter?<article><h3>{letter.title}</h3><div>{letter.body}</div></article>:<Button type="button" disabled={busy} onClick={async()=>{setBusy(true);setError('');try{setLetter(await timeLetterAPI.open(id));void qc.invalidateQueries({queryKey:['time-letters',userId]});}catch{setError('편지를 열지 못했어요. 다시 시도해 주세요.');}finally{setBusy(false);}}}>봉투 열기</Button>}
   </div>
   {error&&<p role="alert">{error}</p>}
   <Button type="button" $variant="ghost" disabled={busy} onClick={()=>dialog.current?.close()}>닫기</Button>
  </Dialog>
 </Card>;
}
