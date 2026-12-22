// Home page, player pages, search across both competitions, and the router.
const TABS={bat:'batting',bowl:'bowling',cmp:'compare',xi:'best-xi'},MODES=Object.fromEntries(Object.entries(TABS).map(([k,v])=>[v,k]));
const RAWS={},STATE={};
// the same man under two names in the two sets of figures: Tests name -> Championship name
const ALIAS={'Ollie Robinson':'Ollie E Robinson','Mitch Hay':'Mitchell Hay'},BACK=Object.fromEntries(Object.entries(ALIAS).map(([a,b])=>[b,a]));
const main=(n,k)=>k==='county'&&BACK[n]||n; // the name a player's page uses
const toSlug=n=>'player-'+n.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
function pslug(n,k){return toSlug(main(n,k))}
let PEOPLE=new Map(); // slug -> {n, tests:[teams], county:[teams], r}
function use(k){C=COMP[k];RAW=RAWS[k];S=STATE[k]}

function loadState(k){
  use(k);let o={};try{o=JSON.parse(localStorage.getItem('cs-'+k)||'{}')||{}}catch(e){}
  S=STATE[k]=Object.assign(fresh(),o,{sort:'avg',dir:null});const ys=YEARS(),n=RAW.teams.length;
  if(!Array.isArray(S.yrs))S.yrs=[];S.yrs=S.yrs.filter(y=>ys.includes(y));if(S.from==='custom'&&!S.yrs.length)S.yrs=[ys[0]];
  if(!ys.includes(S.from)&&S.from!=='custom'&&!C.periods.some(p=>p[0]===S.from))S.from=C.def||ys[0];
  if(S.dd!==1||![0,1,2].includes(S.div)){S.div=C.ddiv||0;S.dd=1} // Division One is the default (applied once to saved settings)
  if(![0,1,2].includes(S.cdiv))S.cdiv=0;if(![1,2].includes(S.xdiv))S.xdiv=1;if(!Array.isArray(S.cmp))S.cmp=[null,null];
  if(S.where&&!['home','away'].includes(S.where)&&!RAW.grounds.includes(S.where.slice(2)))S.where='';
  if(!(Number.isInteger(S.team)&&S.team<n&&S.team>=-1))S.team=-1;
}
// work something out for a competition without touching what the reader has selected there
function peek(k,o,fn){const keep=[C,RAW,S,D,P,MIN,SS,MM];use(k);S={...fresh(),from:YEARS()[0],...o};build();const r=fn();[C,RAW,S,D,P,MIN,SS,MM]=keep;return r}

