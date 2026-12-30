// Shared by every page: theme, saved progress, sync, and small helpers. Everything saved starts with "gbi.".
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const CALM=matchMedia('(prefers-reduced-motion:reduce)').matches;
// topic 8 is the required practicals: ten practicals, ten questions on each
const PRAC=8,NPR=10;
const LV=['','Easy','Medium','Hard','Very hard'];
// the grades that each level is aimed at: a rough guide
const LG=['','Grades 1 to 4','Grades 5 to 6','Grade 7','Grades 8 to 9'];
const GBI={
 data:{},les:{},decks:{},topics:[],papers:[],paperData:{},
 lessons(n,l){this.les[n]=l;l.forEach(e=>e.y.forEach(q=>{q.T=n}))},
 cards(n,l){this.decks[n]=l},
 add(d){this.data[d.n]=d;const k=[0,0,0,0,0];d.q.forEach(q=>{q.T=d.n;q.n=d.n===PRAC?this.nth(q.i):++k[q.l]})},
 nth:id=>(id.split('.')[1]-1)%10+1,
 setP:id=>Math.floor((id.split('.')[1]-1)/10)+1,
 ofP(k){return(this.topics[PRAC-1]?.k||[]).flat().map(r=>r[0]).filter(i=>this.setP(i)===k).sort()},
 name(id){const x=this.info(id);return x.t===PRAC?`Practical ${this.setP(id)}, question ${x.no}`:`${LV[x.l]} ${x.no}`},
 // the id of a question never changes: its topic, a dot and three digits. Its level is stored with the question
 isId:i=>/^[1-8]\.\d{3}$/.test(i),
 isLes:i=>/^l[1-8]\.\d\d$/.test(i),
 isCard:i=>/^f[1-7]\.\d{3}$/.test(i),
 okCard:v=>Number.isInteger(v)&&v>=1e5&&v<6e5,
 clean(o){return Object.fromEntries(Object.entries(o&&typeof o==='object'?o:{}).filter(([k,v])=>this.isId(k)&&(v===1||v===2)))},
 get(k,d){try{const v=localStorage.getItem('gbi.'+k);return v===null?d:v}catch(e){return d}},
 json(k,d){try{return JSON.parse(this.get(k,'null'))??d}catch(e){return d}},
 set(k,v){k='gbi.'+k;try{const old=localStorage.getItem(k);if(old!==v){Sync.stamp(k,old,v);localStorage.setItem(k,v)}return true}catch(e){toast('This browser did not save that. Check that it allows site data.');return false}},
 marks(){return this.clean(this.json('marks',{}))},
 mark(id,v){const m=this.marks(),was=m[id];const old={...m};if(v)m[id]=v;else delete m[id];this.set('marks',JSON.stringify(m));dispatchEvent(new CustomEvent('gbi-mark',{detail:id}));if(v===1&&was!==1)Cheer.hit(old,m);else if(v===2)Cheer.miss();else if(!v&&was===1)Cheer.undo()},
 // finished lessons of the tutorials
 learnt(){return Object.fromEntries(Object.entries(this.json('learn',{})||{}).filter(([k,v])=>this.isLes(k)&&v===1))},
 learn(id){const m=this.learnt();this.did();if(m[id])return false;m[id]=1;this.set('learn',JSON.stringify(m));dispatchEvent(new CustomEvent('gbi-learn',{detail:id}));return true},
 // flashcards: box (1 to 5) times 100000, plus the day it is due, counted from 1970
 today:()=>{const d=new Date();return Math.floor((d-d.getTimezoneOffset()*6e4)/864e5)},
 deck(){return Object.fromEntries(Object.entries(this.json('cards',{})||{}).filter(([k,v])=>this.isCard(k)&&this.okCard(v)))},
 due(n){const d=this.deck(),t=this.today();return Object.keys(d).filter(i=>(!n||i.startsWith(`f${n}.`))&&d[i]%1e5<=t).length},
 // the days with some practice, counted from 1970 like the flashcards. A streak is days in a row, and it holds until the end of the next day
 isDay:i=>/^2\d{4}$/.test(i),
 days(){return Object.fromEntries(Object.entries(this.json('days',{})||{}).filter(([k,v])=>this.isDay(k)&&v===1))},
 did(){const d=this.days(),t=this.today();if(d[t])return;d[t]=1;if(!this.set('days',JSON.stringify(d)))return;dispatchEvent(new Event('gbi-day'));const n=this.streak().n;toast(n>1?`${n} day streak`:'Day 1 of a new streak')},
 streak(){const d=this.days(),t=this.today(),done=!!d[t];let n=0,best=0,run=0,was=0;for(let k=done?t:t-1;d[k];k--)n++;for(const k of Object.keys(d).map(Number).filter(k=>k<=t).sort((a,b)=>a-b)){run=k===was+1?run+1:1;was=k;best=Math.max(best,run)}return{n,best,done,d,t}},
 // finished papers: the moment it was marked -> paper, minutes (x over time, n no clock), marks for each question
 isAtt:(i,v)=>/^1\d{12}$/.test(i)&&typeof v==='string'&&/^p[1-9]:(\d{1,3}|x|n):\d{1,2}(,\d{1,2}){5,11}$/.test(v),
 sat(){return Object.fromEntries(Object.entries(this.json('papers',{})||{}).filter(([k,v])=>this.isAtt(k,v)))},
 paper(d){this.paperData[d.i]=d},
 live(){return this.topics.filter(t=>t.k)},
 total(){return this.live().reduce((s,t)=>s+t.k.flat().length,0)},
 page:n=>`t${String(n).padStart(2,'0')}.html`,
 topicOf:id=>+id.replace(/^[lf]/,'').split('.')[0],
 link(id){return this.page(this.topicOf(id))+'#'+id},
 q(id){return this.data[this.topicOf(id)]?.q.find(q=>q.i===id)},
 // the questions of one level of a topic, in order: [id, marks, practical]
 row(n,l){return this.topics[n-1]?.k?.[l-1]||[]},
 ids(n,l){return this.row(n,l).map(r=>r[0])},
 // level, number and marks of a question, without loading its topic. Nothing for an id that this version does not have
 info(id){const n=this.topicOf(id);for(let l=1;l<5;l++){const k=this.row(n,l).findIndex(r=>r[0]===id);if(k>=0){const r=this.row(n,l)[k];return{t:n,l,no:n===PRAC?this.nth(id):k+1,m:r[1],r:r[2]}}}return null},
 // load the question files of some topics
 need(ns){return Promise.all([...new Set(ns)].filter(n=>!this.data[n]).map(n=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=`data/t${String(n).padStart(2,'0')}.js`;s.onload=ok;s.onerror=()=>no(Error('The questions did not load. Check your connection and reload the page.'));document.head.append(s)})))}
};
const daysTo=()=>{const v=GBI.get('exam','');return /^\d{4}-\d\d-\d\d$/.test(v)?Math.round((new Date(v+'T00:00')-new Date().setHours(0,0,0,0))/864e5):null};
const plural=(n,w)=>`${n} ${w}${n===1?'':'s'}`;
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function toast(t){let b=$('.toasts');if(!b){b=document.createElement('div');b.className='toasts';b.setAttribute('role','status');document.body.append(b)}const e=document.createElement('div');e.className='toast';e.textContent=t;b.append(e);setTimeout(()=>{e.classList.add('out');setTimeout(()=>e.remove(),400)},3600);return e}
// words for screen readers only
function tell(t){const e=toast(t);e.className='vh'}
const press=(b,all)=>{Motion.pill(all.find(x=>x.getAttribute('aria-pressed')==='true'),b);all.forEach(x=>x.setAttribute('aria-pressed',x===b))};
const theme=t=>{document.documentElement.dataset.theme=t};
theme(GBI.get('theme','')||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'));

// Progress sync between computers, through one secret gist on the student's own GitHub account.
// Every saved item is kept as item -> [value, time], and the newest change wins, item by item.
const Sync=(()=>{
 const API='https://api.github.com/gists',FILE='gcse-biology-revision-progress.json',AUTH='gbi.sync.auth',TIMES='gbi.sync.times',LS=localStorage;
 const read=(k,d)=>{try{return JSON.parse(LS.getItem(k))??d}catch(e){return d}},obj=o=>o&&typeof o==='object'&&!Array.isArray(o)?o:{};
 const ok=(k,v)=>k.startsWith('d:')?GBI.isDay(k.slice(2))&&v===1:k.startsWith('c:')?GBI.isCard(k.slice(2))&&GBI.okCard(v):k.startsWith('l:')?GBI.isLes(k.slice(2))&&v===1:k.startsWith('p:')?GBI.isAtt(k.slice(2),v):k.startsWith('m:')?GBI.isId(k.slice(2))&&(v===1||v===2):k==='exam'?typeof v==='string'&&/^(\d{4}-\d\d-\d\d)?$/.test(v):k==='last'&&typeof v==='string'&&GBI.isId(v);
 const keyOk=k=>k.startsWith('d:')?GBI.isDay(k.slice(2)):k.startsWith('c:')?GBI.isCard(k.slice(2)):k.startsWith('l:')?GBI.isLes(k.slice(2)):k.startsWith('p:')?/^1\d{12}$/.test(k.slice(2)):k.startsWith('m:')?GBI.isId(k.slice(2)):k==='exam'||k==='last';
 const KEYS=['gbi.marks','gbi.learn','gbi.cards','gbi.papers','gbi.days','gbi.exam','gbi.last'],same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 function flat(key,raw){const o={},put=(k,v)=>{if(ok(k,v))o[k]=v};if(raw==null)return o;const p={'gbi.marks':'m:','gbi.learn':'l:','gbi.cards':'c:','gbi.papers':'p:','gbi.days':'d:'}[key];if(p){let j;try{j=JSON.parse(raw)}catch(e){}for(const i in obj(j))put(p+i,j[i])}else put(key.slice(4),raw);return o}
 function stamp(key,old,now){if(!KEYS.includes(key))return;const a=flat(key,old),b=flat(key,now),t=obj(read(TIMES,{}));let hit=false;for(const k of new Set([...Object.keys(a),...Object.keys(b)]))if(!same(a[k],b[k])){t[k]=Math.max(Date.now(),(t[k]||0)+1);hit=true}if(hit){LS.setItem(TIMES,JSON.stringify(t));soon()}}
 function local(){const t=obj(read(TIMES,{})),o={};KEYS.forEach(k=>{const f=flat(k,LS.getItem(k));for(const i in f)o[i]=[f[i],t[i]||0]});for(const i in t)if(!o[i]&&keyOk(i))o[i]=[null,t[i]];return o}
 function tidy(o){const r={},max=Date.now()+864e5;for(const[k,e]of Object.entries(obj(o)))if(Array.isArray(e)&&Number.isFinite(e[1])&&e[1]>=0&&e[1]<max&&(e[0]===null?keyOk(k):ok(k,e[0])))r[k]=[e[0],e[1]];return r}
 const wins=(a,b)=>a[1]!==b[1]?a[1]>b[1]:a[0]!==null&&(b[0]===null||JSON.stringify(a[0])>JSON.stringify(b[0]));
 function merge(a,b){const r={...a};for(const k in b)if(!r[k]||wins(b[k],r[k]))r[k]=b[k];return r}
 function apply(m){const t={},marks={},learn={},cards={},papers={},days={},one={},mine=local();let n=0,shown=0;for(const k in m){const[v,at]=m[k];if(at)t[k]=at;if(!same(mine[k]?.[0]??null,v)){n++;if(k.startsWith('m:'))shown++}if(v===null)continue;if(k.startsWith('m:'))marks[k.slice(2)]=v;else if(k.startsWith('l:'))learn[k.slice(2)]=v;else if(k.startsWith('c:'))cards[k.slice(2)]=v;else if(k.startsWith('p:'))papers[k.slice(2)]=v;else if(k.startsWith('d:'))days[k.slice(2)]=v;else one[k]=v}
  if(n){LS.setItem('gbi.marks',JSON.stringify(marks));LS.setItem('gbi.learn',JSON.stringify(learn));LS.setItem('gbi.cards',JSON.stringify(cards));LS.setItem('gbi.papers',JSON.stringify(papers));LS.setItem('gbi.days',JSON.stringify(days));for(const k of['exam','last'])k in one?LS.setItem('gbi.'+k,one[k]):LS.removeItem('gbi.'+k)}LS.setItem(TIMES,JSON.stringify(t));return[n,shown]}
 let state='off',when=0,busy=null,again=false,timer=0,pause=0,why='',seen=null;
 const auth=()=>{const a=obj(read(AUTH,{}));return /^[\w-]{20,255}$/.test(a.token)&&/^[0-9a-f]{20,64}$/.test(a.id)?a:null};
 function say(s,w=''){state=s;why=w;dispatchEvent(new CustomEvent('gbi-sync'))}
 async function call(path,token,o={}){const r=await fetch(API+path,{cache:'no-store',...o,headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+token,...(o.body?{'Content-Type':'application/json'}:{})}});if(!r.ok){const e=Error('HTTP '+r.status);e.status=r.status;e.wait=+r.headers.get('retry-after')||0;throw e}return r.json()}
 const pack=i=>JSON.stringify({files:{[FILE]:{content:JSON.stringify({v:1,items:i})}}});
 async function items(g){const f=g.files?.[FILE];if(!f)return{};let c=f.content;if(f.truncated)throw Error('too big');return tidy(JSON.parse(c).items)}
 async function round(){const a=auth();if(!a)return say('off');say('busy');
  try{const there=await items(await call('/'+a.id,a.token)),all=merge(there,local()),[n,shown]=apply(all);seen=all;if(n){dispatchEvent(new Event('storage'));if(shown)toast(shown===1?'1 change arrived from your other computer':`${shown} changes arrived from your other computer`)}
   if(Object.keys(all).some(k=>!same(all[k],there[k])))await call('/'+a.id,a.token,{method:'PATCH',body:pack(all)});when=Date.now();pause=0;say('on')}
  catch(e){if(e.status===401)say('stop','GitHub no longer accepts the key. It may have expired. Make a new one and connect again.');else if(e.status===404)say('stop','The progress file is missing from your GitHub, or this key cannot open it. Connect again.');
   else{pause=Date.now()+(e.wait*1e3||(e.status===403||e.status===429?3e5:2e4));say('wait',navigator.onLine?'GitHub did not answer. It will try again by itself.':'You are offline. Progress is saved here and will sync when you are back.')}}}
 function now(){if(busy){again=true;return busy}clearTimeout(timer);timer=0;return busy=round().finally(()=>{busy=null;if(again){again=false;soon()}})}
 function soon(){if(timer||!auth()||state==='stop')return;timer=setTimeout(()=>{timer=0;now()},Math.max(8e3,pause-Date.now()))}
 function flush(){const a=auth(),body=a&&seen&&pack(merge(seen,local()));if(body&&body.length<6e4){clearTimeout(timer);timer=0;call('/'+a.id,a.token,{method:'PATCH',body,keepalive:true}).then(()=>{when=Date.now()},()=>soon())}else now()}
 async function connect(text){text=text.trim();const c=text.match(/^gbi1\.([0-9a-f]{20,64})\.([\w-]{20,255})$/),token=c?c[2]:text;let id=c?c[1]:'',made=false;
  if(!/^(github_pat_|ghp_)\w{20,}$/.test(token))throw Error('That does not look like a GitHub key or a code from your other computer.');
  try{if(id)await call('/'+id,token);else{id=(await call('?per_page=100',token)).find(g=>g.files?.[FILE])?.id;if(!id){id=(await call('',token,{method:'POST',body:JSON.stringify({description:'GCSE biology revision progress',public:false,...JSON.parse(pack(local()))})})).id;made=true}}}
  catch(e){throw Error(e.status===401?'GitHub did not accept that key. Copy it again, all of it.':e.status===403||e.status===404?'That key cannot save gists. Make a new one with the link above.':'Could not reach GitHub. Check the connection and try again.')}
  LS.setItem(AUTH,JSON.stringify({token,id}));pause=0;await now();return made}
 const off=()=>{LS.removeItem(AUTH);say('off')},code=()=>{const a=auth();return a?`gbi1.${a.id}.${a.token}`:''};
 const text=()=>({off:'Sync is off',busy:when?'Synced':'Syncing',on:'Synced',wait:'Waiting to sync',stop:'Sync needs attention'})[state];
 addEventListener('DOMContentLoaded',()=>{if(auth())now()});
 document.addEventListener('visibilitychange',()=>{if(!auth()||state==='stop')return;if(!document.hidden)now();else if(timer)flush()});
 addEventListener('online',()=>{pause=0;if(auth())now()});
 setInterval(()=>{if(!document.hidden&&auth()&&state!=='stop'&&!timer&&Date.now()>pause)now()},45e3);
 return{stamp,local,merge,apply,tidy,now,connect,off,code,text,get state(){return state},get why(){return why},get when(){return when}}
})();
document.addEventListener('DOMContentLoaded',()=>{
 const b=$('.themebtn'),f=()=>{const t=document.documentElement.dataset.theme==='dark'?'Light mode':'Dark mode';b.title=t;b.setAttribute('aria-label',t)};f();
 b.onclick=()=>{const t=document.documentElement.dataset.theme==='dark'?'light':'dark';GBI.set('theme',t);Motion.swap(b,()=>{theme(t);f();dispatchEvent(new Event('gbi-theme'))})};
 const c=()=>{const e=$('.syncchip');e.dataset.s=Sync.state;e.textContent=Sync.text();e.title=Sync.why};addEventListener('gbi-sync',c);c();
 const d=()=>{const n=daysTo(),e=$('.cd');e.hidden=n===null||n<0;e.innerHTML=n===0?'<b>Exam today</b>':`<b>${n}</b> ${n===1?'day':'days'} left`};d();const f2=()=>{const s=GBI.streak(),e=$('.stc');e.hidden=!s.n;$('b',e).textContent=s.n;$('.flame',e).dataset.s=s.done?'on':'wait';e.title=s.done?'Done for today':'Not done yet today';$('.vh',e).textContent=` day streak. ${e.title}.`};f2();['storage','gbi-day','focus'].forEach(k=>addEventListener(k,f2));addEventListener('storage',d);addEventListener('gbi-exam',d);
});
// the soft light on the still drawings: one gradient for each material, in the colour that the stylesheet gives it
const MAT='nuc:var(--hue) 22;cyt:var(--hue) 15;wall:#5f9e4a 45;vac:#3f8fd0 22;nucl:#7a5cc0 50;mito:#dd6b35 62;chl:#4fa345;enz:#d9a521 70;myel:#d9a521 45;lig:#8a5a2a 60;wat:#3f8fd0 24;slide:#3f8fd0 45;lamp:#f6d458;pnk:#e0559b 42;rbc:#cf3f3a;epi:#5f9e4a 22;pal:#5f9e4a 36;guard:#5f9e4a 62;fila:#cf3f3a 42;veg:#e8892a 70;bod:#dca67c 30;gld:#d9a521 62;liv:#8f3b2e 78;sto:#d9605a 66;gal:#3f9d54;mus:#c0504a 62;bR:#d8453f 78;bB:#4a6fc4 70;lng:#e58aa0 56;bodb:#d9a521 36;vout:var(--mut) 22;elas:#d9a521 55;fat:#e8c23a 74;alv:#6fb7d8 45;riba:var(--mut) 26;plm:#e8c23a 28;wbc:#7a5cc0 20;plt:#7a4fc4;ez:#3f8fd0 54;subs:#e8892a 66;clr:#3f8fd0 9;tmc:#9a3fae 52;phc:#e8892a 45;wtf:#3f8fd0 30;lf:#4fa345 80;crown:#4fa345 72;wood:#e8c89a 80;met:var(--mut) 34;cell2:var(--mut);zbac:#d98a2b 62;zbaR:#c23b5a 72;zvir:#c23b5a 58;zmuc:#9cc24a 40;zab:#2f78c4 62;zag:#c23b5a 76;zger:#d98a2b 52;zmos:var(--mut) 80;zmou:var(--mut) 34;zhyb:#7a5cc0 26;zlfg:#4f9a3f 80;zlfy:#e6cf4a 78;zlfs:#cfc34c 72;zlfn:#b9cf7a 66;zaph:#8fc23a 74;zstm:#5f9e4a 52;zthn:#8a5a2a 60;ysun:#f6b92b;ymoo:#8f9fd0 60;ypal:#e8dfa8 80;ybea:#c9a15a 72;ybal:#e0567a 70;yglc:var(--hue2) 60;yfat:#f6b92b 60;ymus:#d8605a 54;yliv:#a4553f 60;ygr:#4f9a3f 78;ywh:#f3efd6 88;ypet:#e0567a 62;kcy2:#3f8fd0 13;kgry:#b98aa0 46;kski:#e0a888 40;kbra:#e39aa4 60;kmid:#e8c9a8 55;kcer:#c98a5a 58;kmed:#d9b04a 62;khur:#c62828 62;kjel:#9cc7e6 24;kcor:#7fc0e0 42;kopt:#e5c054 66;kcil:#c0504a 56;kiri:#4c7fb0 72;klen:#6fb7d8 46;kirf:#4c86a8 74;kkid:#a4493f 70;kutf:#d0708a 58;kbla:#e5c054 52;kfil:#e5c054 20;kblo:#d8453f 24;kpro:#7a4fc4;kegg:#e8a013;kegg2:#e8a013 50;ksho:#7fb84a 60;ghyd:#e8a45c 52;gpho:#e8b62a 70;gsug:var(--mut) 26;glf:#5fae4c 78;gcal:#cbd88a 80;gpot:#c96f43 62;gflw:#e8c53a 80;gfos:#efe6d2 70;gmes:#e8b62a 46;grib:#7a5cc0 26;gcar:var(--mut) 40;gcob:#5f9e4a 40;gfis:#8fb0b8 62;epe:color-mix(in srgb,#fff 82%,#e0a0c0);emos:#4a9a42 78;eclo:var(--mut) 22;etnk:var(--mut) 34;eslu:#8a6a3a 56;eban:#f0cf3a 74;skn:#e8b48c 84;nrb:#6fae86 52;rwd:#e8c98a 70;mitn:#f0a27c 60';
document.addEventListener('DOMContentLoaded',()=>{const g=MAT.split(';').map(m=>{const[k,v]=m.split(':'),[c,n]=v.split(' ');return`<radialGradient id="m-${k}" class="mg" cx=".36" cy=".26" r=".86" style="--m:${n?`color-mix(in srgb,${c} ${n}%,var(--bg))`:c}"><stop/><stop offset=".5"/><stop offset="1"/></radialGradient>`}).join('')+[['hB','#4a6fc4 70'],['hR','#d8453f 78']].map(([k,v])=>`<linearGradient id="m-${k}" gradientUnits="userSpaceOnUse" x1="100" y1="112" x2="146" y2="222" style="--m:color-mix(in srgb,${v}%,var(--bg))"><stop style="stop-color:var(--m)"/><stop offset="1" style="stop-color:color-mix(in srgb,var(--m) 74%,#1b1030)"/></linearGradient>`).join('');document.body.insertAdjacentHTML('beforeend',`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${g}</defs></svg>`)});
