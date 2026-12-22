// One engine for both competitions. site.js adds the home page, player pages, search and the router.
const TC={'England':'#1f3c88','South Africa':'#007a4d','Australia':'#e0b400','New Zealand':'#5f6870','India':'#ff8a1f','Derbyshire': '#7a5230', 'Durham': '#f2c200', 'Essex': '#d0202e', 'Glamorgan': '#1b4fa0', 'Gloucestershire': '#8fae3c', 'Hampshire': '#0b2d5c', 'Kent': '#5a1a2b', 'Lancashire': '#e0605e', 'Leicestershire': '#0b6b3a', 'Middlesex': '#e58fb5', 'Northamptonshire': '#7b1f3a', 'Nottinghamshire': '#2f8f4e', 'Somerset': '#a03a1e', 'Surrey': '#4b3a2a', 'Sussex': '#2a86c8', 'Warwickshire': '#2d3f8f', 'Worcestershire': '#5b8c6e', 'Yorkshire': '#3fa7d6'};
let MM=0; // matches needed to be ranked: half a season (7 of 14), or half of what's been played so far in a season under way
const Q=p=>!!p&&p.i>=MIN&&p.m>=MM; // enough innings and enough matches to be ranked or picked
const minTxt=()=>`${MM?`${MM}+ matches and `:''}${MIN}+ innings`;
let MIN=5,SS=8; // MIN: innings needed to be ranked; SS: fewer is flagged as a small sample (shown only)
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const balls=o=>Math.floor(o)*6+Math.round((o%1)*10);
const ov=b=>Math.floor(b/6)+(b%6?'.'+(b%6):'');
// short county names for the small print under each player, so the tables fit a phone
const SHORT={Derbyshire:'Derbys',Gloucestershire:'Glos',Hampshire:'Hants',Lancashire:'Lancs',Leicestershire:'Leics',Northamptonshire:'Northants',Nottinghamshire:'Notts',Warwickshire:'Warwicks',Worcestershire:'Worcs'};
const cs1=s=>String(s).split(' / ').map(c=>SHORT[c]||c).join(' / ');
const plink=n=>`<a class="pn" href="#${pslug(n,C.key)}">${esc(n)}</a>`;
const f=(x,d)=>x==null||!isFinite(x)?'–':x.toFixed(d);
// columns shown in the table; extra sorts appear as an added column
const COLS={bat:[['m','M',0],['i','Inn',0],['runs','Runs',0],['avg','Ave',2],['mf','MF',2]],
 bowl:[['m','M',0],['i','Inn',0],['w','Wkts',0],['avg','Ave',2],['sr','SR',1],['eco','Econ',2],['mf','MF',2]]};
const SORTS={bat:[['avg','Average'],['mf','Match Factor'],['runs','Runs'],['sr','Strike rate'],['h100','Hundreds'],['f50','Fifties'],['hsn','Highest score'],['m','Matches'],['i','Innings']],
 bowl:[['avg','Average'],['mf','Match Factor'],['w','Wickets'],['eco','Economy'],['sr','Strike rate'],['f5','Five-fors'],['f10','Ten-fors'],['b','Overs'],['m','Matches'],['i','Innings']]};
const LOW={bowl:{avg:1,eco:1,sr:1,runs:1}};
const EXTRA={sr:['SR',1],h100:['100',0],f50:['50',0],hsn:['HS',0,p=>p.hs],f5:['5w',0],f10:['10w',0],b:['Ov',0,p=>ov(p.b)]};
const CMP={bat:[['m','Matches',0,0,0,1],['i','Innings',0,0,0,1],['mf','Match Factor',2],['runs','Runs',0],['avg','Average',2],['sr','Strike rate',1],['h100','Hundreds',0],['f50','Fifties',0],['hsn','Highest score',0,0,p=>p.hs],['no','Not outs',0,0,0,1]],
 bowl:[['m','Matches',0,0,0,1],['i','Innings',0,0,0,1],['mf','Match Factor',2],['srmf','Strike-rate MF',2],['w','Wickets',0],['avg','Average',2,1],['eco','Economy',2,1],['sr','Strike rate',1,1],['f5','Five-fors',0],['f10','Ten-fors',0],['b','Overs',0,0,p=>ov(p.b),1],['bbi','Best innings',0,0,p=>p.bbi,1]]};
const WCOLS={bat:[['m','M',0],['i','Inn',0],['no','NO',0],['runs','Runs',0],['hsn','HS',0,p=>p.hs],['avg','Ave',2],['sr','SR',1],['h100','100',0],['f50','50',0],['mf','MF',2]],
 bowl:[['m','M',0],['i','Inn',0],['b','Overs',0,p=>ov(p.b)],['runs','Runs',0],['w','Wkts',0],['bbn','Best',0,p=>p.bbi],['avg','Ave',2],['sr','SR',1],['eco','Econ',2],['f5','5w',0],['f10','10w',0],['mf','MF',2]]};
let RAW,D,P=[],S,C,open=new Set();
// ---------- the two competitions: same engine, each with its own rules and wording ----------
const COMP={
 tests:{key:'tests',name:'Tests',kick:'Test cricket',one:'Test',many:'Tests',all:'All nations',file:'tests.json',def:'decade',
  periods:[['decade','2020s (all)','in the 2020s','the 2020s',['2020-01-01','2029-12-31']],['reset','Post-Ashes reset','since the post-Ashes reset','since the post-Ashes reset',['2026-01-09','9999-12-31']]],
  peers:false,divs:false,arBowl:false,capLab:'5+ Tests as captain',capHas:'captained 5+ Tests',bands:'the summer (May–September) and winter (October–April)'},
 county:{key:'county',name:'County Championship',kick:'County Championship',one:'match',many:'matches',all:'All counties',file:'county.json',def:'',
  periods:[['all','Since 2022 (all)','since 2022','since 2022',['2022-01-01','2099-12-31']]],
  peers:true,divs:true,ddiv:1,arBowl:true,capLab:'someone who has been a club captain since 2022',capHas:'been a club captain',bands:'seasons'}};
const cap1=x=>x[0].toUpperCase()+x.slice(1);
const fresh=()=>({team:-1,mode:'bat',sort:'avg',dir:null,qual:true,cmp:[null,null],last:0,from:'',yrs:[],where:'',qprev:true,div:0,xdiv:1,same:false});
const wide=matchMedia('(min-width:1000px)');
// "Last N Tests": rebuild every player's figures from their N most recent Tests (their own Tests, from the Test-by-Test history)
const sum=(h,i)=>h.reduce((a,e)=>a+(+e[i]||0),0);
// Every entry carries its match: [.., division, ground, home?] in its last three places (added by hydrate below)
const WH=()=>S.mode==='xi'?'':S.where; // the Best XI always uses every ground
// divisions a county played in during the period
const cdivs=ti=>[1,2].filter(k=>RAW.matches.some(m=>(m[2]===ti||m[3]===ti)&&m[1]===k&&inP(m[0])));
const onCounty=()=>C.divs&&S.team>=0&&(S.mode==='bat'||S.mode==='bowl');
// the division in force: S.xdiv for the Best XI, S.div in general, and on a county's page its own division (or S.cdiv if it played in both)
const DV=()=>{if(!C.divs)return 0;if(S.mode==='xi')return S.xdiv;if(!onCounty())return S.div;const c=cdivs(S.team);return c.length>1?S.cdiv||0:c[0]||0}; // the Best XI is always one division
const tail=(e,k)=>e[e.length-3+k];
function inWhere(e,w){return w==='home'?tail(e,2)===1:w==='away'?tail(e,2)===0:tail(e,1)===w.slice(2)}
const REGN={uk:'England & Ireland',aus:'Australia',sa:'South Africa',nz:'New Zealand',asia:'Asia',wi:'the West Indies'};
const whereTxt=w=>!w?C.many:w==='home'?'home '+C.many:w==='away'?'away '+C.many:C.divs?`matches at ${w.slice(2)}`:`Tests in ${REGN[w.slice(2)]}`;
const DIVN={1:'Division One',2:'Division Two'};
// data.json keeps each match once; rebuild each player's match-by-match entries from it
// Tests: the data already has full entries, so only the ground's region and home/away are added
const HOMEC={'England':'ENG','South Africa':'SA','Australia':'AUS','New Zealand':'NZ','India':'IND'};
const REG={ENG:'uk',IRE:'uk',SCO:'uk',AUS:'aus',SA:'sa',ZIM:'sa',NZ:'nz',IND:'asia',SL:'asia',PAK:'asia',BAN:'asia',AFG:'asia',UAE:'asia',WI:'wi'};
function hydrateTests(d){const rs=new Set();d.counties=d.teams.map(t=>t.name);d.teams.forEach(t=>['bat','bowl'].forEach(k=>t[k].forEach(p=>{p.hist=p.hist.map(e=>{
  const c=(d.venues||{})[String(e[0]).split(', ').slice(1).join(', ')]||null,g=c&&REG[c]||'';if(g)rs.add(g);return[...e,...(k==='bat'?[0,0,0,0,0,0]:[]),0,g,c?+(c===HOMEC[t.name]):-1]})})));
  d.grounds=Object.keys(REGN).filter(k=>rs.has(k));return d}
function hydrate(d){const T=d.counties,mt=d.matches;d.teams.forEach((t,ti)=>{
  const lab=m=>`v ${T[m[2]===ti?m[3]:m[2]]}, ${d.grounds[m[4]]}`,end=m=>[m[1],d.grounds[m[4]],m[2]===ti?1:0];
  t.bat.forEach(p=>{p.hist=p.h.map(e=>{const m=mt[e[0]];return[lab(m),e[1],e[2],e[3],e[4],e[5],m[0].slice(0,4),m[0],...e.slice(6,13),
    // the same match's other openers, other 3-7 batters and other keepers: runs and dismissals without the player's own
    m[7]-e[13],m[8]-e[14],m[9]-e[15],m[10]-e[16],m[11]-(e[12]?e[2]:0),m[12]-(e[12]?e[3]:0),...end(m)]});delete p.h});
  // match figures are that match's wickets and runs
  t.bowl.forEach(p=>{p.hist=p.h.map(e=>{const m=mt[e[0]];return[lab(m),e[1],e[2],e[3],e[4],e[5],e[6],e[7],m[0].slice(0,4),m[0],...e.slice(8),e[3],e[2],...end(m)]});delete p.h})});return d}
// Every figure is rebuilt from each player's Test-by-Test history, so any period, venue split or "last N Tests" gets full stats.
// batting entry: [label, inns, runs, outs, ctxRuns, ctxOuts, season, date, balls, 50s, 100s, best, bestNotOut, position, keptWicket]
// bowling entry: [label, balls, runs, wkts, ctxRuns, ctxWkts, ctxBalls, inns, season, date, 5w, 10w, bestInnW, bestInnR, matchW, matchR]
function aggBat(p,h){const i=sum(h,1),outs=sum(h,3),balls=sum(h,8),runs=sum(h,2);let hr=-1,hn=0;h.forEach(e=>{if(e[1]&&(e[11]>hr||(e[11]===hr&&e[12]>hn))){hr=e[11];hn=e[12]}});
  const med=a=>{a=a.filter(x=>x!=null).sort((x,y)=>x-y);return a.length?(a[(a.length-1)>>1]+a[a.length>>1])/2:null},pos=med(h.map(e=>e[13])),opn=h.filter(e=>e[13]!=null&&e[13]<=2.5).length,
    // a converted opener (Travis Head from late 2025): opened in 8+ Tests or a third of them in the period, and opens now (his last 5 Tests in it)
    op=(opn>=8||opn*3>=h.length)&&med(h.slice(-5).map(e=>e[13]))<=2.5;
  return {...p,hist:h,m:h.length,i,runs,no:i-outs,sr:balls?runs/balls*100:null,f50:sum(h,9),h100:sum(h,10),hs:hr<0?'–':hr+(hn?'*':''),pos,opn,op,kept:sum(h,14),ctx:{r:sum(h,4),d:sum(h,5)}}}
