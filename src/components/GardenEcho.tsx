import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import styled from '@emotion/styled';
import { echoLines } from '../content/echoLines';
import { postAPI } from '../services/api';
import { Button, Modal } from './ui';

const Paper = styled.div`
  padding: clamp(1rem, 4vw, 2rem); margin-block: 1rem;
  border: 1px solid #e2d6b9; border-radius: 16px;
  background: linear-gradient(135deg,#fffaf0,#f5f0e3); color:#44392a;
  blockquote { margin: .75rem 0; white-space: pre-wrap; overflow-wrap: anywhere; line-height: 1.85; }
  small { color:#6e634f; }
`;
type Echo = NonNullable<Awaited<ReturnType<typeof postAPI.gardenEcho>>>;
export default function GardenEcho(){
  const [open,setOpen]=useState(false), [busy,setBusy]=useState(false);
  const [card,setCard]=useState<Echo | {line:number} | null>(null);
  const request=useRef(0);
  const draw=async()=>{
    const token=++request.current;
    setOpen(true);setBusy(true);
    const prior=card && 'id' in card ? card.id : null;
    let post:Echo|null=null;
    if(Math.random()<.5) {try {post=await postAPI.gardenEcho(prior);} catch { /* Use a prepared line when the feed is unavailable. */ }}
    if(token!==request.current)return;
    const previous=card && 'line' in card ? card.line : -1;
    let line=Math.floor(Math.random()*(echoLines.length-(previous>=0?1:0)));
    if(previous>=0 && line>=previous)line++;
    setCard(post ?? {line});setBusy(false);
  };
  const close=()=>{request.current++;setOpen(false);setBusy(false);};
  return <><Button type="button" $variant="sand" onClick={()=>void draw()}>오늘의 여운 꺼내기</Button>
    {open && <Modal onClose={close}><h3>오늘의 여운</h3>
      <Paper aria-live="polite" aria-busy={busy}>
        {busy || !card ? <p>한 장을 꺼내는 중이에요.</p> : 'line' in card ? <>
          <small>{card.line<25?'행운과 설렘':card.line<55?'위로와 다독임':card.line<80?'응원과 용기':'잔잔한 사색과 여운'}</small>
          <blockquote>{echoLines[card.line]}</blockquote>
        </> : <><small>{card.category} · {card.nickname}</small><h4>{card.title}</h4><blockquote>{card.excerpt}</blockquote><Link to={`/post/${card.id}`} onClick={close}>원문 읽기 →</Link></>}
      </Paper>
      <div style={{display:'flex',gap:'.75rem',flexWrap:'wrap',justifyContent:'flex-end'}}>
        <Button type="button" $variant="sand" onClick={close}>닫기</Button>
        <Button type="button" disabled={busy} onClick={()=>void draw()}>한 장 더 꺼내기</Button>
      </div>
    </Modal>}
  </>;
}
