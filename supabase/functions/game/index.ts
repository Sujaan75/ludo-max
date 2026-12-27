import {createClient} from 'npm:@supabase/supabase-js@2.45.4';
import {roll,move,reset} from './rules.js';
const db=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const H={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,apikey,content-type,x-client-info'};
const die=()=>{const b=new Uint8Array(1);do crypto.getRandomValues(b);while(b[0]>=252);return b[0]%6+1};
const must=(c:unknown,m:string)=>{if(!c)throw Error(m)};
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:H});
 try{
  const {data:{user}}=await db.auth.getUser(req.headers.get('authorization')?.slice(7)??'');
  must(user,'Sign in failed');const uid=user!.id;
  const b=await req.json(),name=String(b.name??'').trim().slice(0,16)||'Player';
  let code=String(b.code??'').toUpperCase();
  if(b.action==='create'){
   code=[...crypto.getRandomValues(new Uint8Array(6))].map(x=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x%32]).join('');
   const {error}=await db.from('rooms').insert({code,state:{phase:'lobby',host:uid,players:[{uid,name,color:0,ready:true}]}});
   must(!error,'Could not create room');
   return Response.json({code},{headers:H});
  }
  const {data:r}=await db.from('rooms').select().eq('code',code).single();
  must(r,'Room not found');const s=r.state,me=s.players.find((p:any)=>p.uid===uid);
  if(b.action==='join'){
   if(!me){must(s.phase==='lobby'&&s.players.length<4,'Room is full or already playing');
    const color=[0,2,1,3].find(c=>!s.players.some((p:any)=>p.color===c));s.players.push({uid,name,color,ready:false})}
  }else{
   must(me,'You are not in this room');
   if(b.action==='chat'){
    const text=String(b.text??'').trim().slice(0,200),gif=b.gif?String(b.gif):null;
    must(text||gif,'Empty message');
    must(!gif||/^https:\/\/media\d*\.giphy\.com\//.test(gif),'Invalid GIF');
    const {count}=await db.from('messages').select('id',{count:'exact',head:true}).eq('room',code).eq('uid',uid).gt('at',new Date(Date.now()-10000).toISOString());
    must((count??0)<5,'Slow down a little');
    await db.from('messages').insert({room:code,uid,name:me.name,text,gif});
    return Response.json({code},{headers:H});
   }
   const mine=s.phase==='play'&&s.turn===me.color;
   if(b.action==='ready'&&s.phase==='lobby')me.ready=!me.ready;
   else if(b.action==='start'&&s.phase!=='play'){must(s.host===uid,'Only the host can start');
    must(s.players.length>1&&(s.phase==='over'||s.players.every((p:any)=>p.ready)),'Need 2 or more ready players');reset(s)}
   else if(b.action==='roll'){must(mine&&!s.rolled,'Not your roll');roll(s,die())}
   else if(b.action==='move'){must(mine,'Not your turn');move(s,b.token)}
   else if(b.action==='skip'){must(s.phase==='play'&&Date.now()-s.at>45000,'Wait 45 seconds before skipping');
    const c=s.players.map((p:any)=>p.color).sort();s.turn=c[(c.indexOf(s.turn)+1)%c.length];s.rolled=false;s.legal=[];s.sixes=0}
   else throw Error('Action not allowed');
  }
  if(b.action!=='ready'&&b.action!=='join')s.at=Date.now();
  const {data}=await db.from('rooms').update({state:s,version:r.version+1,updated:new Date().toISOString()}).eq('code',code).eq('version',r.version).select();
  must(data?.length,'Room changed, try again');
  return Response.json({code},{headers:H});
 }catch(e){return Response.json({error:(e as Error).message},{headers:H})}
});