// ---------- home ----------
const short=t=>t.split(' / ').map(c=>SHORT[c]||c).join(' / ');
// the division(s) a player's Championship matches were in
const divsOf=h=>[...new Set(h.map(e=>tail(e,0)))].sort(),divTxt=h=>{const d=divsOf(h);return d.length>1?'Div 1 & 2':'Div '+d[0]};
function leaders(k,m,o){return peek(k,{mode:m,...o},()=>({rows:[...D.all[m]].sort((a,b)=>m==='bat'?b.runs-a.runs||b.avg-a.avg:b.w-a.w||a.avg-b.avg).slice(0,5).map(p=>({n:p.n,tm:p.tms,c:TC[p.tm],dv:C.divs?', '+divTxt(p.hist):'',a:p.avg,mf:p.mf,x:m==='bat'?p.runs:p.w}))}))}
const lead=(k,m,o,title,href)=>{const L=leaders(k,m,o);return `<section class="ld"><h3>${title}</h3><table><thead><tr><th class="pl">Player</th><th>${m==='bat'?'Runs':'Wkts'}</th><th>Ave</th><th>MF</th></tr></thead><tbody>${L.rows.map(r=>`<tr><td class="pl"><a class="pn" href="#${pslug(r.n,k)}">${esc(r.n)}</a><div class="sub0"><i class="sq" style="--c:${r.c}"></i>${esc(short(r.tm))}${esc(r.dv)}</div></td><td class="s">${r.x}</td><td>${f(r.a,2)}</td><td>${f(r.mf,2)}</td></tr>`).join('')}</tbody></table><p class="lnk"><a href="#${href}">All ${m==='bat'?'batters':'bowlers'}</a></p></section>`};
const xiCol=(k,o,title)=>{const x=peek(k,{mode:'xi',cap:true,...o},()=>bestXI(1));return `<section class="xic"><h3>${title}</h3><ol>${x.map(p=>`<li><a class="pn" href="#${pslug(p.n,k)}">${esc(p.n)}</a><span>${p.c?'<span class="tag">c</span> ':''}${p.wk?'<span class="tag">wk</span>':''}</span><span class="xt">${esc(short(p.tm))}</span><b>${p.v}</b></li>`).join('')}</ol></section>`};
let homeDone=false;
function home(){
  if(!homeDone){homeDone=true;const ty=peek('tests',{},()=>S.from),cy=peek('county',{},()=>S.from);
    $('hleads').innerHTML=`<div class="hc"><h2><a href="#tests-batting">Tests, ${ty}</a></h2><p class="meta">Figures to ${esc(RAWS.tests.updated)}</p><div class="two">${lead('tests','bat',{},'Most runs','tests-batting')}${lead('tests','bowl',{},'Most wickets','tests-bowling')}</div></div><div class="hc"><h2><a href="#county-batting">County Championship, ${cy}</a></h2><p class="meta">Figures to ${esc(RAWS.county.updated)}, both divisions</p><div class="two">${lead('county','bat',{},'Most runs','county-batting')}${lead('county','bowl',{},'Most wickets','county-bowling')}</div></div>`;
    $('hxi').innerHTML=xiCol('tests',{},`Tests, ${ty}`)+xiCol('county',{xdiv:1},`Division One, ${cy}`)+xiCol('county',{xdiv:2},`Division Two, ${cy}`);}
}

