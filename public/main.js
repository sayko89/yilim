{
const $=i=>document.getElementById(i);
const el=(t,p={},...k)=>{const e=document.createElement(t);for(const a in p)a in e?e[a]=p[a]:e.setAttribute(a,p[a]);e.append(...k);return e};
const pic=(id,p)=>{const i=el('img',p);yilimPhoto.url(id).then(u=>i.src=u).catch(()=>i.remove());return i};
const pad=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parse=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)},plus=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const fmt=(d,o)=>d.toLocaleDateString('tr-TR',o),now=()=>iso(new Date());
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);

/* ---- kayıt ---- */
const items=new Map(),busy=new Map();
let col=null,assets=null,ready=false,local=false;
const status=t=>$('sync').textContent=t;
const all=k=>[...items].filter(([,v])=>v.k===k).map(([id,v])=>({id,...v})).sort((a,b)=>(a.t||0)-(b.t||0));
const prefs=()=>items.get('prefs')||{};
function flush(id){
  if(local){try{localStorage.yilim=JSON.stringify([...items]);status('Bu cihazda kayıtlı')}catch{status('Kaydedilemiyor')}return}
  if(busy.has(id)){busy.set(id,'again');return}
  busy.set(id,'run');status('Kaydediliyor');
  (async()=>{
    const write=()=>{const v=items.get(id);return v?col.doc(id).set(v):col.doc(id).delete()};
    let ok=true;
    try{await write()}catch(e){
      if(e?.code==='unavailable'){await new Promise(r=>setTimeout(r,800+Math.random()*800));try{await write()}catch{ok=false}}else ok=false}
    const again=busy.get(id)==='again';busy.delete(id);
    if(again)flush(id);else if(!ok){status('Kaydedilemedi');toast('Son değişiklik kaydedilemedi. Tekrar dener misin?')}else if(!busy.size)status('Kayıtlı');
  })();
}
function put(id,v){if(!ready){toast('Veriler yükleniyor, birazdan tekrar dene.');return false}v?items.set(id,JSON.parse(JSON.stringify(v))):items.delete(id);render();flush(id);return true}
const patch=(id,p)=>{const v=items.get(id);return v&&put(id,{...v,...p})};
const who=()=>sets[prefs().who]?prefs().who:'ogrenci';
const pref=p=>put('prefs',{...prefs(),k:'prefs',...p});

/* ---- bildirim ---- */
let tt,after=null;
function toast(msg,undo,later){after?.();after=later||null;const t=$('toast');t.hidden=false;t.firstChild.textContent=msg;t.style.paddingRight=undo?'':'20px';t.lastChild.hidden=!undo;
  t.lastChild.onclick=()=>{after=null;undo();t.hidden=true};clearTimeout(tt);tt=setTimeout(()=>{t.hidden=true;after?.();after=null},6000)}
function remove(id,msg,later){const v=items.get(id);if(v&&put(id,null))toast(msg,()=>put(id,v),later)}

/* ---- tek satırlık soru ---- */
let answer=null;
function ask(label,val,max,cb){$('alabel').textContent=label;$('atext').value=val;$('atext').maxLength=max;answer=cb;$('adlg').showModal()}
$('aform').onsubmit=e=>{e.preventDefault();const v=$('atext').value.trim();if(!v||answer(v)!==false){$('adlg').close();$('atext').value=''}};
$('acancel').onclick=()=>$('adlg').close();

/* ---- üst bölüm ---- */
const looks={leopar:'Leopar',puantiye:'Puantiye',ekose:'Ekose',gece:'Gece'};
$('look').onclick=()=>{const k=Object.keys(looks);pref({look:k[(k.indexOf(prefs().look||'leopar')+1)%k.length]})};
const intro=()=>{$('oname').value=prefs().name||'';for(const e of $('who').querySelectorAll('input'))e.checked=e.value===(prefs().who||'ogrenci');if(!$('odlg').open)$('odlg').showModal()};
$('rename').onclick=intro;
$('oform').onsubmit=e=>{e.preventDefault();if(pref({name:$('oname').value.trim(),who:$('who').querySelector(':checked').value}))$('odlg').close()};
let asked=false;const welcome=()=>{if(ready&&!asked){asked=true;if(!prefs().who)intro()}};
const YEAR=new Date().getFullYear()+(new Date().getMonth()===11?1:0);
const dayDoc=d=>items.get('day-'+d)||{k:'day',c:{}};
const setDay=(d,p)=>put('day-'+d,{...dayDoc(d),...p});
function tick(d,id){const c={...dayDoc(d).c};c[id]?delete c[id]:c[id]=1;return setDay(d,{c})}
function auto(id,save){const e=$(id);let t;e.addEventListener('input',()=>{const v=e.value,ctx=save.at?.();clearTimeout(t);t=setTimeout(()=>save(v,ctx),600)})}
auto('word',v=>pref({word:v}));auto('self',v=>pref({self:v}));
const si=(v,d)=>setDay(d,{intent:v});si.at=now;auto('intent',si);
const sf=(v,i)=>{const f=[...(prefs().folders||Array(6).fill(''))];f[i]=v.trim();pref({folders:f})};sf.at=()=>open;auto('fname',sf);
const fill=(id,v)=>{const e=$(id);if(document.activeElement!==e)e.value=v||''};
function streak(){const h=all('habit').map(x=>x.id),ok=d=>{const c=dayDoc(iso(d)).c||{};return h.some(i=>c[i])};let d=new Date(),n=0;if(!ok(d))d=plus(d,-1);while(ok(d)&&n<999){n++;d=plus(d,-1)}return n}