function aggBowl(p,h){const b=sum(h,1);let bi=null,bm=null;
  h.forEach(e=>{if(!e[7])return;if(!bi||e[12]>bi[0]||(e[12]===bi[0]&&e[13]<bi[1]))bi=[e[12],e[13]];if(!bm||e[14]>bm[0]||(e[14]===bm[0]&&e[15]<bm[1]))bm=[e[14],e[15]]});
  return {...p,hist:h,m:h.length,i:sum(h,7),o:Math.floor(b/6)+(b%6)/10,runs:sum(h,2),w:sum(h,3),f5:sum(h,10),f10:sum(h,11),bbi:bi?bi.join('/'):'–',bbm:bm?bm.join('/'):'–',ctx:{r:sum(h,4),w:sum(h,5),b:sum(h,6)}}}
// Periods: each season, and every season since 2022
const YEARS=()=>{const y=new Set();RAW.teams.forEach(t=>t.bat.forEach(p=>p.hist.forEach(e=>y.add(e[7].slice(0,4)))));return[...y].sort().reverse()};
// "Pick years": any set of calendar years (S.yrs)
const inP=d=>{if(S.from==='custom')return S.yrs.includes(d.slice(0,4));const[a,z]=RANGE(S.from);return d>=a&&d<=z};
const yrsTxt=()=>{const y=[...S.yrs].map(Number).sort((a,b)=>a-b);if(!y.length)return'';const runs=[];y.forEach(v=>{const r=runs[runs.length-1];if(r&&v===r[1]+1)r[1]=v;else runs.push([v,v])});
  const parts=runs.flatMap(([a,b])=>b-a>=2?[`${a}–${b}`]:b>a?[`${a}`,`${b}`]:[`${a}`]);return parts.length>1?parts.slice(0,-1).join(', ')+' and '+parts[parts.length-1]:parts[0]};
const PD=()=>C.periods.find(p=>p[0]===S.from);
const RANGE=k=>{const p=C.periods.find(p=>p[0]===k);return p?p[4]:[k+'-01-01',k+'-12-31']};
const PERIOD=()=>S.from==='custom'?`in ${yrsTxt()}`:PD()?PD()[2]:`in ${S.from}`;
const PSHORT=()=>S.from==='custom'?yrsTxt():PD()?PD()[3]:S.from;
const ONAME={ENG:'England',AUS:'Australia',SA:'South Africa',NZ:'New Zealand',IND:'India',PAK:'Pakistan',SL:'Sri Lanka',BAN:'Bangladesh',WI:'West Indies',ZIM:'Zimbabwe',IRE:'Ireland',AFG:'Afghanistan'};
// matches and results in the period, division and grounds shown
function testsTxt(t){
  if(!C.divs){const seen=new Map();t.bat.forEach(p=>p.hist.forEach(e=>seen.set(e[7]+e[0],e[0].slice(2).split(',')[0])));const c={};seen.forEach(o=>c[o]=(c[o]||0)+1);
    const n=seen.size;return `${n} Test${n===1?'':'s'}${n?': ':''}${Object.entries(c).sort((a,b)=>b[1]-a[1]).map(([o,k])=>`${k} v ${ONAME[o]||o}`).join(', ')}`}
  const ti=RAW.counties.indexOf(t.name),d=DV(),w=WH();let n=0,W=0,L=0,D=0,X=0;const ds=new Set();
  RAW.matches.forEach(m=>{const h=m[2]===ti;if(!h&&m[3]!==ti)return;if(!inP(m[0])||(d&&m[1]!==d)||(w&&!inWhere([m[1],RAW.grounds[m[4]],h?1:0],w)))return;n++;ds.add(m[1]);if(m[5])(m[5]===1)===h?W++:L++;else m[6]?X++:D++});
  return `${n} match${n===1?'':'es'}${ds.size===1?` in ${DIVN[[...ds][0]]}`:''}${n?`: won ${W}, lost ${L}, drew ${D}${X?`, tied ${X}`:''}`:''}`}
