import { useEffect, useRef, useState } from 'react';
import { Button } from './ui';

export default function GardenSound({ userId, dream = false }: { userId: string; dream?: boolean }) {
 const key = `momentree-ambient:${userId}`;
 const [on,setOn]=useState(()=>{try{return localStorage.getItem(key)==='on';}catch{return false;}});
 const [status,setStatus]=useState('');
 const player=useRef<HTMLAudioElement>(null);
 const queue=useRef<string[]>([]), last=useRef(''), month=useRef(0), generation=useRef(0);
 const enabled=useRef(on);
 const play=(remaining=12)=>{
  const audio=player.current;
  if(!audio || !enabled.current)return;
  if(remaining<=0){setStatus('음원을 불러오지 못했어요. 다시 재생해 주세요.');return;}
  const current = new Date().getMonth()+1;
  if(!dream && (!queue.current.length || month.current !== current)){
   month.current = current;
   const tracks=Array.from({length:10},(_,i)=>String(i+1));
   if (current===7 || current===8) tracks.push('summer','summer1');
   if (current===12 || current===1) tracks.push('christmas1','christmas2');
   if (current===3 || current===4) tracks.push('spring','spring1');
   if (current===10 || current===11) tracks.push('autumn1','autumn2');
   for(let i=tracks.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[tracks[i],tracks[j]]=[tracks[j],tracks[i]];}
   if(tracks[0]===last.current)[tracks[0],tracks[1]]=[tracks[1],tracks[0]];
   queue.current=tracks;
  }
  const track=dream?'dream':queue.current.shift()!;last.current=track;
  const token=++generation.current;
  audio.volume=.22; audio.src=`/ambient/${track}.mp3`;
  void audio.play().then(()=>{if(token===generation.current)setStatus('playing');}).catch((error:unknown)=>{
   if(token!==generation.current || !enabled.current)return;
   if(error instanceof DOMException && error.name==='NotAllowedError'){setStatus('브라우저에서 자동 재생을 막았어요. 재생을 눌러 주세요.');return;}
   if(dream)setStatus('음원을 불러오지 못했어요. 다시 재생해 주세요.');else play(remaining-1);
  });
 };
 const start=useRef(play);start.current=play;
 useEffect(()=>{const audio=player.current;if(enabled.current)start.current();return()=>{generation.current++;audio?.pause();};},[]);
 const toggle=()=>{
  const next=!enabled.current;enabled.current=next;setOn(next);
  try{localStorage.setItem(key,next?'on':'off');}catch{/* Current session still works. */}
  if(next)play();else{generation.current++;player.current?.pause();setStatus('');}
 };
 return <section aria-label="정원 배경 사운드" style={{display:'flex',alignItems:'center',flexWrap:'wrap',gap:'.6rem',marginBlock:'1rem'}}>
  <Button type="button" $variant="sand" aria-pressed={on} onClick={toggle}>배경 사운드 {on?'켜짐':'꺼짐'}</Button>
  {on && <>{status && status!=='playing' && <small role="status">{status}</small>}{(!dream || status!=='playing') && <Button type="button" $variant="ghost" onClick={()=>play()}>{status==='playing'?'다음 곡':'재생'}</Button>}</>}
  <audio ref={player} preload="none" onEnded={()=>{if(dream)setStatus('');else play();}} />
 </section>;
}