/* ---- vizyon panosu ---- */
const art=[
 {x:15,y:42,w:22,r:-4,fr:1,s:'<svg viewBox="0 0 120 140"><rect width="120" height="140" fill="#f7b79c"/><circle cx="78" cy="52" r="19" fill="#fff0cf"/><path d="M0 92Q30 60 58 86T120 74V140H0Z" fill="#c76f7d"/><path d="M0 112Q40 88 74 108T120 100V140H0Z" fill="#7d3350"/></svg>'},
 {x:40,y:32,w:26,r:3,s:'<svg viewBox="0 0 160 110"><rect width="160" height="110" fill="#2c2850"/><g fill="#fff3c9"><circle cx="24" cy="18" r="1.6"/><circle cx="60" cy="30" r="1.2"/><circle cx="132" cy="20" r="1.8"/><circle cx="110" cy="42" r="1.1"/></g><path d="M0 84Q50 52 92 62T160 80V110H0Z" fill="#4b3f78"/><path d="M89 62l2-34h1l1-14h1l1 14h1l2 34Z" fill="#f3b8cb"/><ellipse cx="93.500" cy="33" rx="8" ry="4" fill="#ffdfe8"/><path d="M0 92h12V80h14v10h12V76h16v14h18v-8h14v10h20V80h16v10h14V78h12v12h12v20H0Z" fill="#1b1836"/><g fill="#ffd98a"><path d="M15 84h3v3h-3zM42 82h3v3h-3zM48 88h3v3h-3zM112 85h3v3h-3zM138 83h3v3h-3zM80 87h3v3h-3z"/></g></svg>'},
 {x:49,y:75,w:21,r:-2,n:String(YEAR)},
 {x:69,y:42,w:20,r:-3,fr:1,s:'<svg viewBox="0 0 120 120"><rect width="120" height="120" fill="#e9d7f0"/><rect y="82" width="120" height="38" fill="#b98a72"/><rect x="28" y="38" width="62" height="42" rx="4" fill="#5b4a63"/><rect x="33" y="43" width="52" height="32" fill="#fbe3ea"/><path d="M22 82h74l5 6H17Z" fill="#8d7a96"/><path d="M39 52h22M39 58h34M39 64h16" stroke="#a3163f" stroke-width="3"/><path d="M99 70h13v14a5 5 0 0 1-5 5h-3a5 5 0 0 1-5-5Z" fill="#fff"/><path d="M103 64q-3-5 1-9M109 64q-3-5 1-9" stroke="#fff" stroke-width="2" fill="none"/></svg>'},
 {x:88,y:63,w:19,r:5,s:'<svg viewBox="0 0 110 150"><rect width="110" height="150" fill="#f6cf6d"/><path d="M0 104H110V150H0Z" fill="#a82a1f"/><path d="M36 74h38l-6 44H42Z" fill="#fff7ee"/><g stroke="#56753f" stroke-width="3" fill="none"><path d="M50 76Q46 54 36 42M55 76V34M60 76Q66 56 76 46"/></g><g fill="#d6456f"><circle cx="35" cy="38" r="11"/><circle cx="77" cy="42" r="11"/></g><circle cx="55" cy="27" r="13" fill="#8a1f43"/><g fill="#ffdce6"><circle cx="35" cy="38" r="4"/><circle cx="77" cy="42" r="4"/><circle cx="55" cy="27" r="4.500"/></g></svg>'},
 {x:20,y:84,w:17,r:4,n:'Bu yıl benim'}];
let sel=null,drag=null;
const place=(e,p)=>{e.style.cssText=`left:${p.x}%;top:${p.y}%;--w:${p.w};--r:${p.r}deg`};
const pins=()=>all('pin').sort((a,b)=>a.z-b.z);
const nodes=new Map();
function drawBoard(){
  if(drag)return;
  const p=pins(),b=$('board');if(sel&&!items.has(sel))sel=null;
  $('edit').hidden=!sel;
  $('bhint').textContent=!p.length?'Örnek bir pano. Fotoğraf ekleyince Yılım ona bakar, hedefini anlamaya çalışır ve emin değilse sana sorar.':sel?'Seçili parçayı sürükleyebilir ya da aşağıdan düzenleyebilirsin.':'Taşımak ya da düzenlemek için bir parçaya dokun.';
  if(!p.length){nodes.clear();if(!b.querySelector('.art'))b.replaceChildren(...art.map(a=>{const e=el('div',{className:'pin art'+(a.fr?' fr':'')+(a.n?' note':'')});a.n?e.textContent=a.n:e.innerHTML=a.s;place(e,a);return e}));return}
  b.querySelectorAll('.art').forEach(e=>e.remove());
  for(const[id,e]of nodes)if(!items.has(id)){e.remove();nodes.delete(id)}
  p.forEach((q,i)=>{let e=nodes.get(q.id);
    if(!e){e=el('button',{type:'button'});if(q.a)e.append(pic(q.a,{alt:'Vizyon panosu fotoğrafı',draggable:false}));else e.textContent=q.text;grab(e,q.id);nodes.set(q.id,e);b.append(e)}
    e.className='pin'+(q.fr&&q.a?' fr':'')+(q.a?'':' note')+(q.id===sel?' sel':'');place(e,q);e.style.zIndex=i+1});
}
function grab(e,id){
  e.onclick=()=>{if(sel!==id){sel=id;drawBoard()}};
  e.onpointerdown=v=>{if(sel!==id)return;const q=items.get(id);drag={x:v.clientX,y:v.clientY,q,n:null};e.setPointerCapture(v.pointerId)};
  e.onpointermove=v=>{if(!drag)return;const r=$('board').getBoundingClientRect(),c=n=>Math.max(3,Math.min(97,n));drag.n={x:c(drag.q.x+(v.clientX-drag.x)/r.width*100),y:c(drag.q.y+(v.clientY-drag.y)/r.height*100)};place(e,{...drag.q,...drag.n})};
  e.onpointerup=e.onpointercancel=()=>{const n=drag?.n;drag=null;if(n)patch(id,n);else drawBoard()};
  e.onkeydown=v=>{const m={ArrowLeft:[-2,0],ArrowRight:[2,0],ArrowUp:[0,-2],ArrowDown:[0,2]}[v.key];if(m&&sel===id){v.preventDefault();const q=items.get(id);patch(id,{x:q.x+m[0],y:q.y+m[1]})}};
}
$('board').addEventListener('click',e=>{if(e.target===$('board')&&sel){sel=null;drawBoard()}});
const top_=()=>Math.max(0,...pins().map(p=>p.z))+1;
const spot=()=>{const n=pins().length;return{x:[20,50,78,34,66][n%5],y:[36,42,38,70,68][n%5],r:[-4,3,-2,5,-3][n%5],z:top_(),t:Date.now()}};
$('edit').onclick=e=>{const a=e.target.dataset.a,q=items.get(sel);if(!a||!q)return;
  if(a==='scan')return rescan(sel,q);
  if(a==='del'){const id=sel;sel=null;remove(id,'Panodan kaldırıldı',q.a?()=>assets?.delete(q.a).catch(()=>{}):null)}
  else patch(sel,a==='frame'?{fr:!q.fr}:a==='big'?{w:Math.min(60,q.w*1.15)}:a==='small'?{w:Math.max(8,q.w/1.15)}:a==='turn'?{r:q.r>=20?-20:q.r+5}:{z:top_()})};
