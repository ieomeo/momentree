import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import styled from '@emotion/styled';
import { FaLeaf } from 'react-icons/fa';
import { mindCalendarAPI } from '../services/api';
import { Button, Card } from './ui';

export const gardenZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
const Grid = styled.div`
 display:grid; grid-template-columns:repeat(7,minmax(0,1fr)); gap:.3rem;
 text-align:center;
 button {min-height:3rem; border:1px solid #e2dfcf; border-radius:.6rem; background:#faf7ee; color:#454932; font:inherit; cursor:pointer;}
 button[aria-pressed=true] {outline:2px solid #748557; outline-offset:-2px; background:#eef1e3;}
 svg {display:block;margin:.2rem auto 0;color:#698154;}
`;
export default function MindCalendar({userId}:{userId:string}) {
 const now = new Date();
 const [month,setMonth] = useState(()=>new Date(now.getFullYear(),now.getMonth(),1));
 const [selected,setSelected] = useState<string>();
 const [draft,setDraft] = useState<string>();
 const [status,setStatus] = useState('');
 const [busy,setBusy] = useState(false);
 const year=month.getFullYear(), number=month.getMonth(), prefix=`${year}-${String(number+1).padStart(2,'0')}`;
 const zone=gardenZone();
 const q=useQuery({queryKey:['mind-calendar',userId,zone,prefix],queryFn:async()=>{await mindCalendarAPI.visit(zone);return mindCalendarAPI.month(zone,prefix);}});
 const current=selected ?? (q.data?.today.startsWith(prefix+'-') ? q.data.today : undefined);
 const note=q.data?.notes.find(n=>n.day===current)?.note ?? '';
 function move(by:number) {setMonth(new Date(year,number+by,1));setSelected(undefined);setDraft(undefined);setStatus('');}
 return <Card>
  <h3>마음 달력</h3><p>글을 남기거나 정원에 들른 날에 작은 나뭇잎이 남아요.</p>
  <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:'.5rem'}}>
   <Button type="button" $variant="sand" aria-label="이전 달" onClick={()=>move(-1)} disabled={busy || year===2000&&number===0}>‹</Button>
   <strong>{year}년 {number+1}월</strong>
   <Button type="button" $variant="sand" aria-label="다음 달" onClick={()=>move(1)} disabled={busy || year===now.getFullYear()&&number===now.getMonth()}>›</Button>
  </div>
  {q.isError && <p role="alert">달력을 불러오지 못했어요. <button onClick={()=>void q.refetch()}>다시 시도</button></p>}
  {q.isPending && <p>달력을 불러오는 중이에요.</p>}
  <Grid>
   {['일','월','화','수','목','금','토'].map(d=><span key={d}>{d}</span>)}
   {Array.from({length:month.getDay()},(_,i)=><span key={`blank-${i}`} />)}
   {Array.from({length:new Date(year,number+1,0).getDate()},(_,i)=>{
     const day=`${prefix}-${String(i+1).padStart(2,'0')}`, stamp=q.data?.stamps.includes(day);
     return <button key={day} type="button" disabled={busy || !q.data || day>q.data.today} aria-pressed={day===current} aria-label={`${number+1}월 ${i+1}일${stamp?', 나뭇잎 기록 있음':''}`} onClick={()=>{setSelected(day);setDraft(undefined);setStatus('');}}>{i+1}{stamp&&<FaLeaf aria-hidden="true" />}</button>;
   })}
  </Grid>
  {current && q.data && <section>
   <h4>{current===q.data.today?'오늘의 쉼표':`${number+1}월 ${Number(current.slice(-2))}일의 쉼표`}</h4>
   {current===q.data.today ? <form onSubmit={async e=>{e.preventDefault();setBusy(true);setStatus('');try{await mindCalendarAPI.save(zone,current,draft??note);await q.refetch();setDraft(undefined);setStatus('오늘의 말을 저장했어요.');}catch{setStatus('저장하지 못했어요. 다시 시도해 주세요.');}finally{setBusy(false);}}}>
    <label>자신에게 전하는 오늘의 말을 적어보세요.<input type="text" maxLength={120} value={draft??note} onChange={e=>setDraft(e.target.value)} disabled={busy} style={{display:'block',boxSizing:'border-box',width:'100%',font:'inherit',padding:'.65rem',marginBlock:'.55rem',border:'1px solid #ded9c7',borderRadius:8}} /></label>
    <Button type="submit" disabled={busy}>저장</Button><p aria-live="polite">{status}</p>
   </form> : <p style={{overflowWrap:'anywhere'}}>{note || '이날 남긴 한 줄은 없어요.'}</p>}
  </section>}
 </Card>;
}
