import styled from '@emotion/styled';
import { useState } from 'react';
import { Button, Modal } from './ui';
export const STAGES = [[0,'잠든 씨앗'],[3,'숨 트는 씨앗'],[20,'여린 새싹'],[50,'자라는 떡잎과 본잎'],[100,'어린 묘목'],[170,'뻗어가는 어린 가지'],[270,'단단해지는 줄기'],[400,'햇살 머금은 나무'],[580,'꽃과 빛의 고리 나무'],[800,'모먼트리'],[1100,'산들바람이 머무는 나무'],[1500,'풀꽃과 이슬의 정원'],[2100,'노을과 별빛을 품은 나무'],[3000,'이웃 나무가 자라는 작은 숲'],[4000,'온기 가득한 마음의 숲']] as const;
const StageSelect = styled.select`
  font: inherit; color: inherit; background: #f8f5eb;
  border: 1px solid #d8decb; border-radius: 10px;
  padding: .55rem .85rem; max-width: 100%;
  &:focus-visible { outline: 2px solid #738359; outline-offset: 2px; }
`;
export function GardenGallery(){
 const [open,setOpen]=useState(false),[selected,select]=useState(0);
 const [minimum,name]=STAGES[selected];
 return <><Button type="button" $variant="sand" onClick={()=>setOpen(true)}>정원 15단계 미리보기</Button>{open&&<Modal onClose={()=>setOpen(false)}>
 <h3>정원 15단계 미리보기</h3><label style={{display:"flex",alignItems:"center",flexWrap:"wrap",gap:".55rem",marginTop:".7rem"}}>단계 선택 <StageSelect value={selected} onChange={e=>select(Number(e.target.value))}>{STAGES.map(([,label],i)=><option key={label} value={i}>{i+1}단계 · {label}</option>)}</StageSelect></label>
 <img src={`/growth/${selected+1}.webp`} alt={name} style={{display:'block',width:'100%',maxHeight:'50vh',objectFit:'contain',marginBlock:'1rem'}}/><p>{selected+1}단계 · {name} · 누적 {minimum.toLocaleString()}개</p><Button style={{marginTop:"1rem"}} onClick={()=>setOpen(false)}>닫기</Button></Modal>}</>;
}