$('addnote').onclick=()=>ask('Panoya not',"",60,v=>{const id=uid();if(!put(id,{k:'pin',text:v,w:22,...spot()}))return false;sel=id;drawBoard()});
$('addpic').onclick=()=>{if(!ready)return toast('Veriler yükleniyor, birazdan tekrar dene.');if(!assets)return toast('Fotoğraf ekleme bu görünümde kapalı. Sayfayı yenile.');if(pins().filter(p=>p.a).length>=40)return toast('Panoda en fazla 40 fotoğraf olabilir. Yer açmak için birini kaldır.');$('picfile').click()};
$('picfile').onchange=async e=>{const fs=[...e.target.files];e.target.value='';
  for(const f of fs){try{toast('Fotoğraf yükleniyor…');
    const bm=await createImageBitmap(f),s=Math.min(1,1000/Math.max(bm.width,bm.height)),c=el('canvas',{width:Math.round(bm.width*s),height:Math.round(bm.height*s)});
    c.getContext('2d').drawImage(bm,0,0,c.width,c.height);
    const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.85)),up=await assets.upload(blob);
    sel=null;const id=uid();if(put(id,{k:'pin',a:up.id,fr:true,w:c.width>c.height?26:19,...spot()})){toast('Fotoğraf eklendi');queue.push({pin:id,blob});nextScan()}
  }catch{toast('Bu fotoğraf yüklenemedi. JPEG ya da PNG olarak dene.')}}};

/* ---- fotoğraftan hedefe ---- */
let samp=Promise.resolve(null),scanning=false,ctl=null;const queue=[];
const kinds={count:'Sayarak ilerle',habit:'Haftada belli gün',steps:'Adım adım'};
const str=(v,n)=>String(v??'').replace(/\s+/g,' ').trim().slice(0,n);
function norm(g){const kind=kinds[g?.kind]?g.kind:'steps',title=str(g?.title,80);if(!title)return null;
  const n=Math.round(+g.target)||0;return{title,kind,target:kind==='habit'?Math.min(7,Math.max(1,n||3)):Math.min(1e7,Math.max(1,n||12)),unit:kind==='habit'?'gün':str(g.unit,20)||'kez',steps:kind==='steps'?(Array.isArray(g.steps)?g.steps:[]).map(x=>str(x,90)).filter(Boolean).slice(0,8):[]}}