// ---------- player pages ----------
function indexPeople(){Object.keys(RAWS).forEach(k=>RAWS[k].teams.forEach(t=>['bat','bowl'].forEach(q=>t[q].forEach(p=>{const n=main(p.n,k),s=toSlug(n);if(!PEOPLE.has(s))PEOPLE.set(s,{s,n,r:p.r,tests:[],county:[]});const o=PEOPLE.get(s);if(!o[k].includes(t.name))o[k].push(t.name)}))))}
function playerPart(k,person){
  use(k);const nm=k==='county'&&ALIAS[person.n]||person.n,out=[];
  ['bat','bowl'].forEach(kind=>{const di=kind==='bat'?7:9,ag=kind==='bat'?aggBat:aggBowl,hs=[];let base=null;
    RAW.teams.forEach(t=>t[kind].forEach(p=>{if(p.n===nm){base=base||p;p.hist.forEach(e=>hs.push([e,t.name]))}}));if(!base)return;hs.sort((a,b)=>a[0][di]<b[0][di]?-1:1);
    const fin=h=>{const x=ag(base,h);prep({bat:kind==='bat'?[x]:[],bowl:kind==='bowl'?[x]:[]});return x},tot=fin(hs.map(h=>h[0]));if(!tot.i)return;
    const g=new Map();hs.forEach(([e,t])=>{const key=e[di].slice(0,4)+'|'+t+'|'+(C.divs?tail(e,0):'');if(!g.has(key))g.set(key,[]);g.get(key).push(e)});
    const cols=PORD[kind].map(k=>WCOLS[kind].find(c=>c[0]===k)),cells=x=>cols.map(([c,,d,fm])=>`<td class="${c==='mf'||c==='avg'?'s':''}">${c==='f10'||c==='f5'||c==='f50'||c==='h100'?x[c]:fm?esc(fm(x)):f(x[c],d)}</td>`).join('');
    const rows=[...g].reverse().map(([key,h])=>{const[y,t,dv]=key.split('|');return `<tr><td class="pl"><b>${y}</b>${k==='tests'&&person.tests.length<2?'':`<div class="sub0"><i class="sq" style="--c:${TC[t]}"></i>${esc(SHORT[t]||t)}${dv?`, Div ${dv}`:''}</div>`}</td>${cells(fin(h))}</tr>`}).join('');
    out.push(`<h3>${kind==='bat'?'Batting':'Bowling'}</h3><div class="ppg"><div class="tw"><table class="pt"><thead><tr><th class="pl">${C.divs?'Season':'Year'}</th>${cols.map(c=>`<th>${c[1]}</th>`).join('')}</tr></thead><tbody>${rows}<tr class="tot"><td class="pl"><b>Total</b></td>${cells(tot)}</tr></tbody></table></div>
<div class="fx"><div class="fxh"><h3>${cap1(C.one)} by ${C.one}</h3></div><div class="cw"><div class="cs"><svg class="ch" data-fit="1" data-pk="${k}" data-kind="${kind}" data-mode="${kind}" role="img" aria-label="${esc(person.n)}: ${kind==='bat'?'batting':'bowling'} average and Match Factor after each ${C.one}"></svg></div><svg class="ax" aria-hidden="true"></svg></div><div class="fxk"><span style="--c:var(--ink)"><i></i>Average${kind==='bowl'?' (lower is better)':''}</span><span style="--c:var(--acc)"><i></i>Match Factor</span></div><div class="rd">Pick a point to see that ${C.one}.</div></div></div>`);
    PC[k+kind]=tot});
  return out.length?`<section class="pp"><h2>${C.name}</h2><p class="meta">${person[k].map(t=>`<i class="sq" style="--c:${TC[t]}"></i>${esc(t)}`).join(' &nbsp; ')} · since ${k==='tests'?'January 2020':'April 2022'}</p>${out.join('')}</section>`:'';
}
let PC={},roP=null;
// column order on player pages: average, strike rate and Match Factor straight after runs or wickets
const PORD={bat:['m','i','no','runs','avg','sr','mf','hsn','h100','f50'],bowl:['m','i','b','runs','w','avg','sr','mf','eco','bbn','f5','f10']};
function player(slug){
  const p=PEOPLE.get(slug),el=$('player');if(roP)roP.disconnect();
  if(!p){el.innerHTML=`<div class="w"><h1>Player not found</h1><p class="dek">Try the search box at the top, or go back to the <a href="#home">home page</a>.</p></div>`;return}
  PC={};const parts=['tests','county'].map(k=>p[k].length?playerPart(k,p):'').filter(Boolean);
  el.innerHTML=`<div class="w"><p class="kick">${esc(p.r)}</p><h1>${esc(p.n)}</h1><div class="pps${parts.length>1?' dbl':''}">${parts.join('')}</div>${parts.length===1?`<p class="notes">${p.tests.length?'He hasn’t played in the County Championship since 2022.':'He hasn’t played a Test for England, South Africa, Australia, New Zealand or India since 2020.'}</p>`:''}</div>`;
  roP=new ResizeObserver(es=>es.forEach(e=>{const sv=e.target.querySelector('svg.ch');sv._p=PC[sv.dataset.pk+sv.dataset.kind];draw(sv,sv._act)}));
  el.querySelectorAll('.cs').forEach(c=>{const sv=c.querySelector('svg.ch'),rd=c.closest('.fx').querySelector('.rd'),one=cap1(COMP[sv.dataset.pk].one);roP.observe(c);
    const go=e=>{if(e.type==='pointermove'&&e.pointerType!=='mouse')return;const i=nearest(sv,e);if(i===sv._act)return;sv._act=i;draw(sv,i);const d=sv._d[i];rd.innerHTML=`<b>${one} ${i+1}, ${esc(d.lab)}</b> (${esc(d.sea)})<br>${esc(d.txt)} · average after it <b>${f(d.avg,2)}</b> · Match Factor <b>${f(d.mf,2)}</b>`};
    sv.addEventListener('click',go);sv.addEventListener('pointermove',go)});
}

