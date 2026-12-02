import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { trashAPI } from '../services/api';
import { errorMessage } from '../services/format';
import { Button, Card } from './ui';

export default function PostTrash({userId}:{userId:string}) {
 const [open,setOpen]=useState(false);
 const [busy,setBusy]=useState<string|null>(null);
 const qc=useQueryClient();
 const q=useQuery({queryKey:['post-trash',userId],queryFn:trashAPI.list,enabled:open});
 return <Card>
  <h4>휴지통</h4>
  <p>삭제한 글은 30일 동안 보관해요. 그 안에 복원하지 않으면 복원할 수 없어요.</p>
  <Button type="button" $variant="sand" aria-expanded={open} onClick={()=>setOpen(!open)}>{open?'휴지통 닫기':'휴지통 열기'}</Button>
  {open && <div style={{display:'grid',gap:'.75rem'}}>
   {q.isPending && <p>휴지통을 불러오는 중이에요.</p>}
   {q.isError && <p role="alert">휴지통을 불러오지 못했어요. <button onClick={()=>void q.refetch()}>다시 시도</button></p>}
   {q.data?.length===0 && <p>휴지통이 비어 있어요.</p>}
   {q.data?.map(post=><Card key={post.id}>
    <details><summary>{post.title} · {post.category}</summary><p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{post.content}</p></details>
    <p>복원 기한: {new Date(post.trashed_until).toLocaleString('ko-KR')}</p>
    <Button type="button" disabled={busy!==null} onClick={async()=>{setBusy(post.id);try{await trashAPI.restore(post.id);await qc.invalidateQueries();toast.success('글을 복원했어요.');}catch(e){toast.error(errorMessage(e));}finally{setBusy(null);}}}>복원</Button>
   </Card>)}
  </div>}
 </Card>;
}