const sub=g=>g.kind==='count'?`Yıl sonuna kadar ${g.target.toLocaleString('tr-TR')} ${g.unit}`:g.kind==='habit'?`Haftada ${g.target} gün`:g.steps.length+' adım';
const fails={rate_limited:'Şu an yoğunluk var. Biraz sonra tekrar deneyebilir ya da hedefi kendin yazabilirsin.',no_consent:'Fotoğraf taramayı açmadın. Sorun değil, hedefini kendin yazabilirsin.',upstream_error:'Tarama çalışmadı. Bağlantını kontrol edip fotoğrafa dokunarak yeniden dene ya da hedefini kendin yaz.',image_rejected:'Bu fotoğraf taranamadı. Hedefini kendin yazabilirsin.'};
const say=t=>el('p',{textContent:t}),title=t=>el('h2',{textContent:t}),btn=(t,f,c='')=>el('button',{type:'button',className:c,textContent:t,onclick:f}),row=(...b)=>el('div',{className:'row',style:'justify-content:end'},...b);
let job=null;
function show(...k){$('sbody').replaceChildren(...job?.url?[el('img',{src:job.url,alt:'Eklediğin fotoğraf'})]:[],...k);if(!$('sdlg').open)$('sdlg').showModal()}
function finish(){ctl?.abort();ctl=null;if(job?.url?.startsWith('blob:'))URL.revokeObjectURL(job.url);job=null;scanning=false;if($('sdlg').open)$('sdlg').close();setTimeout(nextScan,250)}
$('sdlg').addEventListener('cancel',e=>{e.preventDefault();finish()});
function nextScan(){if(scanning||!queue.length)return;scanning=true;const q=queue.shift();job={...q,url:q.blob?URL.createObjectURL(q.blob):null};look()}
async function look(text){
  const mine=job,c=ctl=new AbortController();
  show(title(text?'Hedefini hazırlıyorum':'Fotoğrafına bakıyorum'),say(job.blob&&!text?'Tarama bu cihazda yapılıyor. İlk seferde tarayıcı araç indiği için biraz sürebilir.':'Birkaç saniye sürebilir.'),el('progress'),row(btn('Kendim yazayım',()=>{c.abort();form()}),btn('Vazgeç',finish)));
  const s=await samp;if(job!==mine||c.signal.aborted)return;
  if(!s)return form(null,'Fotoğraf tarama bu görünümde kapalı. Hedefini kendin yazabilirsin.');
  try{
    const a=await s.json({who:who(),year:YEAR,titles:all('dream').map(d=>d.title),text:text||'',note:text?'':job.note||''},{signal:c.signal,image:job.blob});
    if(job!==mine||c.signal.aborted)return;
    const G=(Array.isArray(a?.goals)?a.goals:[]).map(norm).filter(Boolean).slice(0,4);job.seen=str(a?.seen,120);
    if(!G.length)return unsure([],'Bu fotoğraf senin için neyi anlatıyor?');
    text||(+a.sure>=.75&&G.length===1)?sure(G[0]):unsure(G,str(a.question,160)||'Bu fotoğraf senin için neyi anlatıyor?');
  }catch(e){if(job!==mine||e?.code==='cancelled')return;form(null,fails[e?.code]||'Fotoğrafı şu an anlayamadım. Hedefini kendin yazabilirsin.')}
}
function sure(g){show(title(g.title),say((job.seen?`Gördüğüm: ${job.seen}. `:'')+'Hedefin bu mu?'),el('p',{className:'soft',textContent:sub(g)}),...g.steps.length?[el('ul',{},...g.steps.map(x=>el('li',{textContent:'• '+x})))]:[],row(btn('Başka bir şey',()=>unsure([],'Bu fotoğraf senin için neyi anlatıyor?')),btn('Düzenle',()=>form(g)),btn('Evet, bu',()=>keep(g),'main')))}
function unsure(G,q){const i=el('input',{id:'swhy',maxLength:200,placeholder:'Kendi cümlenle yaz',ariaLabel:'Bu ne anlatıyor'});const go=()=>{const v=i.value.trim();if(v)look(v);else i.focus()};i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();go()}};
  show(title('Emin olamadım'),say(q),...G.map(g=>el('button',{type:'button',className:'opt',onclick:()=>sure(g)},g.title,el('small',{textContent:sub(g)}))),i,row(btn('Hedef değil, sadece pano için',finish),btn('Devam',go,'main')))}
function form(g,msg){
  const old=job.dream?items.get(job.dream):null;g=g||old||{title:'',kind:'count',target:12,unit:'',steps:[]};
  const T=el('input',{id:'gt',maxLength:80,value:g.title}),K=el('select',{id:'gk'},...Object.entries(kinds).map(([v,t])=>new Option(t,v,false,v===g.kind))),N=el('input',{id:'gn',type:'number',min:1,inputMode:'numeric',value:g.target}),U=el('input',{id:'gu',maxLength:20,value:g.unit,placeholder:'kitap, lira, ülke…'}),S=el('textarea',{id:'gs',rows:5,value:(g.steps||[]).map(x=>x.t??x).join('\n')});
  const l=(t,x)=>el('label',{},t,x),ln=l('Hedef sayı',N),lu=l('Birim',U),ls=l('Adımlar, her satıra bir tane',S);
  const sw=()=>{const k=K.value;ln.hidden=k==='steps';lu.hidden=k!=='count';ls.hidden=k!=='steps';ln.firstChild.data=k==='habit'?'Haftada kaç gün (1-7)':'Yıl sonuna kadar kaç';};K.onchange=sw;
  show(title(old?'Hedefi düzenle':'Hedefini yaz'),...msg?[say(msg)]:[],l('Hedef',T),l('Nasıl takip edelim?',K),ln,lu,ls,row(btn('Vazgeç',finish),btn('Kaydet',()=>{const x=norm({title:T.value,kind:K.value,target:N.value,unit:U.value,steps:S.value.split('\n')});if(!x)return T.focus();keep(x)},'main')));sw();
}
function keep(g){
  if(job.dream){const o=items.get(job.dream);if(!o)return finish();const steps=g.steps.map(t=>(o.steps||[]).find(x=>x.t===t)||{t,d:''});if(put(job.dream,{...o,...g,steps}))finish();return}
  const id=uid();if(!put(id,{k:'dream',...g,steps:g.steps.map(t=>({t,d:''})),pin:job.pin||'',y:YEAR,start:now(),log:{},on:false,t:Date.now()}))return;
  show(title('Kaydettim'),say(`“${g.title}” hedefini yıl içinde takip edebileceğin bir panoya çevirip burada durmasını ister misin?`),row(btn('Şimdilik kalsın',finish),btn('Evet, panoya çevir',()=>{if(patch(id,{on:true})){finish();$('tsec').scrollIntoView({block:'start'})}},'main')));
}
async function rescan(id,q){const d=all('dream').find(x=>x.pin===id);if(d)return editDream(d.id);
  if(scanning)return;if(!q.a){queue.push({pin:id,note:q.text});return nextScan()}
  try{queue.push({pin:id,blob:await yilimPhoto.blob(q.a)});nextScan()}
  catch{scanning=true;job={pin:id};form(null,'Fotoğraf okunamadı. Hedefini kendin yazabilirsin.')}}
function editDream(id){if(scanning)return;scanning=true;job={dream:id};form()}
$('tnew').onclick=()=>{if(scanning)return;scanning=true;job={};form()};

