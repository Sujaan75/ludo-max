import {createClient} from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm';
import {URL_,KEY} from './config.js';
const db=createClient(URL_,KEY),$=id=>document.getElementById(id);
const C=['#e5484d','#30a46c','#f5b301','#3b82f6'],N=['Red','Green','Yellow','Blue'];
const rot=([x,y],n)=>n?rot([14-y,x],n-1):[x,y];
const Q=[[1,6],[2,6],[3,6],[4,6],[5,6],[6,5],[6,4],[6,3],[6,2],[6,1],[6,0],[7,0],[8,0]];
const TRACK=[0,1,2,3].flatMap(n=>Q.map(p=>rot(p,n))),BASE=[[1.5,1.5],[3.5,1.5],[1.5,3.5],[3.5,3.5]];
let uid,code,s,ch,online=[];
const err=m=>$('err').textContent=m||'';
async function act(action,extra={}){
  err();const {data,error}=await db.functions.invoke('game',{body:{action,code,...extra}});
  if(error||data.error){err(data?.error||'Connection problem. Try again.');return}
  if(action!=='chat'&&code)load();return data;
}
async function load(){
  const {data}=await db.from('rooms').select('state,version').eq('code',code).maybeSingle();
  if(data){s=data.state;draw()}
}
const rect=(x,y,w,h,f)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" stroke="#8088a8" stroke-width=".03"/>`;
const SAFE=[0,8,13,21,26,34,39,47];
let base='';
[0,1,2,3].forEach(c=>{
  const [x,y]=rot([3,3],c);base+=rect(x-2.5,y-2.5,6,6,C[c])+rect(x-1.5,y-1.5,4,4,'#fff');
  for(let i=1;i<6;i++)base+=rect(...rot([i,7],c),1,1,C[c]);
});
TRACK.forEach(([x,y],i)=>{base+=rect(x,y,1,1,i%13?'#fff':C[i/13]);if(SAFE.includes(i))base+=`<text x="${x+.5}" y="${y+.8}" font-size=".8" text-anchor="middle" fill="#59607c">★</text>`});
base+=rect(6,6,3,3,'#141a33');
function draw(){
  const me=s.players.find(p=>p.uid===uid),play=s.phase==='play',turn=s.players.find(p=>p.color===s.turn),win=s.players.find(p=>p.color===s.winner);
  $('status').textContent=play?`${turn.color===me.color?'Your':turn.name+'’s'} turn (${N[s.turn]}). ${s.die?'Last roll: '+s.die:''}`:s.phase==='over'?`${win.name} wins the game`:'Share the room code. Waiting for players to be ready.';
  $('players').replaceChildren(...s.players.map(p=>{const li=document.createElement('li');li.style.color=C[p.color];li.textContent=`${p.name} (${N[p.color]})${p.uid===s.host?', host':''}${s.phase==='lobby'&&p.ready?', ready':''}${online.includes(p.uid)?'':', offline'}`;return li}));
  $('ready').hidden=s.phase!=='lobby';$('start').hidden=play||s.host!==uid;$('start').textContent=s.phase==='over'?'Rematch':'Start game';
  $('roll').hidden=$('skip').hidden=!play;$('roll').disabled=s.turn!==me.color||s.rolled;$('roll').textContent=s.die?`Roll ${'⚀⚁⚂⚃⚄⚅'[s.die-1]}`:'Roll';
  $('board').hidden=s.phase==='lobby';if(s.phase==='lobby')return;
  const seen={};let t='';
  s.players.forEach(({color:c})=>s.tokens[c].forEach((p,i)=>{
    let [x,y]=p<0?rot(BASE[i],c):p<=50?TRACK[(c*13+p)%52]:p<56?rot([p-50,7],c):rot([6,7],c);
    const k=x+','+y,n=seen[k]=(seen[k]||0)+1,can=play&&c===me.color&&s.turn===c&&s.legal.includes(i);
    t+=`<circle cx="${x+.5+(n-1)*.13}" cy="${y+.5-(n-1)*.13}" r=".36" fill="${C[c]}" stroke="#fff" stroke-width=".1" ${can?`class="can" data-i="${i}" tabindex="0"`:''}/>`;
  }));
  $('board').innerHTML=`<svg viewBox="0 0 15 15">${base+t}</svg>`;
}
function msg(m){
  const d=document.createElement('p'),h=document.createElement('small');
  h.textContent=`${m.name}, ${new Date(m.at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}`;
  d.append(h,document.createElement('br'),m.text||'');
  if(m.gif){const i=new Image();i.src=m.gif;i.loading='lazy';i.alt='GIF';d.append(i)}
  $('log').append(d);$('log').scrollTop=1e9;
}
async function history(){
  const {data}=await db.from('messages').select().eq('room',code).order('id',{ascending:false}).limit(50);
  $('log').replaceChildren();data?.reverse().forEach(msg);
}
async function enter(c){
  code=c;localStorage.ludo=c;$('code').textContent='Room '+c;$('home').hidden=true;$('room').hidden=false;
  ch=db.channel('room:'+c,{config:{presence:{key:uid}}})
   .on('postgres_changes',{event:'*',schema:'public',table:'rooms',filter:'code=eq.'+c},load)
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'messages',filter:'room=eq.'+c},e=>msg(e.new))
   .on('presence',{event:'sync'},()=>{online=Object.keys(ch.presenceState());if(s)draw()})
   .subscribe(st=>{if(st==='SUBSCRIBED'){ch.track({});load();history()}});
}
const go=async(action,c)=>{code=c;const d=await act(action,{name:$('name').value});if(d)enter(d.code)};
$('create').onclick=()=>go('create');
$('joinBtn').onclick=()=>go('join',$('join').value.trim().toUpperCase());
for(const a of ['ready','start','roll','skip'])$(a).onclick=()=>act(a);
$('exit').onclick=()=>{delete localStorage.ludo;location.reload()};
$('board').onclick=$('board').onkeydown=e=>{const i=e.target.dataset.i;if(i&&(!e.key||e.key==='Enter'))act('move',{token:+i})};
$('chat').onsubmit=e=>{e.preventDefault();act('chat',{text:$('text').value});$('text').value=''};
for(const x of ['😀','😂','😎','😭','👍','🔥','🎲','🎉']){const b=document.createElement('button');b.textContent=x;b.title='Click to react';b.onclick=()=>$('text').value?$('text').value+=x:act('chat',{text:x});$('quick').append(b)}
$('gif').onclick=async()=>{
  const q=$('text').value.trim();if(!q)return err('Type a search word, then tap GIF.');
  const urls=await fetch('/api/gif?q='+encodeURIComponent(q)).then(r=>r.json()).catch(()=>[]);
  if(!urls.length)return err('No GIFs found.');
  $('gifs').replaceChildren(...urls.map(u=>{const i=new Image();i.src=u;i.onclick=()=>{act('chat',{gif:u});$('gifs').replaceChildren();$('text').value=''};return i}));
  const p=document.createElement('small');p.textContent='Powered by GIPHY';$('gifs').append(p);
};
addEventListener('online',()=>code&&(load(),history()));
document.addEventListener('visibilitychange',()=>!document.hidden&&code&&load());
let {data:{session}}=await db.auth.getSession();
if(!session)({data:{session}}=await db.auth.signInAnonymously());
uid=session?.user.id;if(!uid)err('Sign in failed. Check config.js and enable anonymous sign-ins.');
else if(localStorage.ludo){code=localStorage.ludo;const d=await act('join');d?enter(d.code):code=null}