// ---------- search ----------
{const q=$('gq'),box=$('gr');let hits=[],at=0;const plain=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const show=()=>{const v=plain(q.value.trim());if(!v){box.hidden=true;q.setAttribute('aria-expanded','false');return}
  const rk=p=>{const n=plain(p.n);return n.startsWith(v)?0:n.split(' ').some(w=>w.startsWith(v))?1:n.includes(v)?2:9};
  hits=[...PEOPLE.values()].map(p=>[rk(p),p]).filter(x=>x[0]<9).sort((a,b)=>a[0]-b[0]||(b[1].tests.length&&1||0)-(a[1].tests.length&&1||0)||a[1].n.localeCompare(b[1].n)).slice(0,8).map(x=>x[1]);at=Math.min(at,Math.max(0,hits.length-1));
  box.innerHTML=hits.length?hits.map((p,i)=>`<a role="option" id="go${i}" aria-selected="${i===at}" href="#${p.s}"><b>${esc(p.n)}</b><span>${esc([...new Set([...p.tests,...p.county])].join(', '))}</span></a>`).join(''):'<p>No player by that name.</p>';box.hidden=false;q.setAttribute('aria-expanded','true');hits.length?q.setAttribute('aria-activedescendant','go'+at):q.removeAttribute('aria-activedescendant')};
const shut=()=>{box.hidden=true;q.setAttribute('aria-expanded','false')};
q.addEventListener('input',()=>{at=0;show()});q.addEventListener('focus',show);
q.addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();at=(at+(e.key==='ArrowDown'?1:-1)+hits.length)%(hits.length||1);show()}else if(e.key==='Enter'&&hits[at]&&!box.hidden){location.hash=hits[at].s;q.value='';shut();q.blur()}else if(e.key==='Escape')shut()});
box.addEventListener('click',e=>{if(e.target.closest('a')){q.value='';shut()}});document.addEventListener('click',e=>{if(!e.target.closest('.gs'))shut()});
document.addEventListener('keydown',e=>{if(e.key==='/'&&!/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault();q.focus()}})}

// ---------- router ----------
let here='';
function route(){
  if(!RAWS.tests||!RAWS.county)return;
  document.querySelectorAll('.ov .x').forEach(b=>b.click());
  let h=location.hash.slice(1);if(h==='tests'||h==='county')h+='-batting';const m=/^(tests|county)-(batting|bowling|compare|best-xi)$/.exec(h);
  const page=m?'comp':h.startsWith('player-')?'player':h==='guide'?'guide':'home',moved=here!==h;here=h;
  ['home','comp','player','guide'].forEach(p=>$(p).hidden=p!==page);
  document.querySelectorAll('.nav a[data-p]').forEach(a=>{(m?m[1]:page)===a.dataset.p?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
  let title='Test & County Cricket Stats';
  if(m){const sameC=C&&C.key===m[1]&&$('comp').dataset.key===m[1],mode=MODES[m[2]];use(m[1]);$('comp').dataset.key=m[1];
    const tab=k=>k==='bat'||k==='bowl';
    if(S.mode!==mode){if(tab(S.mode))S.rm={...S.rm,[S.mode]:S.role};S.mode=mode;if(tab(mode))S.role=(S.rm||{})[mode]??DROLE();S.sort='avg';S.dir=null}
    if(!sameC)$('q').value='';open.clear();build();render();title=`${C.name}: ${{bat:'batting',bowl:'bowling',cmp:'compare',xi:'Best XI'}[mode]}`}
  else if(page==='player'){player(h);const p=PEOPLE.get(h);if(p)title=p.n;$('comp').dataset.key=''}
  else if(page==='home')home();
  document.title=title;if(moved&&!(m&&document.activeElement&&document.activeElement.closest('.tabs')))scrollTo(0,0);
}
addEventListener('hashchange',route);wide.addEventListener('change',()=>{if(!$('comp').hidden)render()});
Promise.all(['tests','county'].map(k=>fetch(COMP[k].file).then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{RAWS[k]=k==='tests'?hydrateTests(d):hydrate(d)})))
 .then(()=>{Object.keys(COMP).forEach(loadState);C=null;indexPeople();$('load').hidden=true;route()}).catch(e=>{console.error(e);$('load').textContent='Couldn’t load the figures. Check your connection and reload the page.'});