/* ---- yıl panosu ---- */
const total=d=>Object.values(d.log||{}).reduce((a,b)=>a+b,0);
function logAdd(id,day,n){const o=items.get(id),log={...o.log};const v=Math.round(((log[day]||0)+n)*100)/100;v>0?log[day]=v:delete log[day];return patch(id,{log})&&o}
function bars(d){const a=[],L=d.kind==='steps'?d.steps.reduce((m,x)=>(x.d&&(m[x.d]=(m[x.d]||0)+1),m),{}):d.log||{},[sy,sm]=d.start.split('-').map(Number);
  for(let y=sy,m=sm;y<d.y||y===d.y&&m<=12;m>11?(y++,m=1):m++){const k=y+'-'+pad(m);a.push([fmt(new Date(y,m-1,1),{month:'long'}),Object.entries(L).reduce((t,[x,v])=>t+(x.startsWith(k)?v:0),0)])}
  const mx=Math.max(1,...a.map(x=>x[1]));return el('div',{className:'bars',role:'img',ariaLabel:'Aylara göre ilerleme: '+a.map(x=>x[0]+' '+x[1]).join(', ')},...a.map(([n,v])=>el('span',{title:n+': '+v},el('i',{className:v?'':'no',style:`height:${v/mx*36}px`}),n[0].toLocaleUpperCase('tr'))))}
function card(d){
  const a=items.get(d.pin)?.a,k=[],num=n=>n.toLocaleString('tr-TR'),end=new Date(d.y,11,31),mon=Math.max(1,Math.ceil((end-new Date())/2629800000));
  if(d.kind==='count'){const t=total(d),left=Math.max(0,d.target-t);k.push(el('div',{className:'big'},num(t),el('small',{textContent:` / ${num(d.target)} ${d.unit}`})),say(left?`Yıl sonuna ayda yaklaşık ${num(Math.ceil(left/mon))} ${d.unit} yeter.`:'Hedefine ulaştın.'),bars(d),
    el('div',{className:'row'},btn('+1',()=>{const o=logAdd(d.id,now(),1);if(o)toast('Eklendi',()=>put(d.id,o))},'main'),btn('Miktar gir',()=>ask(`Kaç ${d.unit} ekleyelim?`,'',12,v=>{const n=+v.replace(/\./g,'').replace(',','.');if(!(n>0)){toast('Sıfırdan büyük bir sayı yaz.');return false}const o=logAdd(d.id,now(),n);if(!o)return false;toast('Eklendi',()=>put(d.id,o))}))))}
  else if(d.kind==='habit'){const t=new Date(),m=plus(t,-((t.getDay()+6)%7)),W=Array.from({length:7},(_,i)=>iso(plus(m,i))),n=W.filter(x=>d.log?.[x]).length;
    k.push(el('div',{className:'big'},String(n),el('small',{textContent:` / ${d.target} gün bu hafta`})),say(n>=d.target?'Bu haftanın hedefi tamam.':`Bu yıl toplam ${total(d)} gün.`),el('div',{className:'wk'},...W.map(x=>el('button',{type:'button',className:d.log?.[x]?'on':'',disabled:x>now(),ariaPressed:String(!!d.log?.[x]),ariaLabel:fmt(parse(x),{weekday:'long'}),textContent:fmt(parse(x),{weekday:'short'}),onclick:()=>logAdd(d.id,x,d.log?.[x]?-1:1)}))),bars(d))}
  else{const n=d.steps.filter(x=>x.d).length,nx=d.steps.find(x=>!x.d);k.push(el('div',{className:'big'},String(n),el('small',{textContent:` / ${d.steps.length} adım`})),say(!d.steps.length?'İlk adımı ekleyerek başla.':nx?'Sıradaki: '+nx.t:'Bütün adımlar tamam.'),
    ...d.steps.map((x,i)=>el('div',{className:'task'},el('label',{},el('input',{type:'checkbox',checked:!!x.d,onchange:()=>patch(d.id,{steps:d.steps.map((y,j)=>j===i?{...y,d:y.d?'':now()}:y)})}),el('span',{className:x.d?'done':'',textContent:x.t})))),
    el('div',{className:'row',style:'margin-top:8px'},btn('Adım ekle',()=>ask('Yeni adım','',90,v=>patch(d.id,{steps:[...d.steps,{t:v,d:''}]}))),...nx?[btn('Sıradakini bugüne ekle',()=>{if(put(uid(),{k:'task',text:nx.t,day:now(),rep:false,f:null,done:false,star:true,t:Date.now()}))toast('Bugünün işlerine eklendi')})]:[]))}
  return el('article',{className:'tr'},...a?[pic(a,{alt:''})]:[],el('div',{},el('h3',{textContent:d.title}),...k,el('div',{className:'row',style:'margin-top:12px'},btn('Düzenle',()=>editDream(d.id)),btn('Panodan çıkar',()=>{if(patch(d.id,{on:false}))toast('Panodan çıkarıldı',()=>patch(d.id,{on:true}))}))))}
function drawTracks(){const D=all('dream'),on=D.filter(d=>d.on),off=D.filter(d=>!d.on);
  $('tracks').replaceChildren(...on.length?on.map(card):[el('p',{className:'soft',style:'grid-column:1/-1',textContent:off.length?'Aşağıdaki isteklerinden birini panoya çevirebilirsin.':'Henüz takip edilen hedef yok. Vizyon panona bir fotoğraf ekleyerek başla.'})]);
  $('wishes').replaceChildren(...off.map(d=>el('div',{className:'wish'},el('span',{},el('b',{textContent:d.title}),el('small',{className:'soft',style:'display:block',textContent:sub(d)})),el('div',{className:'row'},btn('Panoya çevir',()=>patch(d.id,{on:true}),'main'),btn('Sil',()=>remove(d.id,'İstek silindi'))))))}

