import { useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import styled from '@emotion/styled';
import { profileAPI } from '../services/api';

const seasons = { auto:'달력에 맞추기', spring:'봄', summer:'여름', autumn:'가을', winter:'겨울' };
const base = {
 spring:['#a3c85a55','#f6c2cc','❀'], summer:['#5f954966','#b4ca76','✦'],
 autumn:['#bf803c66','#d69b51','◆'], winter:['#dce7ea99','#f7fbfa','❅'],
};
const skies = {
 dawn:['아침 햇살','가벼운 시작','linear-gradient(125deg,#ffe8a980,transparent 65%)','✧'],
 breeze:['한낮의 산들바람','가벼운 숨','linear-gradient(130deg,#fff7ce55,transparent)','⌁'],
 sunset:['황금빛 노을','하루의 마무리','linear-gradient(145deg,#ec956477,#b1605c44 65%,transparent)','✦'],
 shower:['잔잔한 여우비','차분한 위로','linear-gradient(120deg,#fff1be88,#94b9cd55)','╱'],
 rain:['고요한 밤비','느린 빗결','linear-gradient(160deg,#192b54aa,#46557466)','╱'],
 mist:['새벽 물안개','포근한 고요','linear-gradient(0deg,#f4ebe4cc,transparent 65%)',''],
 cloud:['흐린 오후','편안한 그늘','linear-gradient(150deg,#c3b8a5aa,transparent)',''],
 firefly:['초승달과 반딧불이','저녁의 온기','linear-gradient(160deg,#312d68a0,transparent)','✦'],
 stars:['별빛이 머무는 밤','깊은 사색','radial-gradient(ellipse at 50% 60%,#ffe09844,transparent 40%),linear-gradient(160deg,#15264daa,transparent)','✧'],
 rainbow:['비 갠 뒤 무지개빛','다시 피어나는 마음','radial-gradient(ellipse at 75% 100%,transparent 47%,#bda5df55 49%,#8fc2ba55 51%,#f3df9655 53%,#eaa89a55 55%,transparent 57%)','◇'],
};
type Sky = keyof typeof skies;
type Season = keyof typeof seasons;
const Scene = styled.div`
  position:relative; isolation:isolate; overflow:hidden; border-radius:16px;
  .wash,.ground,.flecks {position:absolute; inset:0; pointer-events:none; transition:opacity 1.2s;}
  .ground {top:68%;}
  .flecks span {position:absolute; animation: drift 15s ease-in-out infinite alternate;}
  @keyframes drift {from {transform:translate(0,-8px);opacity:.24} to {transform:translate(22px,25px);opacity:.78}}
  @media (prefers-reduced-motion:reduce) {.flecks span {animation:none} .wash,.ground {transition:none}}
`;
const prose: Record<string,Sky> = {'시':'mist','가사':'breeze','일기':'sunset','단상':'dawn'};
export function gardenHint(id:string, category:string, supportive:boolean) {
  try {localStorage.setItem(`garden-hint:${id}`,JSON.stringify({ sky:supportive ? 'rainbow' : (prose[category] ?? 'dawn'), at:Date.now() }));} catch { /* optional hint */ }
}
export default function GardenMood({id, initial, children}:{id:string;initial:{season:string;sky:string};children:ReactNode}) {
 const qc=useQueryClient();
 const [prefs,setPrefs]=useState(initial),[now,setNow]=useState(()=>new Date()),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [hint,setHint]=useState<Sky|null>(()=>{
  try {const key=`garden-visit:${id}`, last=Number(localStorage.getItem(key));localStorage.setItem(key,String(Date.now()));
   const h=JSON.parse(localStorage.getItem(`garden-hint:${id}`)??'null');
   if(h && Date.now()-h.at<86400000 && Object.hasOwn(skies,h.sky)) return h.sky as Sky;
   if(last && Date.now()-last>=7*86400000) return 'dawn';
  } catch { /* optional hint */ } return null;
 });
 useEffect(()=>{const timer=window.setInterval(()=>setNow(new Date()),30000);return()=>window.clearInterval(timer);},[]);
 const month=now.getMonth()+1,h=now.getHours();
 const season=prefs.season==='auto'?(month>=3&&month<=5?'spring':month>=6&&month<=8?'summer':month>=9&&month<=11?'autumn':'winter'):prefs.season as Exclude<Season,'auto'>;
 const sky:Sky=prefs.sky==='auto'?(h<4?'stars':h<6?'mist':h<11?'dawn':h<17?(season==='winter'?'cloud':'breeze'):h<20?'sunset':'firefly'):prefs.sky as Sky;
 const save=async(next:typeof prefs)=>{if(busy)return;setBusy(true);setError('');try{await profileAPI.saveMood(next.season,next.sky);setPrefs(next); void qc.invalidateQueries({queryKey:["garden-profile"]});}catch{setError('정원 분위기를 저장하지 못했어요. 다시 시도해 주세요.');}finally{setBusy(false);}};
 const clearHint=()=>{setHint(null);try{localStorage.removeItem(`garden-hint:${id}`);}catch{/* optional */}};
 const [ground,tint,leaf]=base[season]; const [name,,wash,particle]=skies[sky];
 return <>
  <details style={{marginBlock:'1rem'}}><summary>☀ 정원 분위기 · {seasons[season]} / {name}</summary>
   <div style={{display:'flex',flexWrap:'wrap',gap:'1rem',paddingTop:'.8rem'}}>
    <label>계절 <select disabled={busy} value={prefs.season} onChange={e=>void save({...prefs,season:e.target.value})}>{Object.entries(seasons).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
    <label>날씨 <select disabled={busy} value={prefs.sky} onChange={e=>void save({...prefs,sky:e.target.value})}><option value="auto">시간에 따라 자동</option>{Object.entries(skies).map(([k,[v,tag]])=><option key={k} value={k}>{v} · {tag}</option>)}</select></label>
   </div><small>나에게만 보이는 정원이에요.</small>
  </details>
  {error && <p role="alert">{error}</p>}
  {hint && hint!==sky && <p>오늘 정원에 {skies[hint][0]}을 띄워볼까요? <button type="button" disabled={busy} onClick={()=>void save({...prefs,sky:hint})}>적용</button>{' '}<button type="button" onClick={clearHint}>괜찮아요</button></p>}
  <Scene>{children}<div className="wash" key={sky} aria-hidden="true" style={{background:wash}}/><div className="ground" aria-hidden="true" style={{background:`linear-gradient(transparent,${ground})`}}/>
   <div className="flecks" aria-hidden="true">{sky==='firefly' && <span style={{right:'12%',top:'10%',color:'#fff0b2',fontSize:28}}>☾</span>}{Array.from({length:14},(_,i)=><span key={i} style={{left:`${5+(i*37)%90}%`,top:`${8+(i*23)%76}%`,color:i%3===0?tint:'#fff3cd',fontSize:i%3===0?12:sky==='rain'||sky==='shower'?18:11,animationDelay:`-${i*1.7}s`}}>{i%3===0?leaf:particle}</span>)}</div>
  </Scene>
 </>;
}