// "Same role only": in Batting, with a batting role picked, Match Factor uses the other batters in that role instead of the whole top seven
const PEER={open:[15,'openers','innings batting at 1 or 2'],mid:[17,'3–7 batters','innings batting at 3 to 7'],wk:[19,'wicketkeepers','whoever kept wicket for each side']};
const peer=()=>C.peers&&S.same&&S.mode==='bat'&&PEER[S.role]||null;
function build(){
  const w=WH(),d=DV(),V={...RAW,teams:RAW.teams.map(t=>({...t}))};
  // innings needed to be ranked: a third of the most innings anyone batted in the period and division (at least 5)
  const pr=peer(),swap=(k,h)=>pr&&k==='bat'?h.map(e=>{const z=[...e];z[4]=e[pr[0]];z[5]=e[pr[0]+1];return z}):h;
  const mc=new Map();if(!S.last&&!w)RAW.teams.forEach(t=>t.bat.forEach(p=>{const i=p.hist.reduce((s,e)=>s+(inP(e[7])&&(!d||tail(e,0)===d)?e[1]:0),0);mc.set(p.n,(mc.get(p.n)||0)+i)}));
  const dec=S.from==='decade'&&!S.last; // Tests: the whole decade has a fixed minimum
  if(dec)mc.clear();
  MIN=dec?20:Math.max(5,Math.round(Math.max(0,...mc.values())/3));SS=dec?30:Math.max(8,MIN+3);
  // short windows (last few matches, one ground, home or away) keep only the innings minimum
  const tc={};(RAW.matches||[]).forEach(m=>{if(inP(m[0])&&(!d||m[1]===d))[m[2],m[3]].forEach(t=>tc[t]=(tc[t]||0)+1)});
  MM=S.last||w?0:Math.min(7,Math.round(Math.max(0,...Object.values(tc))/2));
  const ok=(p,di)=>p.hist.filter(e=>inP(e[di])&&(!d||tail(e,0)===d)&&(!w||inWhere(e,w))),cut=h=>S.last?h.slice(-S.last):h;
  const A={bat:new Map(),bowl:new Map()}; // one entry per player across every county he has played for
  V.teams.forEach(t=>{const go=(k,di,agg)=>t[k].map(p=>{const h=swap(k,ok(p,di));if(!h.length)return null;
      const a=A[k].get(p.n)||{p,h:[],tms:[]};a.h.push(...h);a.tms.push([h[h.length-1][di],t.name]);A[k].set(p.n,a);
      const c=cut(h);return k==='bowl'&&!sum(c,1)?null:agg(p,c)}).filter(Boolean);
    t.bat=go('bat',7,aggBat);t.bowl=go('bowl',9,aggBowl);t.tests=testsTxt(t)});
  V.teams.forEach(t=>{t.bat.forEach(p=>{p.tm=t.name;p.tms=t.name});t.bowl.forEach(p=>{p.tm=t.name;p.tms=t.name})});
  const merge=(k,di,agg)=>[...A[k].values()].map(a=>{const h=cut(a.h.sort((x,y)=>x[di]<y[di]?-1:1));if(k==='bowl'&&!sum(h,1))return null;const ts=a.tms.sort((x,y)=>x[0]<y[0]?1:-1).map(x=>x[1]);return{...agg(a.p,h),tm:ts[0],tms:ts.join(' / ')}}).filter(Boolean);
  let txt;if(C.divs){const n=RAW.matches.filter(m=>inP(m[0])&&(!d||m[1]===d)&&(!w||w==='home'||w==='away'||RAW.grounds[m[4]]===w.slice(2))).length;txt=`${n} matches`}
  else txt='England, South Africa, Australia, New Zealand and India';
  V.all={name:d?DIVN[d]:C.all,all:1,tests:txt,bat:merge('bat',7,aggBat),bowl:merge('bowl',9,aggBowl)};
  V.teams.forEach(prep);prep(V.all);
  D=V;P=everyone();
  if(S.team>=0&&!D.teams[S.team].bat.length&&S.mode!=='xi'&&S.mode!=='cmp')S.team=-1; // the county wasn't in this division then
}
const save=()=>{try{const{sort,dir,...o}=S;localStorage.setItem('cs-'+C.key,JSON.stringify(o))}catch(e){}};
function prep(t){
  t.bat.forEach(p=>{const d=p.i-p.no;p.avg=d>0?p.runs/d:null;p.hsn=parseInt(p.hs,10)||0;p.ma=p.ctx&&p.ctx.d?p.ctx.r/p.ctx.d:null;p.mf=p.avg!=null&&p.ma?p.avg/p.ma:null});
  t.bowl.forEach(p=>{p.b=balls(p.o);p.avg=p.w?p.runs/p.w:null;p.sr=p.w?p.b/p.w:null;p.bbn=p.bbi==='–'?null:+p.bbi.split('/')[0]*1000-+p.bbi.split('/')[1];p.eco=p.b?p.runs/(p.b/6):null;p.pt=p.b/6/p.m<5;p.ma=p.ctx&&p.ctx.w?p.ctx.r/p.ctx.w:null;p.mf=p.avg&&p.ma?p.ma/p.avg:null;p.msr=p.ctx&&p.ctx.w&&p.ctx.b?p.ctx.b/p.ctx.w:null;p.srmf=p.sr&&p.msr?p.msr/p.sr:null;p.bs=p.mf!=null&&p.srmf!=null?.6*p.mf+.4*p.srmf:null});
}
function everyone(){const m=new Map(),ix=Object.fromEntries(D.teams.map((t,i)=>[t.name,i]));['bat','bowl'].forEach(k=>D.all[k].forEach(x=>{if(!m.has(x.n))m.set(x.n,{id:x.n,n:x.n,r:x.r,team:x.tm,tms:x.tms,ti:ix[x.tm]});m.get(x.n)[k]=x}));return[...m.values()]}
// sheet-style shading: best end green, worst end red, nothing near the median; two strengths only
function shade(vals,lo){
  const v=vals.filter(x=>x!=null&&isFinite(x)).sort((a,b)=>a-b);if(v.length<3)return()=>'';
  const mn=v[0],mx=v[v.length-1],md=v.length%2?v[(v.length-1)/2]:(v[v.length/2-1]+v[v.length/2])/2;
  return x=>{if(x==null)return'';let t,up;if(x>=md){t=(x-md)/((mx-md)||1);up=true}else{t=(md-x)/((md-mn)||1);up=false}
    const good=lo?!up:up;if(t<.25)return'';return (good?'g':'r')+(t>.65?'2':'1')};
}
const TEAM=()=>S.team<0?D.all:D.teams[S.team];
function header(){
  const t=TEAM();
  $('since').textContent=PSHORT();
  $('h').textContent=t.name;
  const tr=[...t.bat].sort((a,b)=>b.runs-a.runs)[0],tw=[...t.bowl].sort((a,b)=>b.w-a.w||a.runs-b.runs)[0];
  const ba=t.bat.filter(p=>Q(p)&&p.avg!=null).sort((a,b)=>b.avg-a.avg)[0];
  const tn=p=>t.all?` (${esc(p.tms)})`:'';
  if(!tr){$('dek').textContent=`${t.name} haven't played any ${whereTxt(S.where)} in this selection.`}else{
  const parts=[`<b>${esc(tr.n)}</b>${tn(tr)} leads the run-scoring with ${tr.runs}`];
  if(ba&&ba.n!==tr.n)parts.push(`<b>${esc(ba.n)}</b>${tn(ba)} has the best average at ${f(ba.avg,2)}`);
  else if(ba)parts[0]+=` at an average of ${f(ba.avg,2)}`;
  if(tw)parts.push(`<b>${esc(tw.n)}</b>${tn(tw)} has ${tw.w} wickets at ${f(tw.avg,2)}`);
  $('dek').innerHTML=parts.join('; ')+'.';}
  $('meta').textContent=`${t.tests}. Figures to ${D.updated}.${S.where?` Showing ${whereTxt(S.where)} only${S.last?`, each player's last ${S.last}`:''}.`:S.last?` Showing each player's last ${S.last} ${C.many}.`:''}`;
  $('teams').innerHTML=`<button data-i="-1" aria-pressed="${S.team<0}"><i style="--c:var(--ink)"></i>All</button>`+D.teams.map((x,i)=>(C.divs?!cdivs(i).length:!x.bat.length)?'':`<button data-i="${i}" aria-pressed="${i===S.team}"><i style="--c:${TC[x.name]}"></i>${esc(x.name)}</button>`).join('');
}
function updLine(){const l=(D.log||[])[ (D.log||[]).length-1];$('upd').textContent=l?`Last update ${l.date}: ${l.text}`:S.mode==='cmp'||S.mode==='xi'?`Figures to ${D.updated}.`:''}
function controls(){
  updLine();$('qtxt').textContent=`${minTxt()} only`;$('lastn').value=String(S.last);$('from').innerHTML=YEARS().map(y=>`<option value="${y}">${y}</option>`).join('')+C.periods.map(p=>`<option value="${p[0]}">${p[1]}</option>`).join('')+'<option value="custom">Pick years…</option>';$('from').value=S.from;
  $('yrs').hidden=S.from!=='custom';$('yrs').innerHTML=YEARS().slice().reverse().map(y=>`<button data-y="${y}" aria-pressed="${S.yrs.includes(y)}">${y}</button>`).join('');
  $('where').innerHTML=`<option value="">All</option><option value="home">Home</option><option value="away">Away</option>`+RAW.grounds.map(g=>`<option value="at${esc(g)}">${C.divs?'At '+esc(g):'In '+esc(REGN[g])}</option>`).join('');
  // on a county's page the division filter shows the division(s) that county played in during the period
  const cd=onCounty()?cdivs(S.team):[1,2];
  $('div').innerHTML=(cd.length>1?'<option value="0">Both</option>':'')+cd.map(k=>`<option value="${k}">${DIVN[k]}</option>`).join('');
  $('div').value=String(onCounty()?DV():S.div);$('dwrap').hidden=S.mode==='xi'||!C.divs;
  $('where').value=S.where;$('wwrap').hidden=S.mode==='xi';
  if((S.mode==='bat'||S.mode==='bowl')&&!ROLES().some(r=>r[0]===S.role))S.role=DROLE();
  $('role').innerHTML=ROLES().map(([v,l])=>`<option value="${v}">${l}</option>`).join('');rstUpd();$('role').value=S.role||'';{const r=C.peers&&S.mode==='bat'&&PEER[S.role];$('swrap').hidden=!r;$('same').checked=!!S.same;if(r)$('stxt').textContent=`Match Factor against other ${r[1]} only`}$('rwrap').hidden=S.mode==='xi'||S.mode==='cmp';
  document.querySelectorAll('.tabs a').forEach(a=>{const on=a.dataset.m===S.mode;a.href='#'+C.key+'-'+TABS[a.dataset.m];on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
  $('comp').dataset.mode=S.mode;document.querySelector('.kick').firstChild.data=C.kick+' · ';document.querySelector('#lastw>span').textContent=cap1(C.many);document.querySelectorAll('#lastn option').forEach(o=>{if(o.value!=='0')o.textContent=`Last ${o.value}`});
  const c=S.mode==='cmp'||S.mode==='xi';$('lt').hidden=c;$('qwrap').hidden=c;$('teams').hidden=c;$('dek').hidden=c;$('meta').hidden=c;
  if(c)$('h').textContent=S.mode==='xi'?(C.divs?`${DIVN[S.xdiv]} Best XI`:'Best XI'):'Head to head';
  $('qual').checked=S.qual;

  if(!c)$('sortsel').innerHTML=(SORTS[S.mode].some(x=>x[0]===S.sort)?SORTS[S.mode]:[...SORTS[S.mode],[S.sort,{no:'Not outs',bbn:'Best innings',runs:'Runs conceded'}[S.sort]||S.sort]]).map(([k,l])=>`<option value="${k}"${k===S.sort?' selected':''}>Sort: ${l}</option>`).join('');
}
const isAsc=()=>S.dir!=null?S.dir:!!(LOW[S.mode]&&LOW[S.mode][S.sort]);
// Role filter: openers usually bat 1-2 and the top & middle order 3-7 (keepers included) in the period shown; keepers kept in at least half their Tests;
// pace and spin bowlers are specialist bowlers and all-rounders of that type (part-timers only show under All players)
const BT=()=>{const m=new Map();RAW.teams.forEach(t=>t.bowl.forEach(p=>m.set(p.n,p.bt)));return m};
// the Bowling tab lists bowlers and all-rounders only: batters and keepers who bowl a bit are left out
const DROLE=()=>S.mode==='bowl'?'':'bats'; // each tab's default role: all bowlers, or all batters
const ROLES=()=>S.mode==='bowl'?[['','All bowlers'],['ar','All-rounders'],['pace','Pace bowlers'],['spin','Spin bowlers']]:[['bats','All batters'],['','All players'],['open','Openers'],['mid','Top &amp; middle order (3–7)'],['wk','Wicketkeepers'],['ar','All-rounders'],['pace','Pace bowlers'],['spin','Spin bowlers']];
function roleOK(p){const r=S.role;if(S.mode==='bowl'&&!/bowler$/i.test(p.r)&&p.r!=='All-rounder')return false;if(!r)return true;
  if(r==='bats')return !/bowler$/i.test(p.r);// batters, keepers and all-rounders
  const b=TEAM().bat.find(x=>x.n===p.n),pos=b&&b.pos;
  if(r==='open')return pos!=null&&(pos<=2.5||!!b.op);if(r==='mid')return pos!=null&&pos>2.5&&pos<=7;if(r==='wk')return !!(b&&b.kept&&(b.kept*2>=b.m||p.r==='Wicketkeeper-batter')); // regular keepers, plus keeper-batters who kept at least once in the period (Rickelton, Bairstow); part-timers stay out
  if(r==='ar')return p.r==='All-rounder';
  const bt=(RAW.btm=RAW.btm||BT()).get(p.n);return (p.r===(r==='pace'?'Pace bowler':'Spin bowler'))||(p.r==='All-rounder'&&bt===r)}
const rstUpd=()=>{$('reset').disabled=!S.last&&S.from===(C.def||YEARS()[0])&&S.div===(C.ddiv||0)&&!S.cdiv&&!S.same&&!S.where&&S.qual&&(S.mode==='cmp'||S.mode==='xi'||S.role===DROLE())&&!$('q').value&&S.sort==='avg'&&S.dir==null};
function table(){rstUpd();
  const t=TEAM(),m=S.mode,all=(m==='bat'?t.bat:t.bowl).filter(roleOK);
  const cols=[...(wide.matches?WCOLS:COLS)[m]];
  if(!cols.some(c=>c[0]===S.sort)&&EXTRA[S.sort]){const e=EXTRA[S.sort];cols.push([S.sort,e[0],e[1],e[2]])}
  const asc=isAsc();
  const cmp=(a,b)=>{const x=a[S.sort],y=b[S.sort];if(x==null&&y==null)return b.i-a.i;if(x==null)return 1;if(y==null)return -1;return (asc?x-y:y-x)||(b.i-a.i)};
  let top=S.qual?all.filter(Q):[...all],rest=S.qual?all.filter(p=>!Q(p)):[];
  top.sort(cmp);rest.sort(cmp);
  const rank=new Map(top.map((p,i)=>[p.n,i+1]));
  const q=$('q').value.trim().toLowerCase();if(q){top=top.filter(p=>p.n.toLowerCase().includes(q));rest=rest.filter(p=>p.n.toLowerCase().includes(q))}
  const judged=S.qual?all.filter(Q):all;
  const sh={avg:shade(judged.map(p=>p.avg),m==='bowl'),mf:shade(judged.map(p=>p.mf),false)};
  if(m==='bowl')sh.eco=shade(judged.filter(p=>!p.pt).map(p=>p.eco),true);
  const arrow=`<svg viewBox="0 0 10 10"><path d="${asc?'M5 2 9 8H1z':'M5 8 1 2h8z'}"/></svg>`;
  const LBL={mf:'Match Factor',m:'Matches',i:'Innings',runs:'Runs',avg:'Average',sr:'Strike rate',w:'Wickets',eco:'Economy',h100:'Hundreds',f50:'Fifties',hsn:'Highest score',f5:'Five-fors',f10:'Ten-fors',b:'Overs',no:'Not outs',bbn:'Best innings'};
  if(m==='bowl')LBL.runs='Runs conceded';
  const th=`<tr><th class="pl" scope="col">Player</th>${cols.map(([k,l,,,cl])=>`<th scope="col" class="${cl||''}" aria-sort="${k===S.sort?(asc?'ascending':'descending'):'none'}"><button data-k="${k}" title="Sort by ${LBL[k]}">${k===S.sort?arrow:''}${l}</button></th>`).join('')}</tr>`;
  const row=p=>{const o=open.has(p.n);
    const cells=cols.map(([k,,d,fmt,cl])=>{const v=p[k];let s='';if(sh[k]&&!(k==='eco'&&p.pt)){const c=sh[k](v);if(c)s=c}
      const txt=fmt?esc(fmt(p)):f(v,d);return `<td class="${[k===S.sort?'s':'',k==='m'||k==='i'?'k':'',cl||''].join(' ')}">${s?`<span class="t ${s}">${txt}</span>`:txt}</td>`}).join('');
    const det=m==='bat'
      ?[['Matches',p.m],['Innings',p.i],['Not outs',p.no],['Runs',p.runs],['Average',f(p.avg,2)],['Match Factor',f(p.mf,2)],['Strike rate',f(p.sr,1)],['Hundreds',p.h100??'–'],['Fifties',p.f50??'–'],['Highest score',esc(p.hs)]]
      :[['Matches',p.m],['Innings',p.i],['Overs',ov(p.b)],['Overs per '+C.one,ov(Math.round(p.b/p.m))],['Wickets',p.w],['Runs conceded',p.runs],['Average',f(p.avg,2)],['Match Factor',f(p.mf,2)],['Strike rate',f(p.sr,1)],['Strike-rate Match Factor',f(p.srmf,2)],['Economy',f(p.eco,2)+(p.pt?' (part-time)':'')],['Five-fors',p.f5??'–'],['Ten-fors',p.f10??'–'],['Best innings',esc(p.bbi)],['Best match',esc(p.bbm)]];
    return `<tr class="r" data-n="${esc(p.n)}" aria-expanded="${o}" tabindex="0"><td class="pl"><div class="nm"><span class="rk">${rank.get(p.n)||''}</span>${esc(p.n)}</div><div class="sub">${t.all?`<i class="sq" style="--c:${TC[p.tm]}"></i>${esc(cs1(p.tms))} · `:''}${esc(p.r)}${m==='bowl'&&p.pt?', part-time':''}${Q(p)&&p.i<SS?' · <span class="ss">small sample</span>':''}</div></td>${cells}</tr>${o?`<tr class="dt"><td colspan="${cols.length+1}"><div class="dtg"><div><dl>${det.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><p class="more"><a href="#${pslug(p.n,C.key)}">Full profile: every season, Tests and Championship</a></p></div><div>${formBlock(p,m)}</div></div></td></tr>`:''}`};
  let body=top.map(row).join('');
  if(!all.length)body=`<tr><td colspan="${cols.length+1}" class="none">${S.role?`No ${esc($('role').selectedOptions[0].text.toLowerCase())} to show here.`:`${esc(t.name)} haven't played any ${whereTxt(S.where)} in this selection.`}</td></tr>`;
  else if(S.qual&&!top.length)body=`<tr><td colspan="${cols.length+1}" class="none">No one with ${minTxt()} fits.</td></tr>`;
  if(rest.length)body+=`<tr class="gp"><td colspan="${cols.length+1}">Fewer than ${MM?`${MM} matches or `:''}${MIN} innings</td></tr>`+rest.map(row).join('');
  if(!top.length&&!rest.length)body=`<tr><td colspan="${cols.length+1}" class="none">No players match “${esc(q)}”.</td></tr>`;
  $('main').innerHTML=`<div class="tw"><table><thead>${th}</thead><tbody>${body}</tbody></table></div>
<p class="notes"><span class="key"><span><span class="t g2">&nbsp;&nbsp;</span> better</span><span><span class="t r2">&nbsp;&nbsp;</span> worse</span></span> than ${t.all?'all':C.divs?"the county's":"the team's"} ${S.qual?'ranked players ('+minTxt()+')':'players'}${m==='bowl'?', judged on average and economy; part-timers (under 5 overs a ${C.one}) aren’t shaded for economy':', judged on average'}. M matches, Inn innings, MF Match Factor: ${m==='bat'?(peer()?`batting average ÷ the average of the other ${peer()[1]} (${peer()[2]}, both sides) in the ${C.many} played`:'batting average ÷ the average of the other top-seven batters (both sides) in the matches played'):'the bowling average of the other '+'pace or spin bowlers (whichever the player is) in the matches played ÷ the player\'s own'}, so above 1 means better than the conditions. Tap a heading to sort, again to reverse; tap a player for full figures and a chart of their average and Match Factor ${C.one} by ${C.one}.${C.divs&&t.all&&!S.div?' Match Factor only compares a player with others in the same matches, so a figure earned in Division Two isn’t directly comparable with one from Division One.':''}</p>`;
  mountCharts();
}
function compare(){
  // anyone with two or more counties in this selection gets one entry per county (that county's matches only), plus one combined entry
  const multi=p=>p.tms.includes(' / '),mv=new Map(P.filter(multi).map(p=>[p.n,p])),per=new Map();
  D.teams.forEach((t,ti)=>['bat','bowl'].forEach(k=>t[k].forEach(x=>{if(!mv.has(x.n))return;const id=x.n+'|'+t.name;if(!per.has(id))per.set(id,{id,n:`${x.n} (${cs1(t.name)})`,r:x.r,team:t.name,tms:t.name,ti});per.get(id)[k]=x})));
  const PC=[...P,...per.values()];
  const ok=id=>id&&PC.some(p=>p.id===id);
  const tops=P.filter(p=>p.bat&&Q(p.bat)&&p.bat.avg!=null).sort((a,b)=>b.bat.avg-a.bat.avg);
  if(!ok(S.cmp[0]))S.cmp[0]=(tops.find(p=>(S.team<0||p.ti===S.team)&&p.id!==S.cmp[1])||tops[0]).id;
  if(!ok(S.cmp[1])||S.cmp[1]===S.cmp[0]){const a=PC.find(p=>p.id===S.cmp[0]);S.cmp[1]=(tops.find(p=>p.id!==a.id&&p.ti!==a.ti)||P.find(p=>p.id!==a.id)).id}
  save();
  const [A,B]=S.cmp.map(id=>PC.find(p=>p.id===id));
  const og=(l,ps,sel)=>ps.length?`<optgroup label="${esc(l)}">${ps.sort((a,b)=>a.n.localeCompare(b.n)).map(p=>`<option value="${esc(p.id)}"${p.id===sel?' selected':''}>${esc(p.n)}</option>`).join('')}</optgroup>`:'';
  const opts=sel=>D.teams.map((t,ti)=>og(t.name,PC.filter(p=>p.ti===ti&&!multi(p)),sel)).join('')+og('All their counties combined',PC.filter(multi),sel);
  const mi=p=>{const x=p.bat||p.bowl;return [`<b>${x.m}</b> matches`,p.bat?`<b>${p.bat.i}</b> innings batted`:'',p.bowl?`<b>${p.bowl.i}</b> bowled`:''].filter(Boolean).join(' · ')};
  const pick=(p,i)=>`<div class="pick" style="--c:${TC[p.team]}"><label for="pk${i}">Player ${i+1}</label><select id="pk${i}">${opts(p.id)}</select><p>${esc(p.tms)}</p></div>`;
  const sec=(tab,title)=>{
    if(!A[tab]||!B[tab])return'';
    const a0=A[tab],b0=B[tab];let wa=0,wb=0;
    const rows=CMP[tab].map(([k,l,d,lo,fmt,noScore])=>{
      const a=a0[k],b=b0[k],okv=v=>typeof v==='number'&&isFinite(v);let ca=false,cb=false;
      if(!noScore&&okv(a)&&okv(b)&&a!==b&&!(k==='eco'&&(a0.pt||b0.pt))){ca=lo?a<b:a>b;cb=!ca;ca?wa++:wb++}
      const v=(p,x)=>fmt?esc(fmt(p)):f(x,d);
      return `<tr><td><span class="${ca?'w':''}">${v(a0,a)}</span></td><td class="m">${l}</td><td><span class="${cb?'w':''}">${v(b0,b)}</span></td></tr>`}).join('');
    const lead=wa===wb?'Level':`${esc((wa>wb?A:B).n)} ahead`;
    const small=[A,B].filter(p=>!Q(p[tab])).map(p=>p.n);
    return `<h2>${title}</h2><p class="verdict">${lead}, ${Math.max(wa,wb)}–${Math.min(wa,wb)} on the scored figures below.${small.length?` Small sample for ${esc(small.join(' and '))}.`:''}</p>
<div class="cmpg"><div class="tw"><table class="cmp"><thead><tr><th style="text-align:right">${esc(A.n)}</th><th style="text-align:center"></th><th style="text-align:left">${esc(B.n)}</th></tr></thead><tbody>${rows}</tbody></table></div>
<div class="fx"><div class="fxh"><h3>Form, ${C.one} by ${C.one}</h3></div><svg class="cc" data-tab="${tab}" role="img" aria-label="${esc(A.n)} and ${esc(B.n)}: ${tab==='bat'?'batting':'bowling'} average and Match Factor after each of their ${C.many}"></svg>
<div class="fxk"><span style="--c:var(--ink)"><i></i>${esc(A.n)}</span><span style="--c:var(--acc)"><i style="background:repeating-linear-gradient(90deg,var(--acc) 0 6px,transparent 6px 10px)"></i>${esc(B.n)}</span></div>
<div class="rd" id="crd-${tab}" aria-live="polite">Pick a point on the chart to compare them after any ${C.one}.</div></div></div>`};
  // two bowlers: bowling only; two batters (incl. keeper-batters): batting only; an all-rounder involved: both
  const isBowler=p=>/bowler$/i.test(p.r),isBatter=p=>p.r==='Batter'||p.r==='Wicketkeeper-batter';
  const body=[A,B].every(isBowler)?sec('bowl','Bowling'):[A,B].every(isBatter)?sec('bat','Batting'):sec('bat','Batting')+sec('bowl','Bowling');
  CMPP={A,B};
  $('main').innerHTML=`<div class="picks">${pick(A,0)}${pick(B,1)}</div>${body||`<p class="empty">These two don’t bat or bowl in common. Choose two batters or two bowlers.</p>`}<p class="notes">The better figure is marked in green. Matches, innings, not outs, overs and best innings are shown for context but not scored or highlighted. Economy isn’t scored when either player is a part-timer. The form chart lines each player's ${C.many} up by number (their 1st, 2nd, 3rd ${C.one} in the period${S.last?`, within their last ${S.last}`:''}), since they didn't always play the same ones.${C.divs?' Anyone who has played for more than one county is listed under each, with only his matches for that county, and again at the end of the list with them combined. Match Factor is measured within each player\'s own matches, so take care comparing players from different divisions.':''}</p>`;
  document.querySelectorAll('svg.cc').forEach(sv=>{drawCmp(sv);sv.addEventListener('click',e=>{const r=sv.getBoundingClientRect(),W=sv.viewBox.baseVal.width,px=(e.clientX-r.left)*W/r.width;let b=0,bd=1e9;for(let i=0;i<sv._n;i++){const d=Math.abs(sv._x(i)-px);if(d<bd){bd=d;b=i}}drawCmp(sv,b)})});
  if(ro2)ro2.disconnect();ro2=new ResizeObserver(()=>document.querySelectorAll('svg.cc').forEach(sv=>drawCmp(sv,sv._act)));const mm=$('main');ro2.observe(mm);
}
let CMPP=null,ro2=null;
// two players' running average and Match Factor on one chart, lined up by their 1st, 2nd, 3rd... Test
function drawCmp(svg,act){
  const tab=svg.dataset.tab,{A,B}=CMPP,hs=p=>p[tab].hist;
  const a=series({hist:hs(A)},tab),b=series({hist:hs(B)},tab),n=Math.max(a.length,b.length);svg._n=n;svg._act=act;
  const W=Math.max(280,svg.clientWidth||svg.parentElement.clientWidth),pad={l:44,r:14},ph=150,gap=44,top=24,bot=30,H=top+ph+gap+ph+bot;
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.setAttribute('height',H);
  const x=i=>pad.l+(W-pad.l-pad.r)*(n<2?.5:(i+.5)/n);svg._x=x;
  const panel=(key,y0,lab,ref)=>{const v=[...a,...b].map(d=>d[key]).filter(z=>z!=null);if(!v.length)return'';
    let lo=Math.min(...v,ref??Infinity),hi=Math.max(...v,ref??-Infinity);const sp=(hi-lo)||1;lo-=sp*.12;hi+=sp*.12;if(lo<0)lo=0;
    const y=z=>y0+ph-(z-lo)/(hi-lo)*ph,ticks=[lo+(hi-lo)*.1,(lo+hi)/2,hi-(hi-lo)*.1];
    let g=ticks.map(t=>`<line class="gr" x1="${pad.l}" x2="${W-pad.r}" y1="${y(t).toFixed(1)}" y2="${y(t).toFixed(1)}"/><text x="${pad.l-6}" y="${(y(t)+4).toFixed(1)}" text-anchor="end">${t.toFixed(key==='mf'?1:0)}</text>`).join('');
    if(ref!=null)g+=`<line class="ref" x1="${pad.l}" x2="${W-pad.r}" y1="${y(ref).toFixed(1)}" y2="${y(ref).toFixed(1)}"/>`;
    const line=(ser,cl,dc)=>{let path='',pen=false;ser.forEach((d,i)=>{const z=d[key];if(z==null){pen=false;return}path+=(pen?'L':'M')+x(i).toFixed(1)+' '+y(z).toFixed(1);pen=true});
      return `<path class="${cl}" d="${path}"/>`+ser.map((d,i)=>d[key]==null?'':`<circle class="${dc}" cx="${x(i).toFixed(1)}" cy="${y(d[key]).toFixed(1)}" r="${act===i?5.5:4}"/>`).join('')};
    g+=line(a,'la','da')+line(b,'lb','db');
    g+=`<text class="pl" x="${pad.l}" y="${y0-7}">${lab}</text>`;return g};
  let g='';if(act!=null)g+=`<line class="cx" x1="${x(act).toFixed(1)}" x2="${x(act).toFixed(1)}" y1="${top-4}" y2="${top+ph*2+gap}"/>`;
  g+=panel('avg',top,tab==='bowl'?'Bowling average (lower is better)':'Average',null)+panel('mf',top+ph+gap,'Match Factor',1);
  for(let i=0;i<n;i++)g+=`<text x="${x(i).toFixed(1)}" y="${H-10}" text-anchor="middle" style="${act===i?'fill:var(--ink);font-weight:600':''}">${i+1}</text>`;
  svg.innerHTML=g;
  if(act!=null){const one=(p,d)=>d?`<b>${esc(p.n)}</b> after ${esc(d.lab)}: average ${f(d.avg,2)}, Match Factor ${f(d.mf,2)}`:`<b>${esc(p.n)}</b> hadn't played a ${act+1}${['st','nd','rd'][act]||'th'} ${C.one} yet`;
    $('crd-'+tab).innerHTML=`${cap1(C.one)} ${act+1}<br>${one(A,a[act])}<br>${one(B,b[act])}`}
}
let WHY=null;
function bestXI(only){
  // what a player who misses the minimum has, for the explanations
  const has=q=>{const m=q?q.m:0,i=q?q.i:0;return `${MM?`${m} match${m===1?'':'es'} ${C.divs?` in ${DIVN[S.xdiv]}`:''} and `:''}${i} innings`};
  const pos=p=>(p.bat&&p.bat.pos)||(p.bowl&&p.bowl.pos)||(/bowler$/i.test(p.r)?10:p.r==='All-rounder'?7:5);
  const isOp=p=>pos(p)<=2.5||!!(p.bat&&p.bat.op); // usual openers, plus anyone who has become an opener (see op)
  const isWK=p=>!!(p.bat&&p.bat.kept&&p.bat.kept*2>=p.bat.m); // kept wicket in at least half his Tests in this period
  const batQ=p=>Q(p.bat)&&p.bat.mf!=null;
  const bowlQ=p=>Q(p.bowl)&&p.bowl.bs!=null;
  const used=new Set();
  // batting tie-break for the last place: everyone left within 0.10 of the best remaining Match Factor is treated as level, and most runs wins (see lvE and lvl)
  const TB={};
  // among batters who count as level, most runs wins; anyone whose average is over 20% below the best of them can't win it,
  // unless he has the best Match Factor by 0.05 or more over the one with that best average
  const lvE=c=>{const b=c.reduce((a,x)=>x.p.bat.avg>a.p.bat.avg?x:a,c[0]);return c.filter(x=>x.p.bat.avg>=b.p.bat.avg*.8||(x===c[0]&&x.s-b.s>=.05))};
  const lvl=c=>{const e=lvE(c);return e.reduce((a,x)=>x.p.bat.runs>a.p.bat.runs||(x.p.bat.runs===a.p.bat.runs&&x.p.bat.avg>a.p.bat.avg)?x:a,e[0])};
  const take=(list,n,bat,key)=>{const l=list.filter(x=>!used.has(x.p.id));let t=l.slice(0,n);
    // bowlers: within 0.10 of the best score left counts as level; the best-scoring one and anyone whose average is within 20% of the best average among them can win it, and most wickets wins
    if(bat==='bowl'&&l.length>=n&&n>0){t=l.slice(0,n-1);const rest=l.slice(n-1),top=rest[0],c=rest.filter(x=>top.s-x.s<0.1),ba=Math.min(...c.map(x=>x.p.bowl.avg)),e=c.filter(x=>x===top||x.p.bowl.avg<=ba*1.2),pk=e.reduce((a,x)=>x.p.bowl.w>a.p.bowl.w||(x.p.bowl.w===a.p.bowl.w&&x.p.bowl.avg<a.p.bowl.avg)?x:a,e[0]);t.push(pk);if(key)TB[key]={top,c,pk,e,ba}}
    // batters: every place is filled the same way: everyone within 0.10 of the best Match Factor left counts as level, and most runs wins (see lvE and lvl)
    else if(bat&&n>0){t=[];const rounds=[];let av=[...l];for(let k=0;k<n&&av.length;k++){const top=av[0],c=av.filter(x=>top.s-x.s<0.1),pk=lvl(c);t.push(pk);rounds.push({top,c,pk});av=av.filter(x=>x!==pk)}if(key)TB[key]=rounds}
    t.forEach(x=>used.add(x.p.id));return t};
  const byBat=fn=>P.filter(p=>batQ(p)&&fn(p)).map(p=>({p,s:p.bat.mf})).sort((a,b)=>b.s-a.s);
  // bowlers: 60% average Match Factor + 40% strike-rate Match Factor
  // all-rounders compete for these places too, on their bowling alone, if they bowl a proper share (same bar as the all-rounder place)
  const AR_OV=15,AR_W=10; // 15+ overs a ${C.one} and 10+ wickets
  const arBowls=p=>p.r==='All-rounder'&&bowlQ(p)&&p.bowl.b/6/p.bowl.m>=AR_OV&&p.bowl.w>=AR_W;
  const bslot=p=>p.r==='Pace bowler'||(arBowls(p)&&p.bowl.bt==='pace')?'Pace':p.r==='Spin bowler'||(arBowls(p)&&p.bowl.bt==='spin')?'Spin':'';
  const byBowl=role=>P.filter(p=>p.r===role&&bowlQ(p)).map(p=>({p,s:p.bowl.bs})).sort((a,b)=>b.s-a.s);
  // anyone who isn't a specialist bowler can win a batting place: batters, all-rounders who bat in the top seven, keeper-batters playing as batters,
  // and keepers who miss out on the gloves (the keeper is picked first, so he's already taken)
  const spec=p=>!/bowler$/i.test(p.r);
  // batting places by usual position: two openers (1-2); No. 3 for anyone who usually bats 1-4 (so openers get an extra chance);
  // No. 5 for anyone who usually bats 4-7; No. 4 for anyone who usually bats 3-7 (not openers). Filled in that order, the more restricted places first.
  const openers=byBat(p=>spec(p)&&isOp(p));
  const middle=byBat(p=>spec(p)&&pos(p)>2.5&&pos(p)<=7);
  const top7=byBat(p=>spec(p)&&pos(p)<=7);
  const pool=(lo,hi)=>top7.filter(x=>pos(x.p)>lo&&pos(x.p)<=hi);
  const P3=pool(0,4.5),P4=pool(2.5,7),P5=pool(3.5,7);
  // The three places after the openers are picked as a group: best Match Factor first, as long as everyone picked can still be fitted
  // into a place (No. 3: usually bats 1-4; No. 4: 3-7; No. 5: 4-7), so a No. 4 who could fill any place never blocks a spare opener from No. 3.
  const el=x=>{const q=pos(x.p);return[q<=4.5,q>2.5&&q<=7,q>3.5&&q<=7]};
  const PM=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]],fits=g=>PM.find(pm=>g.every((x,i)=>el(x)[pm[i]]))||null;
  const top3=()=>{const L=top7.filter(x=>!used.has(x.p.id)),g=[],rounds=[];
    for(let k=0;k<3;k++){const rest=L.filter(x=>!g.includes(x)&&fits([...g,x]));if(!rest.length)break;const top=rest[0],c=rest.filter(x=>top.s-x.s<0.1),pk=lvl(c);g.push(pk);rounds.push({top,c,pk})}
    TB['Top 7']=rounds;
    const pm=fits(g)||[0,1,2],nm=['No. 3','No. 4','No. 5'];g.forEach(x=>used.add(x.p.id));return g.map((x,i)=>({...x,k:'bat',slot:nm[pm[i]]}))};
  const keepers=byBat(p=>isWK(p));
  const ars=P.filter(p=>batQ(p)&&arBowls(p)).map(p=>({p,s:p.bat.mf+p.bowl.bs})).sort((a,b)=>b.s-a.s);
  const pace=byBowl('Pace bowler'),spin=byBowl('Spin bowler');
  const wkPick=take(keepers,1,1,'Wicketkeeper').map(x=>({...x,k:'bat',slot:'Wicketkeeper'}));
  // the all-rounder is picked next, before the batting places, so a genuine all-rounder fills that role rather than a batting place
  const arPick=take(ars,1).map(x=>({...x,k:'ar',slot:'All-rounder'}));
  const pk1=[
    ...take(openers,2,1,'Opener').map(x=>({...x,k:'bat',slot:'Opener'})),
    ...top3(),
    ...wkPick,
    ...(arPick.length?arPick:take(P5,1,1).map(x=>({...x,k:'bat',slot:'No. 5'}))), // no qualifying all-rounder: an extra batter instead
  ];
  // a spin-bowling all-rounder is the spinner: the attack is then four seamers and no specialist spinner
  const spinAR=pk1.find(x=>x.k==='ar'&&x.p.bowl&&x.p.bowl.bt==='spin');
  const picks=[...pk1,
    ...take(pace,spinAR?4:3,'bowl','Pace').map(x=>({...x,k:'bowl',slot:'Pace'})),
    ...take(spin,spinAR?0:1,'bowl','Spin').map(x=>({...x,k:'bowl',slot:'Spin'}))];
  // specialists are picked first; then, best first, any all-rounder left with a higher bowling score than the lowest-rated specialist picked for that type replaces him
  const OUT=new Map(); // replaced specialist -> the all-rounder who took his place
  P.filter(p=>arBowls(p)&&!used.has(p.id)).map(p=>({p,s:p.bowl.bs,slot:bslot(p)})).sort((a,b)=>b.s-a.s).forEach(x=>{
    const L=picks.filter(y=>y.k==='bowl'&&y.slot===x.slot&&y.p.r!=='All-rounder').sort((a,b)=>a.s-b.s)[0];if(!C.arBowl||!L||x.s<=L.s)return;
    picks[picks.indexOf(L)]={...x,k:'bowl'};used.delete(L.p.id);used.add(x.p.id);OUT.set(L.p.id,x)});
  // ---- "Needs a captain": if no one picked has captained 5+ Tests, bring in the qualifying captain who costs the side least ----
  const CAPT=new Set(D.capt||[]),isC=p=>CAPT.has(p.n);let capSwap=null,capNone=false;
  if(S.cap&&!picks.some(x=>isC(x.p))){
    const lowest=slot=>picks.filter(x=>x.slot===slot).sort((a,b)=>a.s-b.s)[0];
    const opts=[];
    P.filter(p=>isC(p)&&!used.has(p.id)).forEach(p=>{
      const add=(slot,k,s)=>{const L=lowest(slot);if(L&&s!=null)opts.push({p,s,k,slot,L,cost:(L.s-s)/L.s})};
      if(spec(p)&&batQ(p)){const ps=pos(p);if(isOp(p))add('Opener','bat',p.bat.mf);if(ps<=4.5)add('No. 3','bat',p.bat.mf);if(ps>2.5&&ps<=7)add('No. 4','bat',p.bat.mf);if(ps>3.5&&ps<=7)add('No. 5','bat',p.bat.mf);if(isWK(p))add('Wicketkeeper','bat',p.bat.mf)}
      const a=ars.find(x=>x.p===p);if(a)add('All-rounder','ar',a.s);
      if(bowlQ(p)&&bslot(p)&&(C.arBowl||p.r!=='All-rounder'))add(bslot(p),'bowl',p.bowl.bs);
    });
    opts.sort((a,b)=>a.cost-b.cost);let c=opts[0];
    // same tie-break as the batting places: captains for the same batting slot within 0.10 of the best one count as level, and most runs wins (see lvE and lvl)
    if(c&&c.k==='bat'){const lv=opts.filter(o=>o.k==='bat'&&o.slot===c.slot&&o.L===c.L&&c.s-o.s<0.1);if(lv.length>1){const best=c;c=lvl(lv);c.tie=lv.filter(o=>o!==c);c.best=best}}
    if(c){const i=picks.indexOf(c.L);picks[i]={p:c.p,s:c.s,k:c.k,slot:c.slot};used.delete(c.L.p.id);used.add(c.p.id);capSwap=c}else capNone=true;
  }
  const capId=(picks.find(x=>isC(x.p))||{p:{}}).p.id;
  const top=picks.filter(x=>x.slot==='Opener').sort((a,b)=>pos(a.p)-pos(b.p)||b.s-a.s);
  // No. 3/4/5 are selection places: once picked, everyone after the openers bats in order of where they usually bat
  const topAR=x=>x.k==='bowl'&&x.p.r==='All-rounder'&&pos(x.p)<=7; // an all-rounder picked as a bowler still bats in his usual place
  const mid=picks.filter(x=>['No. 3','No. 4','No. 5','Wicketkeeper','All-rounder'].includes(x.slot)||topAR(x)).sort((a,b)=>pos(a.p)-pos(b.p)||(((b.p.bat&&b.p.bat.mf)||0)-((a.p.bat&&a.p.bat.mf)||0)));
  const tail=picks.filter(x=>x.k==='bowl'&&!topAR(x)).sort((a,b)=>((b.p.bat&&b.p.bat.avg)||0)-((a.p.bat&&a.p.bat.avg)||0));
  const order=[...top,...mid,...tail];
  const fb=p=>`others averaged ${f(p.bat.ma,1)}`;
  const fw=p=>`other ${p.bowl.bt==='spin'?'spinners':'pacers'} averaged ${f(p.bowl.ma,1)} · SR ${f(p.bowl.sr,1)} (others ${f(p.bowl.msr,1)})`;
  const line=x=>x.k==='bat'?fb(x.p):x.k==='bowl'?fw(x.p):`Batting: ${fb(x.p)}<br>Bowling: ${fw(x.p)}`;
  const rating=x=>x.k==='ar'?`${f(x.p.bat.mf,2)} + ${f(x.p.bowl.bs,2)}`:f(x.s,2);
  const usual=p=>{const v=p.bat&&p.bat.pos;return v?`usually bats ${Math.round(v)}`+(p.bat.op&&v>2.5?', opens now':''):''};
  const nums=x=>x.k==='bat'?[x.p.bat.runs,f(x.p.bat.avg,2),f(x.s,2)]:x.k==='bowl'?[x.p.bowl.w,f(x.p.bowl.avg,2),f(x.s,2)]:[`${x.p.bat.runs}<br>${x.p.bowl.w}w`,`${f(x.p.bat.avg,2)}<br>${f(x.p.bowl.avg,2)}`,`${f(x.p.bat.mf,2)}<br>+${f(x.p.bowl.bs,2)}`];
  const ssx=x=>{const bi=x.p.bat?x.p.bat.i:0,wi=x.p.bowl?x.p.bowl.i:0;return x.k==='bat'?bi<SS:x.k==='bowl'?wi<SS:(bi<SS||wi<SS)};
  // matches and innings in the selected period: innings in the skill picked for (an all-rounder shows batting over bowling)
  const mi=x=>{const q=x.p.bat||x.p.bowl;return [q.m,x.k==='bat'?x.p.bat.i:x.k==='bowl'?x.p.bowl.i:`${x.p.bat.i}<br>${x.p.bowl.i}`]};
  if(only)return order.map(x=>({n:x.p.n,tm:x.p.tms,team:x.p.team,wk:x.slot==='Wicketkeeper',c:x.p.id===capId,v:x.k==='ar'?`${f(x.p.bat.mf,2)} + ${f(x.p.bowl.bs,2)}`:f(x.s,2)}));
  const rows=order.map((x,i)=>{const[a,b,c]=nums(x),[mm,ii]=mi(x);return `<tr><td class="pl"><div class="nm"><span class="rk">${i+1}</span>${plink(x.p.n)}${x.p.id===capId?' <span class="tag">c</span>':''}${x.slot==='Wicketkeeper'?' <span class="tag">wk</span>':''}</div><div class="sub"><i class="sq" style="--c:${TC[x.p.team]}"></i>${esc(cs1(x.p.tms))} · ${['No. 3','No. 4','No. 5'].includes(x.slot)?(i===2?'No. 3':'middle order'):x.slot.toLowerCase()+(x.k==='bowl'&&x.p.r==='All-rounder'?' (all-rounder)':'')}${x.k!=='bowl'&&usual(x.p)?' · '+usual(x.p):''}${ssx(x)?' · <span class="ss">small sample</span>':''}<br>${line(x)}</div></td><td class="k">${mm}</td><td class="k">${ii}</td><td>${a}</td><td>${b}</td><td class="s">${c}</td></tr>`}).join('');
  const nx=(list,n)=>list.filter(x=>!used.has(x.p.id)).slice(0,n);
  // ---- next best for each role: the best players left out, ranked the same way as the XI ----
  const nbRow=x=>{const[a,b,c]=nums(x),[mm,ii]=mi(x);return `<tr><td class="pl"><div class="nm">${plink(x.p.n)}</div><div class="sub"><i class="sq" style="--c:${TC[x.p.team]}"></i>${esc(cs1(x.p.tms))}${x.k!=='bowl'&&usual(x.p)?' · '+usual(x.p):''}${ssx(x)?' · <span class="ss">small sample</span>':''}</div></td><td class="k">${mm}</td><td class="k">${ii}</td><td>${a}</td><td>${b}</td><td class="s">${c}</td></tr>`};
  const shown=new Set(),nbGroup=(lab,list,k)=>(list=list.filter(x=>!shown.has(x.p.id)&&shown.add(x.p.id)),list.length)?`<tr class="gp"><td colspan="6">${lab}</td></tr>`+list.map(x=>nbRow({...x,k})).join(''):'';
  // ---- "Why not…?": explain, in plain terms, what kept a player out ----
  const gone=x=>OUT.has(x.p.id)?`, before making way for the all-rounder ${esc(OUT.get(x.p.id).p.n)}`:'';
  const lastIn=slot=>{if(slot==='Pace'||slot==='Spin')return picks.filter(x=>x.slot===slot).sort((a,b)=>b.s-a.s).pop();if(slot==='Top 7'){const l=picks.filter(x=>['No. 3','No. 4','No. 5'].includes(x.slot)).sort((a,b)=>b.s-a.s);return l[l.length-1]}const l=picks.filter(x=>x.slot===slot);return l[l.length-1]};
  WHY=id=>{
    const p=P.find(q=>q.id===id);if(!p)return'';const N=`<b>${esc(p.n)}</b>`,out=[];
    if(used.has(p.id))return`${N} is in the XI.`;
    if(capSwap&&capSwap.tie&&capSwap.tie.some(o=>o.p.id===p.id))return`${N} would come in as captain, but ${esc(capSwap.p.n)} is within 0.10 of him on Match Factor (${f(capSwap.s,2)} v ${f(p.bat.mf,2)}) and has ${capSwap.p.bat.runs>p.bat.runs?`more runs (${capSwap.p.bat.runs} v ${p.bat.runs})`:`the better average (${f(capSwap.p.bat.avg,2)} v ${f(p.bat.avg,2)})`}, so the tie-break gives ${esc(capSwap.p.n)} the captain's place.`;
    if(capSwap&&capSwap.L.p.id===p.id)return`${N} earned a place on merit (${f(capSwap.L.s,2)}) but makes way for ${esc(capSwap.p.n)} (${f(capSwap.s,2)}), because "Needs a captain" is on and no one else picked has ${C.capHas}.`;
    if(OUT.has(p.id)){const x=OUT.get(p.id);return`${N} was picked first as a ${x.slot==='Spin'?'spinner':'pace bowler'} (bowling score ${f(p.bowl.bs,2)}), but the all-rounder ${esc(x.p.n)} has a better one (<b>${f(x.s,2)}</b>) and takes his place.`}
    const isBowler=/bowler$/i.test(p.r);
    const cmpBat=(slot,lab)=>{const L=lastIn(slot);if(!L)return;const s=p.bat.mf,TR=(TB[slot]||[]).filter(r=>r.c.some(x=>x.p.id===p.id)),T=TR[TR.length-1],lab2=lab.replace(/^an? /,'');
      if(T){const others=T.c.filter(x=>x!==T.top).map(x=>esc(x.p.n)).join(', ');out.push((T.top.p.id===p.id?`As ${lab}, he had the best Match Factor left when ${TR.length>1?'the last place he was in contention for':'a place'} was filled (<b>${f(s,2)}</b>), but ${others} ${T.c.length>2?'were':'was'} within 0.10 of him`:`As ${lab}, his Match Factor is <b>${f(s,2)}</b>, within 0.10 of the best left when ${TR.length>1?'the last place he was in contention for':'a place'} was filled (${esc(T.top.p.n)}, ${f(T.top.s,2)})`)+(lvE(T.c).some(x=>x.p.id===p.id)?`, so they count as level and most runs wins: ${lvE(T.c).map(x=>`${esc(x.p.n)} ${x.p.bat.runs}`).join(', ')}. ${esc(T.pk.p.n)} gets it.`:`, so they count as level. But his average (${f(p.bat.avg,2)}) is more than 20% below the best of them (${f(Math.max(...T.c.map(x=>x.p.bat.avg)),2)}), so he can't win it on runs; ${esc(T.pk.p.n)} gets it.`));return}
      const gap=L.s-s;out.push(`As ${lab}, his Match Factor is <b>${f(s,2)}</b>; the last ${lab2} picked, ${esc(L.p.n)}, is on <b>${f(L.s,2)}</b>${gap>0?` (${f(gap,2)} ahead)`:''}.`)};
    if(!isBowler){
      if(!Q(p.bat))out.push(`He has ${has(p.bat)} batting${S.last?` in his last ${S.last} ${C.many}`:''}; batters need ${minTxt()}.`);
      else if(p.bat.mf==null)out.push(`He hasn't been dismissed yet, so he has no average or Match Factor.`);
      else{
        if(isWK(p)){const K=lastIn('Wicketkeeper');if(K)out.push(`For the gloves, ${esc(K.p.n)} rates higher (Match Factor ${f(K.s,2)} v ${f(p.bat.mf,2)}), so he then competes as a batter.`)}
        const ps=pos(p);
        if(isOp(p))cmpBat('Opener','an opener');if(ps<=7)cmpBat('Top 7','a No. 3–5 batter');
        if(ps>7)out.push(`He usually bats ${Math.round(ps)}, below the top seven, so he can't take a batting place.`);
      }
    }
    if(p.r==='All-rounder'){
      if(!Q(p.bowl))out.push(`For the all-rounder spot${C.arBowl?' or a bowling place':''} he needs ${minTxt()} bowling and has ${has(p.bowl)}.`);
      else if(p.bowl.b/6/p.bowl.m<AR_OV||p.bowl.w<AR_W){const o=p.bowl.b/6/p.bowl.m,lw=p.bowl.w<AR_W;out.push(`For the all-rounder spot${C.arBowl?' or a bowling place':''} he'd need ${AR_OV}+ overs a ${C.one} and ${AR_W}+ wickets; he bowls ${f(o,1)} overs a ${C.one}${lw?` and has ${p.bowl.w} wicket${p.bowl.w===1?'':'s'}`:` (he has ${p.bowl.w} wickets)`}.`)}
      else if(p.bat&&p.bat.mf!=null&&p.bowl.bs!=null){const A=lastIn('All-rounder');if(A){const me=p.bat.mf+p.bowl.bs,dp=Math.abs(me-A.s)<0.01?3:2;out.push(`As an all-rounder he rates ${f(me,dp)} (batting ${f(p.bat.mf,2)} + bowling ${f(p.bowl.bs,2)}); ${esc(A.p.n)} rates ${f(A.s,dp)}${dp===3?', just ahead':''}.`)}}
    }
    if(isBowler||(C.arBowl&&arBowls(p))){
      const slot=isBowler?(p.r==='Spin bowler'?'Spin':'Pace'):bslot(p),lab=slot==='Spin'?'spinner':'pace bowler';
      if(!Q(p.bowl))out.push(`He has ${has(p.bowl)} bowling${S.last?` in his last ${S.last} ${C.many}`:''}; bowlers need ${minTxt()}.`);
      else if(p.bowl.bs==null)out.push(`He hasn't taken a wicket${S.last?' in that window':''}, so he has no bowling Match Factor.`);
      else if(slot==='Spin'&&spinAR)out.push(`No specialist spinner plays, because the all-rounder ${esc(spinAR.p.n)} bowls spin; the attack is four seamers plus him.`);
      else if(TB[slot]&&TB[slot].c.some(x=>x.p.id===p.id)){const T=TB[slot],ok=T.e.some(x=>x.p.id===p.id);out.push((T.top.p.id===p.id?`He has the best bowling score left for the last ${lab} place (<b>${f(p.bowl.bs,2)}</b>), but ${T.c.filter(x=>x!==T.top).map(x=>esc(x.p.n)).join(', ')} ${T.c.length>2?'are':'is'} within 0.10 of him, so they count as level. `:`His bowling score is <b>${f(p.bowl.bs,2)}</b>, within 0.10 of the best left for the last ${lab} place (${esc(T.top.p.n)}, ${f(T.top.s,2)}), so it counts as level. `)+(ok?`Of the level bowlers, he and anyone whose average is within 20% of the best among them (${f(T.ba,2)}) can win it on wickets: ${T.e.map(x=>`${esc(x.p.n)} ${x.p.bowl.w}`).join(', ')}. ${esc(T.pk.p.n)} gets it${gone(T.pk)}.`:`But his average (${f(p.bowl.avg,2)}) is more than 20% worse than the best among them (${f(T.ba,2)}), so he can't win it on wickets; ${esc(T.pk.p.n)} gets it${gone(T.pk)}.`))}
      else{const L=lastIn(slot);if(L)out.push(`His bowling score is <b>${f(p.bowl.bs,2)}</b> (Match Factor ${f(p.bowl.mf,2)} on average, ${f(p.bowl.srmf,2)} on strike rate); the lowest-rated ${lab} in the XI, ${esc(L.p.n)}, scores <b>${f(L.s,2)}</b>.`)}
    }
    if(!out.length)out.push(`He doesn't fit any of the XI's slots on the current rules.`);
    return `${N}: `+out.join(' ');
  };
  const alt=(lab,list,k)=>list.length?`<li><b>${lab}:</b> ${list.map(x=>`${esc(x.p.n)} (${esc(x.p.team)}, ${k==='ar'?f(x.p.bat.mf,2)+' + '+f(x.p.bowl.bs,2):f(x.s,2)})`).join(', ')}</li>`:'';
  const capNote=!S.cap?'':capSwap?`<p class="notes capn">${esc(capSwap.p.n)} comes in as captain for ${esc(capSwap.L.p.n)} (${capSwap.slot.toLowerCase()}, ${f(capSwap.s,2)} v ${f(capSwap.L.s,2)}): no one picked on merit has ${C.capHas}, ${capSwap.tie?`and he edges ${capSwap.tie.map(o=>`${esc(o.p.n)} (${f(o.s,2)}, ${o.p.bat.runs} runs)`).join(', ')} on the 0.10 tie-break with his ${capSwap.p.bat.runs} runs`:`and he's the qualifying captain who costs the side least`}.</p>`:capNone?`<p class="notes capn">No player who has ${C.capHas} qualifies for any slot${S.last?' in this window':''}, so the side has no captain.</p>`:'';
  $('main').innerHTML=`<div class="xig"><div>${!C.divs?'':`<div class="disc dvs" role="group" aria-label="Division">${[1,2].map(k=>`<button data-xd="${k}" aria-pressed="${S.xdiv===k}">${DIVN[k]}</button>`).join('')}</div>`}<label class="chk capk"><input type="checkbox" id="capreq"${S.cap?' checked':''}> Needs a captain (${C.capLab})</label>${capNote}<p class="verdict" style="margin-top:14px">Picked on Match Factor from ${C.divs?DIVN[S.xdiv]+' matches':'all five nations'} ${esc(PERIOD())}: two openers, three more top-seven batters, a wicketkeeper, an all-rounder, three pace bowlers and a spinner (four pace bowlers if the all-rounder bowls spin), in batting order. Everyone needs ${MM?`${MM}+ matches${MM===7?' (half a season)':''} in the division and `:''}${MIN}+ innings in the skill they're picked for (a third of the most innings anyone batted ${C.divs?'in the division ':''}in this period, never fewer than 5${C.divs?'':'; 20 for the whole decade'}); anyone with fewer than ${SS} innings is marked as a small sample.</p>
<div class="tw"><table class="xi"><thead><tr><th class="pl">Player</th><th>M</th><th>Inn</th><th>Runs / Wkts</th><th>Ave</th><th>MF</th></tr></thead><tbody>${rows}</tbody></table></div>
</div><div><h2>Next best</h2><p class="notes" style="margin-top:4px">The best players left out of the XI for each role, ranked the same way.</p><div class="tw"><table class="xi"><thead><tr><th class="pl">Player</th><th>M</th><th>Inn</th><th>Runs / Wkts</th><th>Ave</th><th>MF</th></tr></thead><tbody>${nbGroup('Openers',nx(openers,3),'bat')}${nbGroup('Top &amp; middle order (usually bat 3–7)',nx(middle.filter(x=>!shown.has(x.p.id)),3),'bat')}${nbGroup('Wicketkeepers',nx(keepers.filter(x=>!shown.has(x.p.id)),2),'bat')}${nbGroup('All-rounders',nx(ars,2),'ar')}${nbGroup('Pace bowlers',nx(pace.filter(x=>!shown.has(x.p.id)),3),'bowl')}${nbGroup('Spin bowlers',nx(spin.filter(x=>!shown.has(x.p.id)),2),'bowl')}</tbody></table></div>
<h2>Why not…?</h2>
<div class="why"><select id="whysel" aria-label="Pick a player who isn't in the XI"><option value="">Choose a player</option>${D.teams.map((t,ti)=>`<optgroup label="${esc(t.name)}">${P.filter(p=>p.ti===ti&&!used.has(p.id)).sort((a,b)=>a.n.localeCompare(b.n)).map(p=>`<option value="${esc(p.id)}">${esc(p.n)}</option>`).join('')}</optgroup>`).join('')}</select></div>
<div class="wout" id="wout" aria-live="polite"></div>
<p class="notes"><a href="#guide">How Match Factor works and how the XI is picked</a></p></div></div>`;
}
// ---------- form charts: cumulative average and Match Factor after each Test ----------
function series(p,m){
  const h=p.hist||[];let R=0,O=0,CR=0,CD=0,B=0;const out=[];
  h.forEach((x,i)=>{
    const sea=m==='bat'?x[6]:x[8];
    if(m==='bat'){const[lab,inn,r,o,cr,cd]=x;R+=r;O+=o;CR+=cr;CD+=cd;const avg=O?R/O:null,ma=CD?CR/CD:null;
      out.push({i,lab,sea,r,o,avg,mf:avg!=null&&ma?avg/ma:null,txt:inn?`${r} run${r===1?'':'s'} in ${inn} inns${inn-o>0?` (${inn-o} not out)`:''}`:'Did not bat'});}
    else{const[lab,b,r,w,cr,cw]=x;B+=b;R+=r;O+=w;CR+=cr;CD+=cw;const avg=O?R/O:null,ma=CD?CR/CD:null;
      out.push({i,lab,sea,r,o:w,avg,mf:avg&&ma?ma/avg:null,txt:b?`${w}/${r} off ${ov(b)} overs`:'Did not bowl'});}
  });return out;
}
function formBlock(p,m){
  if(!p.hist||p.hist.length<2)return'';
  return `<div class="fx"><div class="fxh"><h3>${cap1(C.one)} by ${C.one}</h3><button data-expand="${esc(p.n)}" data-mode="${m}"><svg viewBox="0 0 16 16"><path d="M10 2h4v4M6 14H2v-4M14 2 9 7M2 14l5-5"/></svg>Expand</button></div>
<div class="cw"><div class="cs"><svg class="ch" data-chart="${esc(p.n)}" data-mode="${m}" data-mini="1" role="img" aria-label="${esc(p.n)}: ${m==='bat'?'batting':'bowling'} average and Match Factor after each ${C.one}"></svg></div><svg class="ax" aria-hidden="true"></svg></div>
<div class="fxk"><span style="--c:var(--ink)"><i></i>Average${m==='bowl'?' (lower is better)':''}</span><span style="--c:var(--acc)"><i></i>Match Factor</span></div></div>`;
}
const findP=(n,m)=>{const t=TEAM();return (m==='bat'?t.bat:t.bowl).find(p=>p.n===n)};
let ro=null;
function mountCharts(){
  if(ro)ro.disconnect();
  ro=new ResizeObserver(es=>es.forEach(e=>{const sv=e.target.querySelector('svg.ch');if(sv)draw(sv)}));
  document.querySelectorAll('.cs').forEach(c=>{if(c.querySelector('svg.ch[data-mini]'))ro.observe(c)});
}
function draw(svg,act){
  const p=svg._p||findP(svg.dataset.chart,svg.dataset.mode);if(!p)return;
  const m=svg.dataset.mode,mini=!!svg.dataset.mini,data=series(p,m);svg._p=p;svg._d=data;
  const n=data.length,pad={l:44,r:14};
  // each Test gets a slot wide enough for the season labels; the chart scrolls sideways if it needs more room than the screen
  const cs=svg.parentElement,ax=cs.parentElement.querySelector('svg.ax');let A='';
  const cw=Math.max(260,cs.clientWidth),fit=svg.dataset.fit&&cw>560,slot=Math.max((cw-pad.l-pad.r)/n,fit?7:mini?92:112);
  const W=pad.l+pad.r+slot*n;svg.style.width=W+'px';
  const ph=mini?62:Math.min(190,Math.max(140,cw*.28)),gap=mini?30:44,top=mini?20:24,bot=mini?6:34,H=top+ph+gap+ph+bot;
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.setAttribute('height',H);
  const x=i=>pad.l+slot*(i+.5),xe=i=>pad.l+slot*i;
  const bands=[];data.forEach((d,i)=>{const b=bands[bands.length-1];if(b&&b.sea===d.sea){b.b=i;b.r+=d.r;b.o+=d.o}else bands.push({sea:d.sea,a:i,b:i,r:d.r,o:d.o})});
  const showB=bands.length&&bands[0].sea;
  const panel=(key,y0,cls,lab,dec,ref)=>{
    const v=data.map(d=>d[key]).filter(z=>z!=null);if(!v.length)return`<text x="${pad.l}" y="${y0+ph/2}">No ${lab.toLowerCase()} yet</text>`;
    let lo=Math.min(...v,ref??Infinity),hi=Math.max(...v,ref??-Infinity);const sp=(hi-lo)||Math.max(1,hi*.2);lo-=sp*.12;hi+=sp*.12;
    if(key==='avg'&&showB)hi+=(hi-lo)*(mini?.75:.45); // headroom inside the panel for the season labels
    if(lo<0)lo=0;
    const y=z=>y0+ph-(z-lo)/(hi-lo)*ph;
    const ticks=[lo+(hi-lo)*.1,(lo+hi)/2,hi-(hi-lo)*.1];
    let g=ticks.map(t=>`<line class="gr" x1="0" x2="${W-pad.r}" y1="${y(t).toFixed(1)}" y2="${y(t).toFixed(1)}"/>`).join('');
    A+=ticks.map(t=>`<text x="${pad.l-6}" y="${(y(t)+4).toFixed(1)}" text-anchor="end">${t.toFixed(key==='mf'?1:0)}</text>`).join('');
    if(ref!=null)g+=`<line class="ref" x1="0" x2="${W-pad.r}" y1="${y(ref).toFixed(1)}" y2="${y(ref).toFixed(1)}"/>`;
    let path='',pen=false;data.forEach((d,i)=>{const z=d[key];if(z==null){pen=false;return}path+=(pen?'L':'M')+x(i).toFixed(1)+' '+y(z).toFixed(1);pen=true});
    g+=`<path class="${cls==='1'?'l1':'l2'}" d="${path}"/>`;
    g+=data.map((d,i)=>d[key]==null?'':`<circle class="d${cls}${act===i?' on':''}" cx="${x(i).toFixed(1)}" cy="${y(d[key]).toFixed(1)}" r="${act===i?5.5:mini||slot<22?3:4}"/>`).join('');
    const last=[...data].reverse().find(d=>d[key]!=null),shown=act!=null&&data[act][key]!=null?data[act][key]:last[key];
    A+=`<text class="pl" x="${pad.l}" y="${y0-7}">${lab} <tspan style="font-weight:700">${shown.toFixed(dec)}</tspan></text>`;
    return g;
  };
  let g='';
  if(showB)bands.forEach((b,k)=>{const x0=xe(b.a),x1=xe(b.b+1);
    if(k%2===1)g+=`<rect class="bd" x="${x0.toFixed(1)}" y="${top-4}" width="${(x1-x0).toFixed(1)}" height="${(ph*2+gap+8).toFixed(1)}"/>`;
    if(k>0)g+=`<line class="sep" x1="${x0.toFixed(1)}" x2="${x0.toFixed(1)}" y1="${top-4}" y2="${top+ph+gap+ph+4}"/>`});
  if(act!=null)g+=`<line class="cx" x1="${x(act).toFixed(1)}" x2="${x(act).toFixed(1)}" y1="${top-4}" y2="${top+ph+gap+ph}"/>`;
  g+=panel('avg',top,'1',m==='bowl'?'Bowling average':'Average',2,null);
  g+=panel('mf',top+ph+gap,'2','Match Factor',2,1);
  // season labels sit inside the average panel, at the top of each band
  if(showB)bands.forEach((b,k)=>{const x0=xe(b.a),x1=xe(b.b+1);if(x1-x0<(b.sea.length>5?96:66))return;const av=b.o?b.r/b.o:null,fs=mini?11.5:12.5,halo=k%2===1?'var(--faint)':'var(--bg)';
    g+=`<g class="blab" data-x0="${x0}" data-x1="${x1}"><text class="bn" y="${(top+fs+3).toFixed(1)}" text-anchor="middle" style="font-size:${fs}px;stroke:${halo}">${esc(b.sea)}</text><text class="bv" y="${(top+fs*2+6).toFixed(1)}" text-anchor="middle" style="font-size:${fs+1}px;stroke:${halo}">ave ${av==null?'–':av.toFixed(2)}</text></g>`});
  if(!mini&&slot>=84)g+=data.map((d,i)=>`<text x="${x(i).toFixed(1)}" y="${H-12}" text-anchor="middle" style="${act===i?'fill:var(--ink);font-weight:600':''}">${esc(d.lab.split(',')[0].replace('v ',''))}</text>`).join('');
  // too many matches to name each one: mark where each year starts instead
  if(!mini&&slot<84){let y0='',lx=-99;data.forEach((d,i)=>{const y=p.hist[i][m==='bat'?7:9].slice(0,4);if(y!==y0){y0=y;const px=xe(i)+3;if(px-lx>34){lx=px;g+=`<text x="${px.toFixed(1)}" y="${H-12}">${y}</text>`}}})}
  svg.innerHTML=g;svg._x=x;
  // pinned layer: y-axis numbers and panel headings stay put while the plot scrolls underneath
  if(ax){ax.setAttribute('viewBox',`0 0 ${cw} ${H}`);ax.setAttribute('height',H);
    ax.innerHTML=`<rect class="axb" x="0" y="0" width="${pad.l-2}" height="${H}"/>`+A;}
  if(!svg._scrolled){svg._scrolled=1;cs.scrollLeft=cs.scrollWidth;cs.addEventListener('scroll',()=>placeLabels(svg),{passive:true})}
  svg._pl=pad.l;placeLabels(svg);
}
// keep each season label centred on the part of its band that's on screen
function placeLabels(svg){
  const cs=svg.parentElement,k=svg.viewBox.baseVal.width/(svg.clientWidth||1),v0=cs.scrollLeft*k+(svg._pl||44),v1=(cs.scrollLeft+cs.clientWidth)*k;
  svg.querySelectorAll('g.blab').forEach(gr=>{const x0=+gr.dataset.x0,x1=+gr.dataset.x1;
    let w=0;gr.querySelectorAll('text').forEach(t=>{try{w=Math.max(w,t.getComputedTextLength())}catch(e){w=Math.max(w,90)}});
    const lo=Math.max(x0,v0),hi=Math.min(x1,v1);let c=hi>lo?(lo+hi)/2:(x0+x1)/2;
    c=Math.max(x0+w/2+6,Math.min(x1-w/2-6,c));
    gr.querySelectorAll('text').forEach(t=>t.setAttribute('x',c.toFixed(1)))});
}
function nearest(svg,ev){const r=svg.getBoundingClientRect(),W=svg.viewBox.baseVal.width,px=(ev.clientX-r.left)*W/r.width;let b=0,bd=1e9;svg._d.forEach((d,i)=>{const dd=Math.abs(svg._x(i)-px);if(dd<bd){bd=dd;b=i}});return b}
let sheetSvg=null,lastFocus=null;
function openSheet(n,m){
  const p=findP(n,m);if(!p)return;lastFocus=document.activeElement;
  const data=series(p,m);
  const ov=document.createElement('div');ov.className='ov';ov.innerHTML=`<div class="sh" role="dialog" aria-modal="true" aria-labelledby="shn">
<div class="shh"><div><h2 id="shn">${esc(p.n)}</h2><p><i class="sq" style="--c:${TC[p.tm]}"></i>${esc(p.tms)} · ${m==='bat'?'batting':'bowling'} ${esc(PERIOD())}</p></div><button class="x" aria-label="Close">×</button></div>
<div class="cw"><div class="cs"><svg class="ch" id="bigch" data-chart="${esc(p.n)}" data-mode="${m}" role="img" aria-label="Chart of average and Match Factor after each ${C.one}"></svg></div><svg class="ax" aria-hidden="true"></svg></div>
<div class="fxk"><span style="--c:var(--ink)"><i></i>Average after each ${C.one}${m==='bowl'?' (lower is better)':''}</span><span style="--c:var(--acc)"><i></i>Match Factor after each ${C.one} (dashed line = 1.00, par for the conditions)</span></div>
<div class="rd" id="rd" aria-live="polite"></div>
<div class="tw"><table class="tt"><thead><tr><th class="pl">${cap1(C.one)}</th><th>This ${C.one}</th><th>Ave</th><th>MF</th></tr></thead><tbody>${data.map((d,i)=>`${d.sea&&(i===0||data[i-1].sea!==d.sea)?`<tr class="gp"><td colspan="4">${esc(d.sea)}</td></tr>`:''}<tr data-i="${i}"><td>${i+1}. ${esc(d.lab)}</td><td>${esc(d.txt)}</td><td>${f(d.avg,2)}</td><td>${f(d.mf,2)}</td></tr>`).join('')}</tbody></table></div>
<p class="notes" style="margin-top:12px">Each point is the running figure after that ${C.one}, so you can see form building or fading. The shaded bands split the period into ${C.bands}, each labelled inside the chart with the player's average for just that season. Swipe sideways if the chart is wider than your screen. Tap a point (or a row below) to see that ${C.one}, and swipe the chart sideways to scroll.</p></div>`;
  document.body.appendChild(ov);document.body.style.overflow='hidden';
  const svg=ov.querySelector('#bigch');sheetSvg=svg;svg.tabIndex=0;
  let act=data.length-1;
  const set=(i,follow)=>{act=Math.max(0,Math.min(data.length-1,i));draw(svg,act);if(follow){const c=svg.parentElement,px=svg._x(act)*svg.clientWidth/svg.viewBox.baseVal.width;if(px<c.scrollLeft+50||px>c.scrollLeft+c.clientWidth-20)c.scrollLeft=px-c.clientWidth/2}const d=data[act];
    ov.querySelector('#rd').innerHTML=`<b>${cap1(C.one)} ${act+1}, ${esc(d.lab)}</b><br>${esc(d.txt)} · average after it <b>${f(d.avg,2)}</b> · Match Factor <b>${f(d.mf,2)}</b>`;
    ov.querySelectorAll('table.tt tr[data-i]').forEach(r=>r.classList.toggle('on',+r.dataset.i===act))};
  const r2=new ResizeObserver(()=>set(act));r2.observe(svg.parentElement);
  // tapping a point only selects it; the chart never jumps or scrolls under your finger
  svg.addEventListener('click',e=>set(nearest(svg,e)));
  svg.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')set(nearest(svg,e))});
  svg.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();set(act+1,1)}if(e.key==='ArrowLeft'){e.preventDefault();set(act-1,1)}});
  ov.querySelector('tbody').addEventListener('click',e=>{const r=e.target.closest('tr[data-i]');if(r)set(+r.dataset.i,1)});
  const close=()=>{r2.disconnect();ov.remove();document.body.style.overflow='';document.removeEventListener('keydown',esck);lastFocus&&lastFocus.focus&&lastFocus.focus()};
  const esck=e=>{if(e.key==='Escape')close()};document.addEventListener('keydown',esck);
  ov.addEventListener('click',e=>{if(e.target===ov||e.target.closest('.x'))close()});
  set(act);ov.querySelector('.x').focus();
}
function render(){header();controls();S.mode==='cmp'?compare():S.mode==='xi'?bestXI():table();save()}
$('teams').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S.team=+b.dataset.i;S.cdiv=0;open.clear();if(C.divs)build();render()});
$('qual').addEventListener('change',e=>{S.qual=e.target.checked;render()});
// Reset filters: back to the latest season, all matches, both divisions, all grounds, every role, the innings minimum on, no search, sorted by average (the tab and team stay)
$('reset').addEventListener('click',()=>{Object.assign(S,{last:0,from:C.def||YEARS()[0],yrs:[],where:'',div:C.ddiv||0,cdiv:0,same:false,rm:{},qual:true,qprev:true,role:DROLE(),sort:'avg',dir:null});$('q').value='';open.clear();build();render()});
$('role').addEventListener('change',e=>{S.role=e.target.value;open.clear();if(S.same)build();render()});
$('same').addEventListener('change',e=>{S.same=e.target.checked;build();render()});
$('from').addEventListener('change',e=>{const prev=S.from;S.from=e.target.value;
  if(S.from==='custom'&&!(S.yrs||[]).length)S.yrs=[/^\d{4}$/.test(prev)?prev:YEARS()[0]]; // start from the year you were looking at
  open.clear();build();render()});