/* ---- temeller ---- */
let hed=false;const ideaSets={ogrenci:['Su iç','25 dk ders','20 dk dil','Kitap oku','Yürüyüş'],calisan:['Su iç','Öğle molası','20 dk öğrenme','Kitap oku','Kendime 15 dk'],ikisi:['Su iç','25 dk ders','Öğle molası','Kitap oku','Kendime 15 dk']};
$('hedit').onclick=()=>{hed=!hed;drawHabits()};
const addHabit=t=>all('habit').length>=8?(toast('Sekiz temel yeter. Birini kaldırıp yenisini ekleyebilirsin.'),false):put(uid(),{k:'habit',text:t,t:Date.now()});
$('hform').onsubmit=e=>{e.preventDefault();const v=$('htext').value.trim();if(v&&addHabit(v))$('htext').value=''};
function drawHabits(){const h=all('habit'),d=now(),c=dayDoc(d).c||{};if(!h.length)hed=false;
  $('count').textContent=h.filter(x=>c[x.id]).length+'/'+h.length;$('hedit').hidden=!h.length;$('hedit').textContent=hed?'Bitti':'Düzenle';
  $('habits').replaceChildren(...h.length?h.map(x=>hed?el('button',{className:'x',textContent:x.text+'  ×',ariaLabel:x.text+' temelini kaldır',onclick:()=>remove(x.id,'Temel kaldırıldı')}):el('button',{className:c[x.id]?'on':'',ariaPressed:String(!!c[x.id]),textContent:x.text,onclick:()=>tick(now(),x.id)}))
   :[el('span',{className:'soft',textContent:'Başlamak için birini seç:'}),...ideaSets[who()].map(t=>el('button',{textContent:'+ '+t,onclick:()=>addHabit(t)}))]);
}

/* ---- klasörler ---- */
const sets={ogrenci:['Dersler','Kariyer','Yarışmalar','Dil','Projeler','Hayat'],calisan:['İş','Kariyer','Eğitim','Para','Kendim','Hayat'],ikisi:['Ders ve iş','Kariyer','Projeler','Para','Kendim','Hayat']};
const folders=()=>{const f=prefs().folders||[];return sets[who()].map((b,i)=>f[i]||b)};
const pat=[
 ['#a3164f','<circle cx="6" cy="6" r="3.500" fill="#ffd9e6"/><circle cx="18" cy="18" r="3.500" fill="#ffd9e6"/>'],
 ['#f8dc83','<path d="M0 12H24M12 0V24" stroke="#fff6d6" stroke-width="7"/><path d="M0 12H24M12 0V24" stroke="#d99a2b" stroke-width="1"/>'],
 ['#f8cfdb','<path d="M12 19C2 12 5 5 9 6q2 .5 3 3 1-2.500 3-3c4-1 7 6-3 13Z" fill="#c4214f"/>'],
 ['#d2ab78','<g fill="none" stroke="#3f2415" stroke-width="2.600" stroke-linecap="round"><path d="M4 5q4-4 7 0M4 9q1 3 4 3M16 14q5-2 6 3M15 18q1 4 5 3"/></g><circle cx="7.500" cy="7.500" r="1.500" fill="#8c5a2e"/><circle cx="19" cy="18" r="1.500" fill="#8c5a2e"/><circle cx="19" cy="5" r="1.600" fill="#3f2415"/><circle cx="5" cy="19" r="1.600" fill="#3f2415"/>'],
 ['#c62237','<path d="M0 6H24M0 18H24M6 0V24M18 0V24" stroke="#5e0c1b" stroke-width="2.500"/><path d="M0 12H24M12 0V24" stroke="#ff9aa8" stroke-width="1"/>'],
 ['#cfc6f3','<path d="M12 3l2.500 6.500L21 12l-6.500 2.500L12 21l-2.500-6.500L3 12l6.500-2.500Z" fill="#5b469e"/>']];
let open=null;
$('folders').append(...pat.map((_,i)=>{const b=el('button',{onclick:()=>{open=i;$('fname').value=folders()[i];drawGoals();$('fdlg').showModal()}});
  b.innerHTML=`<svg viewBox="0 0 150 112" aria-hidden="true"><defs><pattern id="p${i}" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="${pat[i][0]}"/>${pat[i][1]}</pattern></defs><path d="M4 14A10 10 0 0 1 14 4H52q6 0 9 5l5 8H136a10 10 0 0 1 10 10V98a10 10 0 0 1-10 10H14A10 10 0 0 1 4 98Z" fill="url(#p${i})"/><path d="M4 32H146" stroke="#fff" stroke-opacity=".55" stroke-width="2"/></svg><b></b><small></small>`;return b}));
const goalsOf=i=>all('goal').filter(g=>g.f===i),gstat=g=>g.length?`${g.filter(x=>x.done).length}/${g.length} hedef`:'Henüz boş';
function drawFolders(){const f=folders();[...$('folders').children].forEach((b,i)=>{b.children[1].textContent=f[i];b.children[2].textContent=gstat(goalsOf(i))});
  const s=$('tfolder'),k=['Klasörsüz',...f];if(s.options.length!==k.length)s.replaceChildren(...k.map((n,i)=>new Option(n,i?i-1:'')));else k.forEach((n,i)=>s.options[i].text=n)}
