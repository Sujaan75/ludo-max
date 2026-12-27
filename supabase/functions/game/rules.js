export const CFG={extraOnCapture:true,extraOnHome:true,threeSixes:true};
export const START=[0,13,26,39], SAFE=[0,8,13,21,26,34,39,47];
export const abs=(c,p)=>(START[c]+p)%52;
export const legal=(s,d)=>s.tokens[s.turn].map((p,i)=>(p<0?d===6:p<56&&p+d<=56)?i:-1).filter(i=>i>=0);
const next=s=>{const c=s.players.map(p=>p.color).sort();s.turn=c[(c.indexOf(s.turn)+1)%c.length];s.sixes=0;s.rolled=false;s.legal=[]};
export function roll(s,d){
  s.die=d;s.rolled=true;s.sixes=d===6?s.sixes+1:0;
  if(CFG.threeSixes&&s.sixes===3)return next(s);
  s.legal=legal(s,d);
  if(!s.legal.length){if(d===6){s.rolled=false}else next(s)}
}
export function move(s,i){
  if(!s.rolled||!s.legal.includes(i))throw Error('Illegal move');
  const c=s.turn,t=s.tokens[c],p=t[i]<0?0:t[i]+s.die;t[i]=p;
  let hit=false;
  if(p<=50&&!SAFE.includes(abs(c,p)))for(const o of s.players){
    if(o.color!==c)s.tokens[o.color].forEach((q,k)=>{if(q>=0&&q<=50&&abs(o.color,q)===abs(c,p)){s.tokens[o.color][k]=-1;hit=true}})}
  if(t.every(x=>x===56)){s.phase='over';s.winner=c;s.rolled=false;s.legal=[];return}
  if(s.die===6||(hit&&CFG.extraOnCapture)||(p===56&&CFG.extraOnHome)){s.rolled=false;s.legal=[]}else next(s);
}
export function reset(s){
  Object.assign(s,{phase:'play',tokens:[0,1,2,3].map(()=>[-1,-1,-1,-1]),turn:Math.min(...s.players.map(p=>p.color)),die:0,rolled:false,legal:[],sixes:0,winner:null});
}