$('yrs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const y=b.dataset.y,i=S.yrs.indexOf(y);
  if(i>=0){if(S.yrs.length>1)S.yrs.splice(i,1)}else S.yrs.push(y); // at least one year stays selected
  open.clear();build();render()});
$('div').addEventListener('change',e=>{S[onCounty()?'cdiv':'div']=+e.target.value;open.clear();build();render()});
$('lastn').addEventListener('change',e=>{S.last=+e.target.value;open.clear();build();render()});
// a home/away/conditions split turns the 5+ innings filter off (samples are small); going back to All restores it
$('where').addEventListener('change',e=>{const was=S.where;S.where=e.target.value;if(S.where&&!was){S.qprev=S.qual;S.qual=false}else if(!S.where&&was)S.qual=S.qprev;open.clear();build();render()});
$('sortsel').addEventListener('change',e=>{S.sort=e.target.value;S.dir=null;table()});
$('q').addEventListener('input',()=>{if(S.mode!=='cmp')table()});
$('main').addEventListener('click',e=>{
  if(e.target.closest('a'))return;
  const xd=e.target.closest('[data-xd]');if(xd){S.xdiv=+xd.dataset.xd;build();render();return}
  const h=e.target.closest('th button');if(h){const k=h.dataset.k;if(k===S.sort)S.dir=!isAsc();else{S.sort=k;S.dir=null}controls();table();return}
  const ex=e.target.closest('[data-expand]')||e.target.closest('svg.ch[data-mini]');if(ex){openSheet(ex.dataset.expand||ex.dataset.chart,ex.dataset.mode);return}
  const r=e.target.closest('tr.r');if(r){const n=r.dataset.n;open.has(n)?open.delete(n):open.add(n);table()}});
$('main').addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('tr.r')){e.preventDefault();e.target.click()}});
$('main').addEventListener('change',e=>{if(e.target.id==='capreq'){S.cap=e.target.checked;render();return}if(e.target.id==='whysel'){$('wout').innerHTML=e.target.value&&WHY?WHY(e.target.value):'';return}
  if(/^pk[01]$/.test(e.target.id)){const i=+e.target.id[2];S.cmp[i]=e.target.value;if(S.cmp[0]===S.cmp[1])S.cmp[1-i]=null;compare()}});