const line=(text,sub,done,on,del,name)=>el('div',{className:'task'},el('label',{},el('input',{type:'checkbox',checked:!!done,onchange:on}),el('span',{className:done?'done':''},text,...sub?[el('small',{textContent:sub})]:[])),el('button',{type:'button',textContent:'×',ariaLabel:name+' sil',onclick:del}));
function drawGoals(){if(open===null)return;const g=goalsOf(open);$('fstat').textContent=g.length?gstat(g)+' tamam':'Bu klasörde henüz hedef yok.';
  $('goals').replaceChildren(...g.map(x=>el('li',{},line(x.text,'',x.done,()=>patch(x.id,{done:!x.done}),()=>remove(x.id,'Hedef silindi'),x.text))))}
$('gform').onsubmit=e=>{e.preventDefault();const v=$('gtext').value.trim();if(v&&put(uid(),{k:'goal',text:v,f:open,done:false,t:Date.now()}))$('gtext').value=''};
$('fclose').onclick=()=>$('fdlg').close();

/* ---- başvurular ---- */
const stages=['Planlanıyor','Hazırlanıyor','Gönderildi','Süreçte','Kabul','Olumsuz'];
let filt='open',more=false,cur=null;
const gap=d=>Math.round((parse(d)-parse(now()))/864e5),left=d=>{const n=gap(d);return n===0?'Bugün':n===1?'Yarın':n>0?n+' gün kaldı':-n+' gün geçti'};
const apps=()=>all('app').sort((a,b)=>(a.st>3)-(b.st>3)||(a.due||'9999').localeCompare(b.due||'9999')||b.st-a.st);
$('pstage').append(...stages.map((n,i)=>new Option(n,i)));
function openApp(x){cur=x?.id||null;$('ptitle').textContent=x?'Başvuruyu düzenle':'Yeni başvuru';$('pname').value=x?.text||'';$('ptype').value=x?.type||'Staj ve iş';$('pstage').value=x?.st??0;$('pdue').value=x?.due||'';$('pnote').value=x?.note||'';$('pdel').hidden=!x;$('pdlg').showModal()}
$('padd').onclick=()=>openApp();$('pcancel').onclick=()=>$('pdlg').close();
$('pdel').onclick=()=>{$('pdlg').close();remove(cur,'Başvuru silindi')};
$('pform').onsubmit=e=>{e.preventDefault();const text=$('pname').value.trim();if(!text)return $('pname').focus();
  if(put(cur||uid(),{t:Date.now(),...items.get(cur),k:'app',text,type:$('ptype').value,st:+$('pstage').value,due:$('pdue').value,note:$('pnote').value.trim()}))$('pdlg').close()};
$('pmore').onclick=()=>{more=!more;drawApps()};
function drawApps(){const A=apps(),is={open:x=>x.st<4,end:x=>x.st>3};for(let i=0;i<4;i++)is[i]=x=>x.st===i;
  const names=[['open','Açık'],...stages.slice(0,4).map((n,i)=>[String(i),n]),['end','Sonuçlanan']];
  $('filters').replaceChildren(...names.map(([k,n])=>el('button',{className:k===filt?'on':'',ariaPressed:String(k===filt),textContent:n+' '+A.filter(is[k]).length,onclick:()=>{filt=k;more=false;drawApps()}})));
  const L=A.filter(is[filt]);$('pmore').hidden=L.length<=8;$('pmore').textContent=more?'Daha az göster':`Tümünü göster (${L.length})`;
  $('apps').replaceChildren(...L.length?(more?L:L.slice(0,8)).map(x=>{
    const s=el('select',{ariaLabel:x.text+' durumu',onchange:()=>patch(x.id,{st:+s.value})},...stages.map((n,i)=>new Option(n,i,false,i===x.st)));
    return el('div',{className:'app'+(x.st>3?' end':'')},el('button',{type:'button',className:'open',onclick:()=>openApp(x)},el('b',{textContent:x.text}),el('small',{textContent:[x.type,x.note].filter(Boolean).join(' · ')})),s,...x.due&&x.st<4?[el('span',{className:'left',textContent:fmt(parse(x.due),{day:'numeric',month:'long'})+', '+left(x.due).toLocaleLowerCase('tr')})]:[])})
    :[el('p',{className:'soft',textContent:'Burada başvuru yok.'})])}

/* ---- bugün ---- */
const note=t=>el('p',{textContent:t});
const occurs=(x,s)=>x.rep?x.day<=s&&(!x.until||s<=x.until)&&parse(x.day).getDay()===parse(s).getDay():x.day===s;
const isClass=x=>x.rep&&x.f===0;
function drop(x,s){if(x.rep&&s>x.day){const old=items.get(x.id);if(patch(x.id,{until:iso(plus(parse(s),-1))}))toast('Bu günden sonraki tekrarlar kaldırıldı',()=>put(x.id,old))}else remove(x.id,'Görev silindi')}
const toggle=(x,s)=>x.rep?tick(s,x.id):patch(x.id,{done:!x.done});
function drawNow(){const t=now(),c=dayDoc(t).c||{},T=all('task').filter(x=>occurs(x,t)),C=T.filter(isClass);
  const ok=x=>x.rep?!!c[x.id]:!!x.done,W=T.filter(x=>!isClass(x)).sort((a,b)=>!!b.star-!!a.star||ok(a)-ok(b));
  const late=all('task').filter(x=>!x.rep&&!x.done&&x.day<t).length;
  $('nclass').replaceChildren(...C.length?C.map(x=>note(x.text)):[note('Sabit bir şey yok. Haftalık planda ilk klasörü seçip “Her hafta”yı işaretleyince burada görünür.')]);
  $('ntop').replaceChildren(...W.length?W.slice(0,3).map(x=>line(x.text,'',ok(x),()=>toggle(x,now()),()=>drop(x,now()),x.text)):[note('Bugüne iş yazılmamış. Aşağıdaki haftadan ekleyebilirsin.')],...W.length>3?[note(`${W.length-3} iş daha haftalık planda.`)]:[],...late?[el('button',{textContent:`Geciken ${late} işi bugüne al`,style:'background:var(--on);color:var(--hot);margin-top:8px',onclick:()=>all('task').filter(x=>!x.rep&&!x.done&&x.day<now()).forEach(x=>patch(x.id,{day:now()}))})]:[]);
  const D=apps().filter(x=>x.st<4&&x.due&&(gap(x.due)>=0||x.st<2)).slice(0,4);
  $('ndue').replaceChildren(...D.length?D.map(x=>el('button',{type:'button',className:'due',onclick:()=>openApp(x)},el('span',{textContent:x.text}),el('span',{className:'left',textContent:left(x.due)}))):[note('Tarihli açık başvuru yok. Başvurulara son tarih ekleyince burada sayılır.')])}

/* ---- hafta ---- */
let off=0;const monday=()=>{const d=new Date();return plus(d,-((d.getDay()+6)%7)+off*7)};
$('prev').onclick=()=>{off--;drawWeek()};$('next').onclick=()=>{off++;drawWeek()};$('today').onclick=()=>{off=0;drawWeek()};
$('tday').value=now();
$('tform').onsubmit=e=>{e.preventDefault();const v=$('ttext').value.trim(),f=$('tfolder').value,day=$('tday').value||now();
  if(v&&put(uid(),{k:'task',text:v,day,rep:$('trep').checked,f:f===''?null:+f,done:false,t:Date.now()})){$('ttext').value='';$('trep').checked=false;const a=plus(new Date(),-((new Date().getDay()+6)%7));off=Math.floor(Math.round((parse(day)-a)/864e5)/7);if(new Date(a.getFullYear(),a.getMonth(),a.getDate())>parse(day)&&off>=0)off=-1;drawWeek()}};
function drawWeek(){const m=monday(),T=all('task'),f=folders(),t=now();
  $('range').textContent=fmt(m,{day:'numeric',month:'long'})+' – '+fmt(plus(m,6),{day:'numeric',month:'long',year:'numeric'});
  $('days').replaceChildren(...Array.from({length:7},(_,i)=>{const d=plus(m,i),s=iso(d),c=dayDoc(s).c||{};
    const L=T.filter(x=>occurs(x,s)),D=all('app').filter(x=>x.due===s&&x.st<4);
    return el('div',{className:s===t?'now':''},el('h3',{},fmt(d,{weekday:'long'})+' ',el('small',{textContent:fmt(d,{day:'numeric',month:'short'})})),
      ...D.map(x=>el('p',{className:'left',style:'white-space:normal;margin:4px 0;font-size:15px',textContent:'Son tarih: '+x.text})),...L.length?L.map(x=>{const e=line(x.text,[f[x.f],x.rep&&'her hafta'].filter(Boolean).join(', '),x.rep?c[x.id]:x.done,()=>toggle(x,s),()=>drop(x,s),x.text);if(!isClass(x))e.insertBefore(el('button',{type:'button',textContent:x.star?'★':'☆',ariaPressed:String(!!x.star),ariaLabel:x.text+' önemli',onclick:()=>patch(x.id,{star:!x.star})}),e.lastChild);return e}):D.length?[]:[el('p',{className:'soft',textContent:'Boş'})])}))}

function render(){const p=prefs(),h=new Date().getHours(),look=looks[p.look]?p.look:'leopar';
  document.documentElement.dataset.look=look;$('look').textContent='Tema: '+looks[look];
  $('hello').textContent=(h<5?'İyi geceler':h<12?'Günaydın':h<18?'İyi günler':'İyi akşamlar')+(p.name?', '+p.name:'');$('fixed').textContent={ogrenci:'Dersler',calisan:'Sabit işler',ikisi:'Ders ve iş'}[who()];
  $('date').textContent=fmt(new Date(),{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  $('streak').textContent=`Seri: ${streak()} gün`;
  fill('word',p.word);fill('self',p.self);fill('intent',dayDoc(now()).intent);
  for(const i of['word','self','intent'])$(i).disabled=!ready;
  drawBoard();drawHabits();drawFolders();drawGoals();drawTracks();drawApps();drawNow();drawWeek()}
let seen=now();setInterval(()=>{if(now()!==seen){seen=now();render()}},30000);

function goLocal(){status('Bağlantı kurulamadı');toast('Sunucuya ulaşılamadı. Sayfayı yenile.')}
async function boot(){
  render();
  if(!window.claude?.use)return goLocal();
  const slow=setTimeout(()=>status('Bağlantı bekleniyor'),10000);
  let db,user,id;
  try{[db,user]=await Promise.all([claude.use('db'),claude.use('user')]);id=await user?.id()}catch{}
  if(!db||!id){clearTimeout(slow);return goLocal()}
  samp=claude.use('sample').then(async x=>x&&(await x.limits().catch(()=>null))?.images?x:null).catch(()=>null);
  claude.use('assets').then(a=>assets=a).catch(()=>{});
  col=db.collection('data/users/'+id);
  col.onSnapshot(s=>{
    const got=new Set();
    for(const d of s.docs){got.add(d.id);if(!busy.has(d.id))items.set(d.id,d.data())}
    for(const k of[...items.keys()])if(!got.has(k)&&!busy.has(k))items.delete(k);
    if(!s.metadata.fromCache){clearTimeout(slow);if(!ready||!busy.size)status('Kayıtlı');ready=true}
    render();welcome()},()=>{clearTimeout(slow);ready=false;status('Bağlantı koptu');toast('Bağlantı koptu. Sayfayı kapatıp yeniden aç.');render()});
}
boot();
}
