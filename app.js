
(function(){
'use strict';
var BUILD='20261214b';
var tg=window.Telegram&&window.Telegram.WebApp;
var inTG=!!(tg&&tg.platform&&tg.platform!=='unknown');
var qs=new URLSearchParams(location.search);
var $app=document.getElementById('app'),$tabs=document.getElementById('tabs'),$bbar=document.getElementById('bbar');
function ver(v){try{return tg&&tg.isVersionAtLeast&&tg.isVersionAtLeast(v)}catch(e){return false}}

/* ---------- theme ---------- */
var DARK={'bg-color':'#17212b','secondary-bg-color':'#0e1621','section-bg-color':'#17212b','text-color':'#f5f5f5','hint-color':'#708499','link-color':'#6ab3f3','button-color':'#5288c1','button-text-color':'#ffffff','accent-text-color':'#6ab2f2','section-separator-color':'#2b3846'};
var LIGHT={'bg-color':'#ffffff','secondary-bg-color':'#f0f1f5','section-bg-color':'#ffffff','text-color':'#000000','hint-color':'#8a8f98','link-color':'#2481cc','button-color':'#2481cc','button-text-color':'#ffffff','accent-text-color':'#2481cc','section-separator-color':'#e3e5e8'};
function applyTheme(){
  var forced=qs.get('theme');var dark;
  if(forced)dark=forced==='dark';else if(inTG)dark=tg.colorScheme==='dark';else dark=window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.classList.toggle('dark',!!dark);
  if(!inTG||forced){var p=dark?DARK:LIGHT,st=document.documentElement.style;for(var k in p)st.setProperty('--tg-theme-'+k,p[k])}
  try{if(inTG){var bg=getComputedStyle(document.documentElement).getPropertyValue('--tg-theme-secondary-bg-color').trim();if(ver('6.1')){tg.setHeaderColor('secondary_bg_color');tg.setBackgroundColor('secondary_bg_color')}if(ver('7.10')&&tg.setBottomBarColor)tg.setBottomBarColor('bg_color')}}catch(e){}
}
applyTheme();
if(tg){try{tg.ready();tg.expand();if(ver('7.7')&&tg.disableVerticalSwipes)tg.disableVerticalSwipes();tg.onEvent('themeChanged',function(){applyTheme()})}catch(e){}}

/* ---------- storage ---------- */
var KEY='oge_phys_v2',OLD='oge_phys_v1';
function blank(){return {v:2,t:{},p2:{},cards:{},newDay:0,newCnt:0,exams:[],last:null,vr:null,ts:0,mig:0}}
function loadLocal(){try{var o=JSON.parse(localStorage.getItem(KEY)||'null');if(!o)return null;var b=blank();for(var k in o)b[k]=o[k];return b}catch(e){return null}}
var S=loadLocal()||blank();
var cloudOK=false;try{cloudOK=!!(inTG&&tg.CloudStorage&&ver('6.9'))}catch(e){}
var cloudTimer;
function save(){S.ts=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}
  if(!cloudOK)return;clearTimeout(cloudTimer);cloudTimer=setTimeout(function(){
    var str=JSON.stringify(S),parts=[];for(var i=0;i<str.length;i+=3800)parts.push(str.slice(i,i+3800));
    try{parts.forEach(function(p,i){tg.CloudStorage.setItem('v2_'+i,p)});tg.CloudStorage.setItem('v2n',String(parts.length))}catch(e){}
  },1000)}
function cloudGet(prefix,nkey,cb){try{tg.CloudStorage.getItem(nkey,function(err,n){n=parseInt(n,10);if(err||!n)return cb(null);var keys=[];for(var i=0;i<n;i++)keys.push(prefix+i);
  tg.CloudStorage.getItems(keys,function(e2,vals){if(e2||!vals)return cb(null);try{cb(JSON.parse(keys.map(function(k){return vals[k]||''}).join('')))}catch(e){cb(null)}})})}catch(e){cb(null)}}
function cloudLoad(done){if(!cloudOK)return done();cloudGet('v2_','v2n',function(o){
  if(o&&o.ts&&o.ts>(S.ts||0)){var b=blank();for(var k in o)b[k]=o[k];S=b;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
  if(!S.mig){cloudGet('s','n',function(old){if(old)migrate(old);done()})}else done()})}
var MIG={};
function migrate(old){ // карточки из прошлой версии приложения (oge_phys_v1)
  if(!old||!old.cards)return;var n=0;
  for(var k in old.cards){var nk=MIG[k];if(nk&&!S.cards[nk]){S.cards[nk]=old.cards[k];n++}}
  if(old.newDay)S.newDay=old.newDay;if(old.newCnt)S.newCnt=old.newCnt;
  S.mig=1;if(n)save();
}
function migrateLocal(){if(S.mig)return;try{var o=JSON.parse(localStorage.getItem(OLD)||'null');if(o)migrate(o)}catch(e){}if(!cloudOK)S.mig=1}

/* ---------- utils ---------- */
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function hap(t){try{if(!tg||!tg.HapticFeedback||!ver('6.1'))return;if(t==='ok')tg.HapticFeedback.notificationOccurred('success');else if(t==='bad')tg.HapticFeedback.notificationOccurred('error');else if(t==='mid')tg.HapticFeedback.notificationOccurred('warning');else tg.HapticFeedback.selectionChanged()}catch(e){}}
function today(){var d=new Date();return Math.floor((d.getTime()-d.getTimezoneOffset()*60000)/864e5)}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),x=a[i];a[i]=a[j];a[j]=x}return a}
function plural(n,a,b,c){var m=n%10,h=n%100;return (m===1&&h!==11)?a:(m>=2&&m<=4&&(h<10||h>=20))?b:c}
function toast(msg){var d=document.createElement('div');d.className='toast';d.textContent=msg;document.body.appendChild(d);setTimeout(function(){d.remove()},1800)}
function confirmBox(msg,cb){if(inTG&&ver('6.2'))tg.showConfirm(msg,function(ok){if(ok)cb()});else if(window.confirm(msg))cb()}
function openLink(u){if(inTG)try{tg.openLink(u);return}catch(e){}window.open(u,'_blank')}

/* ---------- data ---------- */
var IDX=null,FORM=null,METH=null,LCACHE={};
function getJSON(u){return fetch(u+(u.indexOf('?')<0?'?':'&')+'b='+BUILD).then(function(r){if(!r.ok)throw new Error(u+' '+r.status);return r.json()})}
function line(n){if(!LCACHE[n])LCACHE[n]=getJSON('data/l/'+n+'.json');return LCACHE[n]}
function L(n){return IDX.lines[n-1]}
var TASKS={};function idxTasks(arr){arr.forEach(function(t){TASKS[t.id]=t});return arr}
function lineByTask(id){var t=TASKS[id];return t?t.line:null}

/* ---------- scoring (по спецификации ОГЭ 2026) ---------- */
function normNum(s){s=String(s||'').replace(/\s/g,'').replace('−','-').replace(',','.');if(!/^[-+]?\d*\.?\d+$/.test(s))return NaN;return parseFloat(s)}
function scoreOne(t,a,e){var mx=t.pts;a=String(a||'');
  if(t.fmt==='num'){var x=normNum(a),y=normNum(e);return (isFinite(x)&&Math.abs(x-y)<1e-9)?mx:0}
  if(t.fmt==='single')return a===e?mx:0;
  if(t.fmt==='multi2'){if(a.length>e.length)return 0;var A=a.split(''),miss=0;e.split('').forEach(function(c){var k=A.indexOf(c);if(k>=0)A.splice(k,1);else miss++});var extra=A.length;if(!miss&&!extra)return mx;if(miss<=1&&extra<=1&&mx>1)return 1;return 0}
  var wrong=0;for(var i=0;i<e.length;i++)if(a[i]!==e[i])wrong++;if(a.length>e.length)wrong+=a.length-e.length;
  if(!wrong)return mx;if(wrong===1&&mx>1)return 1;return 0}
function score(t,a){var best=0;(t.ans||[]).forEach(function(e){best=Math.max(best,scoreOne(t,a,e))});return best}
function ansShow(t){return (t.ans||[]).join(' или ')}

/* ---------- stats ---------- */
function lineStat(n){var p=0,m=0,tried=0;for(var id in S.t){var r=S.t[id];if(r[3]!==n)continue;tried++;p+=r[0];m+=r[1]}return {tried:tried,ratio:m?p/m:null}}
function totals(){var p=0,m=0,c=0,ok=0;for(var id in S.t){var r=S.t[id];c++;p+=r[0];m+=r[1];if(r[0]===r[1])ok++}return {count:c,ok:ok,pct:m?Math.round(p/m*100):0}}
function cls(r){return r==null?'':r>=0.8?'c2':r>=0.5?'c1':'c0'}

/* ---------- cards (Лейтнер) ---------- */
var IV=[0,1,3,7,14,30],NEW_PER_DAY=8;
function newLeft(){return S.newDay===today()?Math.max(0,NEW_PER_DAY-S.newCnt):NEW_PER_DAY}
function cardQueue(sec){if(!FORM)return [];var d=today(),due=[],fresh=[];FORM.formulas.forEach(function(f){if(sec&&sec!=='all'&&f.sec!==sec)return;var c=S.cards[f.id];if(!c)fresh.push(f.id);else if(c[1]<=d)due.push(f.id)});return shuffle(due).concat(fresh.slice(0,newLeft()))}
function rateCard(id,r){var c=S.cards[id]||[0,0],box=c[0];if(box===0){if(S.newDay!==today()){S.newDay=today();S.newCnt=0}S.newCnt++}
  if(r===0)box=1;else if(r===1)box=Math.max(1,box);else box=Math.min(5,box+1);S.cards[id]=[box,today()+(r===0?0:(r===1?1:IV[box]))];save()}
function boxCounts(){var b=[0,0,0,0,0,0];if(FORM)FORM.formulas.forEach(function(f){var c=S.cards[f.id];b[c?c[0]:0]++});return b}
function FM(id){for(var i=0;i<FORM.formulas.length;i++)if(FORM.formulas[i].id===id)return FORM.formulas[i]}

/* ---------- navigation ---------- */
var TAB='home',STACK=[{v:'home'}],V=STACK[0];
function go(view){STACK.push(view);V=view;render(1)}
function back(){if(V.v==='vrun'){V=STACK[STACK.length-1];}
  if(STACK.length>1){STACK.pop();V=STACK[STACK.length-1];render(-1)}else if(TAB!=='home'){setTab('home')}}
function setTab(t){TAB=t;var root={home:'home',tasks:'tasks',variant:'variant',formulas:'formulas',progress:'progress'}[t];STACK=[{v:root}];V=STACK[0];render(0)}
if(tg&&tg.BackButton){try{tg.BackButton.onClick(function(){hap();back()})}catch(e){}}

/* main button */
var mainFn=null;
function setMain(text,fn,active){mainFn=fn;
  if(inTG){try{tg.MainButton.setParams({text:text,is_visible:true,is_active:active!==false,color:getComputedStyle(document.documentElement).getPropertyValue('--tg-theme-button-color').trim()||undefined,text_color:getComputedStyle(document.documentElement).getPropertyValue('--tg-theme-button-text-color').trim()||undefined});}catch(e){try{tg.MainButton.setText(text);tg.MainButton.show()}catch(e2){}}}
  var fb=document.getElementById('fbmain');if(fb){fb.textContent=text;fb.disabled=active===false;fb.style.display=inTG?'none':''}
  updateBar()}
function hideMain(){mainFn=null;if(inTG)try{tg.MainButton.hide()}catch(e){}var fb=document.getElementById('fbmain');if(fb)fb.style.display='none';updateBar()}
if(inTG){try{tg.MainButton.onClick(function(){if(mainFn)mainFn()})}catch(e){}}
window.__mainClick=function(){hap();if(mainFn)mainFn()};
function updateBar(){var hasInput=!!document.querySelector('#bbar .numin');var fbv=!inTG&&mainFn;document.body.classList.toggle('has-bar',!!(hasInput||fbv))}
function setBarContent(html){var b=document.getElementById('bslot');b.innerHTML=html||''}

/* ---------- rendering ---------- */
var ICON={
 home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
 tasks:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>',
 variant:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/></svg>',
 formulas:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h-3.5L8 20M5.5 10H12M15 12l5 6M20 12l-5 6"/></svg>',
 progress:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>'};
var TABN={home:'Главная',tasks:'Задания',variant:'Вариант',formulas:'Формулы',progress:'Прогресс'};
function renderTabs(){$tabs.innerHTML='<div class="in">'+['home','tasks','variant','formulas','progress'].map(function(t){return '<button data-tab="'+t+'" class="'+(TAB===t?'on':'')+'">'+ICON[t]+'<span>'+TABN[t]+'</span></button>'}).join('')+'</div>'}
var VIEWS={},AFTER=null,timerInt=null;
function render(dir){
  clearInterval(timerInt);timerInt=null;AFTER=null;setBarContent('');
  var isRoot=STACK.length===1;
  document.body.classList.toggle('notabs',!isRoot);document.body.classList.toggle('tabs-visible',isRoot);
  if(tg&&tg.BackButton&&ver('6.1')){try{if(!isRoot||TAB!=='home')tg.BackButton.show();else tg.BackButton.hide()}catch(e){}}
  renderTabs();
  var out=VIEWS[V.v]?VIEWS[V.v]():'';
  if(out&&out.then){$app.innerHTML='<div class="empty">Загрузка…</div>';hideMain();out.then(function(h){$app.innerHTML=h;post(dir)}).catch(function(e){$app.innerHTML='<div class="empty">Не удалось загрузить данные.<br><small>'+esc(e.message)+'</small></div>'});return}
  $app.innerHTML=out;post(dir)}
function post(dir){if(dir){$app.classList.remove('slide-l','slide-r');void $app.offsetWidth;$app.classList.add(dir>0?'slide-l':'slide-r')}
  if(!AFTER||!AFTER.keepMain)hideMain();if(AFTER&&AFTER.fn)AFTER.fn();updateBar();if(dir!==undefined&&!(AFTER&&AFTER.keepScroll))window.scrollTo(0,0)}

/* --- HOME --- */
VIEWS.home=function(){var tt=totals(),dc=cardQueue('all').length;
  var h='<div class="hero"><h1>Физика ОГЭ</h1><div class="hint">Задания ФИПИ · 22 номера как на экзамене</div><div class="kpis"><div class="kpi"><b>'+tt.count+'</b><span>решено</span></div><div class="kpi"><b>'+(tt.count?tt.pct+'%':'—')+'</b><span>точность</span></div><div class="kpi"><b>'+dc+'</b><span>карточек сегодня</span></div></div></div>';
  if(S.vr&&!S.vr.done){h+='<button class="card li" data-act="vcont" style="border-radius:16px"><div class="num" style="background:var(--btn);color:var(--btn-text)">⏱</div><div class="grow"><div class="t">Вернуться к варианту</div><div class="s">Отвечено '+Object.keys(S.vr.a).length+' из 22</div></div><div class="chev">›</div></button>'}
  if(S.last&&TASKS_LAST()){var l=L(S.last.n);h+='<button class="card li" data-act="cont" style="border-radius:16px"><div class="num">'+S.last.n+'</div><div class="grow"><div class="t">Продолжить: № '+S.last.n+'</div><div class="s">'+esc(l.title)+'</div></div><div class="chev">›</div></button>'}
  h+='<div class="tiles"><button class="tile" data-act="vstart"><div class="ic">📝</div><div><b>Вариант как на ОГЭ</b><br><span>22 задания · 180 мин · оценка</span></div></button>'+
     '<button class="tile" data-act="cards"><div class="ic">🧠</div><div><b>Карточки формул</b><br><span>'+(dc?dc+' '+plural(dc,'карточка','карточки','карточек')+' на сегодня':'на сегодня всё')+'</span></div></button>'+
     '<button class="tile" data-act="demo"><div class="ic">📄</div><div><b>Демоверсия 2026</b><br><span>официальный вариант ФИПИ</span></div></button>'+
     '<button class="tile" data-act="method"><div class="ic">💡</div><div><b>Как учить формулы</b><br><span>алгоритм в 9 шагов</span></div></button></div>';
  h+='<h2>Прогресс по номерам</h2><div class="card">'+gridHTML()+'<div class="legend"><span><i style="background:var(--bg2)"></i>не решал</span><span><i style="background:var(--badbg)"></i>&lt;50%</span><span><i style="background:var(--midbg)"></i>50–79%</span><span><i style="background:var(--okbg)"></i>≥80%</span></div></div>';
  h+='<div class="hint" style="text-align:center;margin:14px 6px">Задания из открытого банка ФИПИ и демоверсии ОГЭ 2026. Нажми на номер, чтобы тренировать именно его.</div>';
  return h};
function TASKS_LAST(){return S.last&&S.last.n>=1&&S.last.n<=22}
function gridHTML(){var h='<div class="grid">';for(var n=1;n<=22;n++){var s=lineStat(n);h+='<button class="cell '+cls(s.ratio)+'" data-act="line" data-n="'+n+'">'+n+'<small>'+(s.ratio==null?'':Math.round(s.ratio*100)+'%')+'</small></button>'}return h+'</div>'}

/* --- TASKS list --- */
VIEWS.tasks=function(){var h='<h1>Задания по номерам</h1>';
  [[1,16,'Часть 1 · краткий ответ'],[17,22,'Часть 2 · развёрнутый ответ']].forEach(function(p){h+='<h2>'+p[2]+'</h2><div class="list">';
    for(var n=p[0];n<=p[1];n++){var l=L(n),s=lineStat(n);h+='<button class="li" data-act="line" data-n="'+n+'"><div class="num cell '+cls(s.ratio)+'" style="aspect-ratio:auto;min-height:40px">'+n+'</div><div class="grow"><div class="t">'+esc(l.title)+'</div><div class="s">'+l.count+' '+plural(l.count,'задание','задания','заданий')+' · '+esc(l.fmtName)+' · '+l.pts+' '+plural(l.pts,'балл','балла','баллов')+(s.tried?' · решено '+s.tried:'')+'</div>'+(s.tried?'<div class="bar"><i style="width:'+Math.min(100,Math.round(s.tried/l.count*100))+'%"></i></div>':'')+'</div><div class="chev">›</div></button>'}
    h+='</div>'});
  return h};

/* --- LINE trainer --- */
var FMT_HINT={num:'Ответ — число. Единицы не пиши, дробную часть отделяй запятой.',single:'Выбери одну цифру — номер верного ответа.',multi2:'Выбери две цифры. Порядок не важен.',match:'Для каждой буквы выбери цифру из второго столбца.',fill:'Для каждого пропуска выбери номер слова из списка.',change:'1 — увеличивается, 2 — уменьшается, 3 — не изменяется. Цифры могут повторяться.'};
VIEWS.line=function(){var n=V.n;return line(n).then(function(arr){idxTasks(arr);
  if(!V.ids){var ids=arr.filter(function(t){return !V.topic||t.topic===V.topic}).map(function(t){return t.id});V.ids=ids;
    if(V.start){V.i=Math.max(0,ids.indexOf(V.start))}else{var k=ids.findIndex(function(id){return !S.t[id]});V.i=k<0?0:k}}
  var t=TASKS[V.ids[V.i]];if(!t)return '<div class="empty">Нет заданий</div>';
  S.last={n:n,id:t.id};save();
  V.st=V.st&&V.st.id===t.id?V.st:{id:t.id,a:initAns(t),checked:false,res:null};
  var l=L(n),topics=l.topics;
  var h='<div class="thead"><div class="num">'+n+'</div><div class="grow"><div class="tt">'+esc(l.title)+'</div><div class="ts">Задание '+(V.i+1)+' из '+V.ids.length+' · '+l.pts+' '+plural(l.pts,'балл','балла','баллов')+'</div></div></div>';
  if(topics.length>1&&V.i===V.ids.indexOf(t.id)){h+='<div class="chips"><button class="chip '+(!V.topic?'on':'')+'" data-act="topic" data-t="">Все</button>'+topics.map(function(tp){return '<button class="chip '+(V.topic===tp?'on':'')+'" data-act="topic" data-t="'+esc(tp)+'">'+esc(tp)+'</button>'}).join('')+'</div>'}
  h+=taskBody(t);
  h+=answerUI(t,V.st,false);
  h+='<div id="after">'+afterHTML(t,V.st)+'</div>';
  h+='<div class="navrow"><button class="btn sec" data-act="prev" '+(V.i===0?'disabled':'')+'>‹ Назад</button><button class="btn sec" data-act="next" '+(V.i>=V.ids.length-1?'disabled':'')+'>Дальше ›</button></div>';
  AFTER={keepMain:true,fn:function(){bindAnswer(t,V.st,false);mainForLine(t)}};
  return h})};
function srcHTML(t){var s='';if(t.demo)s+='<span class="src">📄 <a href="#" data-link="'+esc(t.url)+'">'+esc(t.src)+'</a></span>';
  else s+='<span class="src">🏛 <a href="#" data-link="'+esc(t.url)+'">ФИПИ · '+esc(t.fipi[0])+'</a></span><span class="src">'+esc(t.topic)+'</span>';return '<div>'+s+'</div>'}
function taskBody(t){return srcHTML(t)+'<div class="card task">'+t.html+'</div>'}
function initAns(t){if(t.fmt==='num')return '';if(t.fmt==='single')return '';if(t.fmt==='multi2')return [];if(t.fmt==='p2')return null;var a=[];for(var i=0;i<t.n;i++)a.push('');return a}
function ansStr(t,a){if(t.fmt==='num'||t.fmt==='single')return String(a||'').trim();if(t.fmt==='multi2')return a.slice().sort().join('');if(t.fmt==='p2')return '';return a.join('')}
function ansComplete(t,a){if(t.fmt==='num')return normNum(a)===normNum(a)&&String(a).trim()!=='';if(t.fmt==='single')return !!a;if(t.fmt==='multi2')return a.length===2;if(t.fmt==='p2')return true;return a.every(function(x){return x!==''})}
var LET='АБВГДЕ';
function answerUI(t,st,exam){var h='';var dis=st.checked?' disabled':'';
  if(t.fmt==='p2'){return '<div class="ans"><div class="lbl">Задание с развёрнутым ответом. Реши на листе так, как оформил бы в бланке № 2, затем открой решение и критерии и оцени себя честно.</div></div>'}
  h+='<div class="ans"><div class="lbl">'+FMT_HINT[t.fmt]+'</div>';
  if(t.fmt==='single'||t.fmt==='multi2'){var n=t.opts||(t.fmt==='single'?4:5);h+='<div class="choices" style="--cols:'+n+'">';for(var d=1;d<=n;d++){var on=t.fmt==='single'?st.a===String(d):st.a.indexOf(String(d))>=0;h+='<button class="ch'+(on?' on':'')+markCls(t,st,String(d),on)+'" data-act="pick" data-d="'+d+'"'+dis+'>'+d+'</button>'}h+='</div>'}
  else if(t.fmt==='num'){h+='<div class="hint small">Введи ответ в поле внизу экрана.</div>'}
  else{var labels=t.labels||null,o=t.opts||5,cols=o<=5?o:4;
    for(var i=0;i<t.n;i++){var lab=labels?labels[i]:LET[i];var long=labels&&labels[i].length>2;
      h+='<div class="pos'+(long?' col':'')+'"><div class="pl'+(long?' long':'')+'">'+esc(lab)+'</div><div class="choices" style="--cols:'+cols+'">';
      for(var d2=1;d2<=o;d2++){var on2=st.a[i]===String(d2);h+='<button class="ch'+(on2?' on':'')+posMark(t,st,i,String(d2),on2)+'" data-act="pos" data-i="'+i+'" data-d="'+d2+'"'+dis+'>'+d2+'</button>'}
      h+='</div></div>'}
    h+='<div class="form">Бланк:'+st.a.map(function(x){return '<span class="box">'+esc(x||'')+'</span>'}).join('')+'</div>'}
  return h+'</div>'}
function markCls(t,st,d,on){if(!st.checked||exam())return '';var e=(t.ans||[''])[0];var inE=e.indexOf(d)>=0;if(inE)return ' ok';if(on)return ' bad';return ''}
function posMark(t,st,i,d,on){if(!st.checked||exam())return '';var e=(t.ans||[''])[0];if(e[i]===d)return ' ok';if(on)return ' bad';return ''}
function exam(){return V.v==='vrun'}
function numBar(t,st,exam){if(t.fmt!=='num')return '';return '<div class="numin"><input id="numin" type="text" inputmode="decimal" autocomplete="off" enterkeyhint="done" placeholder="Ответ" value="'+esc(st.a)+'"'+(st.checked?' disabled':'')+'>'+(t.unit?'<span class="u">'+esc(t.unit)+'</span>':'')+'</div>'}
function bindAnswer(t,st,isExam){
  setBarContent(numBar(t,st,isExam));
  var inp=document.getElementById('numin');
  if(inp){inp.addEventListener('input',function(){st.a=inp.value.replace(/[^0-9,.\-−]/g,'').replace('.',',');if(inp.value!==st.a)inp.value=st.a;if(isExam)saveExamAns(t,st);else mainForLine(t)});
    inp.addEventListener('keydown',function(e){if(e.key==='Enter'){inp.blur();if(mainFn)mainFn()}})}
}
function afterHTML(t,st){if(t.fmt==='p2')return p2After(t,st,false);if(!st.checked)return '';var r=st.res,h='';
  var e=ansShow(t);
  if(r===t.pts)h+='<div class="fb ok"><span class="big">✓</span><div>Верно! +'+r+' '+plural(r,'балл','балла','баллов')+'<div class="sub">Ответ: '+esc(e)+'</div></div></div>';
  else if(r>0)h+='<div class="fb mid"><span class="big">≈</span><div>Почти: '+r+' из '+t.pts+'<div class="sub">Твой ответ: '+esc(ansStr(t,st.a))+' · верный: '+esc(e)+'</div></div></div>';
  else h+='<div class="fb bad"><span class="big">✗</span><div>Неверно<div class="sub">Твой ответ: '+esc(ansStr(t,st.a)||'—')+' · верный: '+esc(e)+'</div></div></div>';
  h+=solHTML(t,r!==t.pts);return h}
function solHTML(t,open){if(!t.sol)return '';return '<details class="sol"'+(open?' open':'')+'><summary>Решение</summary><div class="in task">'+t.sol+byHTML(t)+'</div></details>'}
function byHTML(t){if(t.demo)return '<div class="by">Источник: демонстрационный вариант ОГЭ 2026 по физике, ФИПИ (ответы и критерии — официальные).</div>';
  return '<div class="by">Условие: открытый банк ФИПИ, задание <a href="#" data-link="'+esc(t.url)+'">'+esc(t.fipi.join(', '))+'</a>. В банке ФИПИ ответов нет — ответ и разбор взяты с «РЕШУ ОГЭ» (<a href="#" data-link="'+esc(t.solUrl)+'">задача № '+t.sdid+'</a>).</div>'}
var GEN_CRIT={
 17:'<table class="crit"><tr><th>Содержание критерия (обобщённо по демоверсии ФИПИ)</th><th>Баллы</th></tr><tr><td>Полностью правильное выполнение: рисунок установки; формула для расчёта искомой величины; правильно записанные результаты прямых измерений с учётом погрешностей; правильное числовое значение искомой величины</td><td>3</td></tr><tr><td>Прямые измерения верны, но в одном из элементов (рисунок, формула, числовое значение) ошибка или он отсутствует</td><td>2</td></tr><tr><td>Прямые измерения верны, но остальные элементы содержат ошибки или отсутствуют</td><td>1</td></tr><tr><td>Все остальные случаи</td><td>0</td></tr></table>',
 18:'<table class="crit"><tr><th>Содержание критерия (по демоверсии ФИПИ)</th><th>Баллы</th></tr><tr><td>Представлен правильный ответ на вопрос, и приведено достаточное обоснование, не содержащее ошибок</td><td>2</td></tr><tr><td>Правильный ответ, но обоснование некорректно или отсутствует; ИЛИ корректные рассуждения, но ответ явно не сформулирован</td><td>1</td></tr><tr><td>Общие рассуждения не по вопросу; ИЛИ ответ неверен</td><td>0</td></tr></table>',
 20:'<table class="crit"><tr><th>Содержание критерия (по демоверсии ФИПИ)</th><th>Баллы</th></tr><tr><td>Полное правильное решение: краткое условие (Дано); необходимые и достаточные формулы; преобразования и расчёты, приводящие к правильному числовому ответу с единицами</td><td>3</td></tr><tr><td>Формулы и вычисления верны, но ошибка в «Дано» или переводе в СИ; ИЛИ решение только в общем виде; ИЛИ ошибка в преобразованиях/вычислениях</td><td>2</td></tr><tr><td>Записано и использовано не менее половины исходных формул; ИЛИ все формулы, но в одной ошибка</td><td>1</td></tr><tr><td>Все остальные случаи</td><td>0</td></tr></table>'};
GEN_CRIT[19]=GEN_CRIT[18];GEN_CRIT[21]=GEN_CRIT[20];GEN_CRIT[22]=GEN_CRIT[20];
function p2Sol(t){var h='';if(t.short)h+='<div class="fb ok" style="margin-top:0"><span class="big">✓</span><div>Ответ<div class="sub">'+esc(t.short)+'</div></div></div>';
  h+='<div class="task">'+(t.sol||'<p class="hint">Разбор для этого задания не найден — сверяйся с критериями.</p>')+(t.crit?'':'<p><b>Критерии оценивания</b></p>'+GEN_CRIT[t.line])+byHTML(t)+'</div>';return h}
function p2After(t,st,isExam){if(!st.checked)return '';var cur=S.p2[t.id];
  var h='<details class="sol" open><summary>Решение и критерии</summary><div class="in">'+p2Sol(t)+'</div></details>';
  h+='<div class="card"><b>Оцени себя по критериям</b><div class="self" style="--cols:'+(t.pts+1)+'">';for(var s=0;s<=t.pts;s++)h+='<button class="ch'+(cur===s?' on':'')+'" data-act="self" data-s="'+s+'">'+s+'</button>';
  return h+'</div></div>'}
function mainForLine(t){var st=V.st;
  if(t.fmt==='p2'){if(!st.checked)setMain('Показать решение и критерии',function(){st.checked=true;hap();rerenderAfter(t)});else setMain(V.i<V.ids.length-1?'Следующее задание':'К списку номеров',nextTask);return}
  if(!st.checked)setMain('Проверить',function(){if(!ansComplete(t,st.a)){hap('mid');toast(t.fmt==='num'?'Введи число':'Заполни все позиции ответа');return}
    var a=ansStr(t,st.a),r=score(t,a);st.checked=true;st.res=r;S.t[t.id]=[r,t.pts,Date.now(),t.line];save();hap(r===t.pts?'ok':r>0?'mid':'bad');
    var inp=document.getElementById('numin');if(inp){inp.disabled=true;inp.blur()}
    rerenderAfter(t)},ansComplete(t,st.a));
  else setMain(V.i<V.ids.length-1?'Следующее задание':'К списку номеров',nextTask)}
function rerenderAfter(t){var a=document.querySelector('.ans');if(a){var tmp=document.createElement('div');tmp.innerHTML=answerUI(t,V.st,false);a.replaceWith(tmp.firstChild)}
  document.getElementById('after').innerHTML=afterHTML(t,V.st);mainForLine(t);var el=document.getElementById('after');if(el&&el.firstChild)el.firstChild.scrollIntoView({behavior:'smooth',block:'nearest'})}
function nextTask(){if(V.i<V.ids.length-1){V.i++;V.st=null;render(1)}else back()}
function prevTask(){if(V.i>0){V.i--;V.st=null;render(-1)}}

/* --- VARIANT --- */
function bandGrade(sc){var g=2;IDX.scale.bands.forEach(function(b){if(sc>=b[0]&&sc<=b[1])g=b[2]});return g}
VIEWS.variant=function(){var h='<h1>Вариант как на ОГЭ</h1>';
  if(S.vr&&!S.vr.done){h+='<div class="card"><b>Незаконченный вариант'+(S.vr.demo?' (демоверсия 2026)':'')+'</b><div class="hint">Отвечено '+Object.keys(S.vr.a).length+' из 22 · осталось '+fmtTime(remain())+'</div><button class="btn" data-act="vcont">Продолжить</button><button class="btn ghost" data-act="vdrop">Бросить вариант</button></div>'}
  h+='<div class="card"><div class="small">22 задания — по одному на каждый номер, как в настоящем КИМ ОГЭ 2026. Время — <b>180 минут</b>. Часть 1 проверяется автоматически по правилам ФИПИ (0/1/2 балла), часть 2 ты оцениваешь сам по официальным критериям. Итог — первичный балл из <b>39</b> и отметка по шкале перевода ОГЭ 2026.</div>'+
    '<button class="btn" data-act="vstart">Начать новый вариант</button><button class="btn sec" data-act="demo">Демоверсия ОГЭ 2026 (ФИПИ)</button></div>';
  h+='<h2>Шкала перевода</h2><div class="card"><table class="rt">'+IDX.scale.bands.slice().reverse().map(function(b){return '<tr><td>Отметка «'+b[2]+'»</td><td>'+b[0]+'–'+b[1]+' баллов</td></tr>'}).join('')+'</table><div class="hint small" style="margin-top:8px">'+esc(IDX.scale.src)+'</div></div>';
  if(S.exams.length){h+='<h2>Мои варианты</h2><div class="list">'+S.exams.slice().reverse().slice(0,10).map(function(e){return '<div class="li"><div class="grade g'+e.g+'" style="width:40px;height:40px;font-size:20px;border-radius:12px;margin:0">'+e.g+'</div><div class="grow"><div class="t">'+e.sc+' из 39'+(e.demo?' · демоверсия':'')+'</div><div class="s">'+new Date(e.ts).toLocaleDateString('ru-RU')+' · ч.1: '+e.p1+' · ч.2: '+e.p2+' · '+Math.round(e.dur/60)+' мин</div></div></div>'}).join('')+'</div>'}
  return h};
function remain(){if(!S.vr)return 0;return Math.max(0,IDX.minutes*60-Math.floor((Date.now()-S.vr.start)/1000))}
function fmtTime(s){var hh=Math.floor(s/3600),mm=Math.floor(s%3600/60),ss=s%60;return hh+':'+(mm<10?'0':'')+mm+':'+(ss<10?'0':'')+ss}
function startVariant(demo){var ps=[];for(var n=1;n<=22;n++)ps.push(line(n));
  return Promise.all(ps).then(function(all){var ids=all.map(function(arr,i){idxTasks(arr);if(demo)return 'd26-'+(i+1);var pool=arr.filter(function(t){return !t.demo});var fresh=pool.filter(function(t){return !S.t[t.id]});var src=fresh.length?fresh:pool;return src[Math.floor(Math.random()*src.length)].id});
    S.vr={ids:ids,a:{},p2:{},start:Date.now(),demo:!!demo,i:0,done:false,phase:'run'};save();openVariant()})}
function openVariant(){var ps=[];for(var n=1;n<=22;n++)ps.push(line(n));Promise.all(ps).then(function(all){all.forEach(idxTasks);STACK=[STACK[0]];TAB='variant';STACK[0]={v:'variant'};go({v:S.vr.phase==='p2'?'vp2':S.vr.phase==='res'?'vres':'vrun'})})}
VIEWS.vrun=function(){var vr=S.vr;if(!vr)return '<div class="empty">Нет активного варианта</div>';var t=TASKS[vr.ids[vr.i]];
  var st={id:t.id,a:restoreAns(t,vr.a[t.id]),checked:false};V.st=st;
  var h='<div class="vtop"><div class="row"><div class="grow"><b>№ '+t.line+'</b> <span class="hint">из 22 · '+t.pts+' '+plural(t.pts,'балл','балла','баллов')+'</span></div><div class="timer" id="timer">'+fmtTime(remain())+'</div><button class="chip" data-act="vfinish" style="margin-left:8px">Завершить</button></div><div class="vgrid">';
  for(var i=0;i<22;i++)h+='<button class="'+(i===vr.i?'cur':vr.a[vr.ids[i]]!=null&&vr.a[vr.ids[i]]!==''?'done':'')+'" data-act="vgo" data-i="'+i+'">'+(i+1)+'</button>';
  h+='</div></div>'+taskBody(t);
  if(t.fmt==='p2')h+='<div class="ans"><div class="lbl">Реши на листе, как в бланке № 2. После завершения варианта откроются решение и критерии — оценишь себя сам.</div><button class="ch'+(vr.a[t.id]==='1'?' on':'')+'" data-act="vp2mark" style="width:100%;font-size:16px">'+(vr.a[t.id]==='1'?'✓ Решено на листе':'Отметить как решённое')+'</button></div>';
  else h+=answerUI(t,st,true);
  h+='<div class="navrow"><button class="btn sec" data-act="vprev" '+(vr.i===0?'disabled':'')+'>‹ Назад</button><button class="btn sec" data-act="vnext" '+(vr.i>=21?'disabled':'')+'>Дальше ›</button></div>';
  AFTER={keepMain:true,fn:function(){bindAnswer(t,st,true);setMain(vr.i<21?'Следующее задание':'Завершить вариант',function(){if(vr.i<21){vr.i++;save();render(1)}else finishVariant()});
    timerInt=setInterval(function(){var r=remain(),el=document.getElementById('timer');if(el)el.textContent=fmtTime(r);if(r<=0){clearInterval(timerInt);toast('Время вышло');finishVariant(true)}},1000)}};
  return h};
function restoreAns(t,a){if(a==null)return initAns(t);if(t.fmt==='num'||t.fmt==='single')return a;if(t.fmt==='multi2')return a.split('');if(t.fmt==='p2')return null;var arr=a.split('');while(arr.length<t.n)arr.push('');return arr}
function saveExamAns(t,st){var s=t.fmt==='p2'?'':(t.fmt==='multi2'?st.a.slice().sort().join(''):(Array.isArray(st.a)?st.a.join(''):String(st.a||'')));
  if(Array.isArray(st.a)&&t.fmt!=='multi2'){S.vr.a[t.id]=st.a.map(function(x){return x||' '}).join('').replace(/\s+$/,'');}else S.vr.a[t.id]=s;save();
  var b=document.querySelectorAll('.vgrid button')[S.vr.i];if(b&&!b.classList.contains('cur'))b.classList.toggle('done',!!S.vr.a[t.id])}
function finishVariant(force){var go2=function(){S.vr.phase='p2';S.vr.end=Date.now();S.vr.p2i=0;save();STACK=[STACK[0]];go({v:'vp2'})};
  var left=22-Object.keys(S.vr.a).filter(function(k){return S.vr.a[k]}).length;
  if(force)go2();else confirmBox(left?'Есть задания без ответа: '+left+'. Завершить вариант?':'Завершить вариант и посмотреть результат?',go2)}
VIEWS.vp2=function(){var vr=S.vr;var p2=vr.ids.slice(16);var i=vr.p2i||0;var t=TASKS[p2[i]];
  var h='<h1>Часть 2: самопроверка</h1><div class="hint" style="margin:-6px 4px 10px">Задание '+(i+1)+' из 6 · сравни своё решение с образцом и выставь баллы по критериям.</div>'+taskBody(t)+'<details class="sol" open><summary>Решение и критерии</summary><div class="in">'+p2Sol(t)+'</div></details>';
  h+='<div class="card"><b>Сколько баллов ты бы получил?</b><div class="self" style="--cols:'+(t.pts+1)+'">';for(var s=0;s<=t.pts;s++)h+='<button class="ch'+(vr.p2[t.id]===s?' on':'')+'" data-act="vself" data-s="'+s+'">'+s+'</button>';h+='</div></div>';
  AFTER={keepMain:true,fn:function(){setMain(i<5?'Следующее задание части 2':'Показать результат',function(){if(vr.p2[t.id]==null){toast('Выбери баллы');hap('mid');return}if(i<5){vr.p2i=i+1;save();render(1)}else{computeResult();vr.phase='res';save();STACK=[STACK[0]];go({v:'vres'})}},vr.p2[t.id]!=null)}};
  return h};
function computeResult(){var vr=S.vr,p1=0,p2=0,rows=[];vr.ids.forEach(function(id){var t=TASKS[id];var a=vr.a[id]||'',s;
  if(t.fmt==='p2'){s=vr.p2[id]||0;p2+=s}else{s=score(t,a.replace(/\s/g,''));p1+=s;S.t[id]=[s,t.pts,Date.now(),t.line]}rows.push([t.line,a,s,t.pts,id])});
  var sc=p1+p2,g=bandGrade(sc);vr.result={p1:p1,p2:p2,sc:sc,g:g,rows:rows};
  S.exams.push({ts:Date.now(),sc:sc,g:g,p1:p1,p2:p2,dur:Math.round(((vr.end||Date.now())-vr.start)/1000),demo:vr.demo});save()}
VIEWS.vres=function(){var vr=S.vr;if(!vr||!vr.result)return '<div class="empty">Нет результата</div>';var r=vr.result;
  var h='<div class="card res"><div class="hint">Результат варианта'+(vr.demo?' · демоверсия 2026':'')+'</div><div class="grade g'+r.g+'">'+r.g+'</div><div class="score">'+r.sc+'<span class="hint" style="font-size:20px"> / 39</span></div><div class="hint" style="margin-top:6px">Часть 1: '+r.p1+' из 23 · Часть 2: '+r.p2+' из 16</div><div class="hint small" style="margin-top:6px">'+(r.sc>=26?'Хватает для профильного (естественно-научного) класса по рекомендации ФИПИ ≥ 26.':'До рекомендуемого порога профильного класса (26) не хватает '+(26-r.sc)+'.')+'</div></div>';
  h+='<h2>По заданиям</h2><div class="card"><table class="rt">'+r.rows.map(function(x){var t=TASKS[x[4]];var col=x[2]===x[3]?'var(--ok)':x[2]>0?'#b07400':'var(--bad)';return '<tr data-act="vreview" data-id="'+x[4]+'"><td><b>№ '+x[0]+'</b> <span class="hint">'+(t.fmt==='p2'?'самооценка':'ответ: '+esc(x[1]||'—')+(x[2]<x[3]?' · верно: '+esc(ansShow(t)):''))+'</span></td><td style="color:'+col+'">'+x[2]+'/'+x[3]+'</td></tr>'}).join('')+'</table></div>';
  h+='<div class="hint small" style="margin:0 6px 10px">Шкала: '+esc(IDX.scale.src)+'.</div>';
  AFTER={keepMain:true,fn:function(){setMain('Готово',function(){S.vr=null;save();setTab('variant')})}};
  return h};
VIEWS.review=function(){var t=TASKS[V.id];var st={id:t.id,a:restoreAns(t,(S.vr&&S.vr.a[t.id])||''),checked:true,res:t.fmt==='p2'?null:score(t,((S.vr&&S.vr.a[t.id])||'').replace(/\s/g,''))};
  var h='<div class="thead"><div class="num">'+t.line+'</div><div class="grow"><div class="tt">'+esc(L(t.line).title)+'</div><div class="ts">Разбор задания варианта</div></div></div>'+taskBody(t);
  if(t.fmt==='p2')h+='<details class="sol" open><summary>Решение и критерии</summary><div class="in">'+p2Sol(t)+'</div></details>';else{h+=answerUI(t,st,false);h+=afterHTML(t,st)}
  return h};

/* --- FORMULAS --- */
VIEWS.formulas=function(){return loadForm().then(function(){var dc=cardQueue('all').length;
  var h='<h1>Формулы</h1><div class="row" style="gap:8px"><button class="btn" data-act="cards" style="margin:0 0 8px">🧠 Карточки'+(dc?' · '+dc:'')+'</button><button class="btn sec" data-act="method" style="margin:0 0 8px">💡 Как учить</button></div>';
  h+='<input class="search" id="fsearch" type="search" placeholder="Поиск: давление, ток, линза…" value="'+esc(V.q||'')+'">';
  h+='<div class="chips"><button class="chip '+(!V.sec?'on':'')+'" data-act="fsec" data-s="">Все</button>'+FORM.sections.map(function(s){return '<button class="chip '+(V.sec===s.id?'on':'')+'" data-act="fsec" data-s="'+s.id+'">'+esc(s.title)+'</button>'}).join('')+'</div><div id="flist">'+flist()+'</div>';
  AFTER={fn:function(){var i=document.getElementById('fsearch');i.addEventListener('input',function(){V.q=i.value;document.getElementById('flist').innerHTML=flist()})}};
  return h})};
function loadForm(){if(FORM)return Promise.resolve();return getJSON('data/formulas.json').then(function(f){FORM=f})}
function fnorm(s){return String(s||'').toLowerCase().replace(/ё/g,'е')}
function flist(){var q=fnorm(V.q||'');var arr=FORM.formulas.filter(function(f){if(V.sec&&f.sec!==V.sec)return false;if(!q)return true;return fnorm(f.n+' '+f.expr+' '+f.m+' '+(f.l||[]).map(function(x){return x.meaning}).join(' ')).indexOf(q)>=0});
  if(!arr.length)return '<div class="empty">Ничего не нашлось</div>';
  return arr.map(function(f){var c=S.cards[f.id];return '<button class="fx" data-act="fopen"><div class="n">'+esc(f.n)+(c&&c[0]>=3?' · ✓ выучена':'')+'</div><div class="f">'+(f.tex||esc(f.expr))+'</div><div class="m">'+esc(f.m)+(f.l&&f.l.length?'<div class="lt">'+f.l.map(function(x){return '<b>'+esc(x.symbol)+'</b> — '+esc(x.meaning)+(x.unit?', '+esc(x.unit):'')}).join('<br>')+'</div>':'')+'</div></button>'}).join('')}

/* --- CARDS --- */
VIEWS.cards=function(){return loadForm().then(function(){if(!V.q){V.q=V.free?shuffle(FORM.formulas.map(function(f){return f.id})).slice(0,20):cardQueue('all');V.k=0;V.flip=false}
  if(V.k>=V.q.length){var bc=boxCounts();AFTER={fn:function(){}};return '<h1>Карточки</h1><div class="card res"><div style="font-size:44px">🎉</div><b>На сегодня всё!</b><div class="hint" style="margin:6px 0 10px">Следующие карточки появятся по расписанию 1–3–7–14–30 дней.</div>'+boxesHTML(bc)+'<button class="btn sec" data-act="cardsfree">Свободная тренировка (20 случайных)</button></div>'}
  var f=FM(V.q[V.k]),c=S.cards[f.id];
  var h='<div class="row" style="margin:4px 2px 10px"><b class="grow">Карточка '+(V.k+1)+' из '+V.q.length+'</b><span class="hint small">ящик '+(c?c[0]:'новая')+'</span></div>';
  h+='<div class="flash" data-act="flip"><div class="hint small">'+esc(secTitle(f.sec))+'</div><div class="q">'+esc(f.n)+'</div>'+(V.flip?'<div class="f">'+(f.tex||esc(f.expr))+'</div><div class="small hint">'+esc(f.m)+'</div>':'<div class="hint">Вспомни формулу и что значит каждая буква. Нажми, чтобы проверить.</div>')+'</div>';
  if(V.flip)h+='<div class="rate" style="margin-top:12px"><button class="btn b0" data-act="rate" data-r="0">Не вспомнил</button><button class="btn b1" data-act="rate" data-r="1">С трудом</button><button class="btn b2" data-act="rate" data-r="2">Помню</button></div>';
  AFTER={keepMain:true,fn:function(){if(!V.flip)setMain('Показать ответ',function(){V.flip=true;hap();render()});else hideMain()}};
  return h})};
function secTitle(id){for(var i=0;i<FORM.sections.length;i++)if(FORM.sections[i].id===id)return FORM.sections[i].title;return ''}
function boxesHTML(bc){var mx=Math.max.apply(null,bc.concat([1]));return '<div class="boxes">'+bc.map(function(v){return '<div style="height:'+Math.max(4,Math.round(v/mx*70))+'px"><span>'+v+'</span></div>'}).join('')+'</div><div class="blabels"><span>новые</span><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span></div>'}

/* --- METHOD --- */
VIEWS.method=function(){return (METH?Promise.resolve():getJSON('data/method.json').then(function(m){METH=m})).then(function(){var m=METH.method;
  return '<h1>'+esc(m.title)+'</h1><div class="card small">'+esc(m.intro).replace('в боте','в приложении')+'</div><ol class="steps">'+m.steps.map(function(s){return '<li><b>'+esc(s.title)+'</b>'+esc(s.text)+'</li>'}).join('')+'</ol><button class="btn" data-act="cards">Начать повторение</button>'})};

/* --- PROGRESS --- */
VIEWS.progress=function(){return loadForm().then(function(){var tt=totals(),bc=boxCounts(),best=S.exams.reduce(function(m,e){return Math.max(m,e.sc)},0);
  var h='<h1>Прогресс</h1><div class="kpis" style="margin:0 0 10px"><div class="card" style="margin:0;text-align:center"><b style="font-size:22px">'+tt.count+'</b><div class="hint small">решено задач</div></div><div class="card" style="margin:0;text-align:center"><b style="font-size:22px">'+(tt.count?tt.pct+'%':'—')+'</b><div class="hint small">баллов набрано</div></div><div class="card" style="margin:0;text-align:center"><b style="font-size:22px">'+(S.exams.length?best:'—')+'</b><div class="hint small">лучший вариант</div></div></div>';
  h+='<h2>Точность по номерам</h2><div class="card">'+gridHTML()+'</div>';
  var weak=[];for(var n=1;n<=22;n++){var s=lineStat(n);if(s.tried>=2&&s.ratio<0.6)weak.push(n)}
  if(weak.length)h+='<div class="card small">Слабые места: '+weak.map(function(n){return '<a href="#" data-act="line" data-n="'+n+'">№ '+n+'</a>'}).join(', ')+'. Порешай их ещё.</div>';
  h+='<h2>Карточки формул</h2><div class="card">'+boxesHTML(bc)+'<div class="hint small" style="margin-top:8px">Выучено (ящик 3+): '+(bc[3]+bc[4]+bc[5])+' из '+FORM.formulas.length+'</div></div>';
  if(S.exams.length){h+='<h2>Варианты</h2><div class="card"><table class="rt">'+S.exams.slice().reverse().slice(0,10).map(function(e){return '<tr><td>'+new Date(e.ts).toLocaleDateString('ru-RU')+(e.demo?' · демо':'')+'</td><td>'+e.sc+'/39 · «'+e.g+'»</td></tr>'}).join('')+'</table></div>'}
  h+='<button class="btn ghost" data-act="reset">Сбросить прогресс</button><div class="hint small" style="text-align:center;margin-bottom:10px">'+(cloudOK?'Прогресс сохраняется в твоём Telegram и доступен на всех устройствах.':'Прогресс сохраняется на этом устройстве.')+'</div>';
  h+='<h2>Источники</h2><div class="card small">Условия заданий — <a href="#" data-link="https://oge.fipi.ru/bank/index.php?proj=B24AFED7DE6AB5BC461219556CCA4F9B">открытый банк заданий ОГЭ ФИПИ</a> (физика), код задания указан у каждой задачи. Демоверсия, спецификация и критерии — <a href="#" data-link="https://fipi.ru/oge/demoversii-specifikacii-kodifikatory">ФИПИ, ОГЭ 2026</a>. В банке ФИПИ нет ответов, поэтому ответы и разборы к заданиям банка взяты с «РЕШУ ОГЭ» (phys-oge.sdamgia.ru), номер задачи указан под решением.</div>';
  return h})};

/* ---------- events ---------- */
document.addEventListener('click',function(e){
  var lk=e.target.closest('[data-link]');if(lk){e.preventDefault();openLink(lk.getAttribute('data-link'));return}
  var a0=e.target.closest('.task a[href^="http"]');if(a0){e.preventDefault();openLink(a0.href);return}
  var tb=e.target.closest('[data-tab]');if(tb){hap();var nt=tb.getAttribute('data-tab');if(nt===TAB&&STACK.length===1)return;setTab(nt);return}
  var el=e.target.closest('[data-act]');if(!el||el.disabled)return;var act=el.getAttribute('data-act');
  if(el.tagName==='A')e.preventDefault();
  var t=V.st&&TASKS[V.st.id];
  switch(act){
  case 'line':hap();go({v:'line',n:+el.getAttribute('data-n')});break;
  case 'cont':hap();go({v:'line',n:S.last.n,start:S.last.id});break;
  case 'topic':V.topic=el.getAttribute('data-t')||null;V.ids=null;V.st=null;V.start=null;render();break;
  case 'pick':if(!t||V.st.checked)return;hap();var d=el.getAttribute('data-d');
    if(t.fmt==='single')V.st.a=V.st.a===d?'':d;else{var k=V.st.a.indexOf(d);if(k>=0)V.st.a.splice(k,1);else{if(V.st.a.length>=2){V.st.a.shift()}V.st.a.push(d)}}
    refreshAns(t);break;
  case 'pos':if(!t||V.st.checked)return;hap();var i=+el.getAttribute('data-i'),d2=el.getAttribute('data-d');V.st.a[i]=V.st.a[i]===d2?'':d2;refreshAns(t);break;
  case 'next':hap();if(V.v==='line'){V.i++;V.st=null;render(1)}break;
  case 'prev':hap();if(V.v==='line')prevTask();break;
  case 'self':var s=+el.getAttribute('data-s');S.p2[t.id]=s;S.t[t.id]=[s,t.pts,Date.now(),t.line];save();hap(s===t.pts?'ok':s>0?'mid':'bad');document.getElementById('after').innerHTML=afterHTML(t,V.st);break;
  case 'vstart':hap();if(S.vr&&!S.vr.done&&S.vr.phase!=='res'){confirmBox('Начать новый вариант? Незаконченный будет потерян.',function(){startVariant(false)})}else startVariant(false);break;
  case 'demo':hap();if(S.vr&&!S.vr.done&&S.vr.phase!=='res'){confirmBox('Начать демоверсию? Незаконченный вариант будет потерян.',function(){startVariant(true)})}else startVariant(true);break;
  case 'vcont':hap();openVariant();break;
  case 'vdrop':confirmBox('Бросить вариант? Ответы не сохранятся.',function(){S.vr=null;save();render()});break;
  case 'vgo':hap();S.vr.i=+el.getAttribute('data-i');save();render(0);break;
  case 'vnext':hap();if(S.vr.i<21){S.vr.i++;save();render(1)}break;
  case 'vprev':hap();if(S.vr.i>0){S.vr.i--;save();render(-1)}break;
  case 'vfinish':finishVariant();break;
  case 'vp2mark':var id=S.vr.ids[S.vr.i];S.vr.a[id]=S.vr.a[id]==='1'?'':'1';save();hap();render();break;
  case 'vself':var tt2=TASKS[S.vr.ids.slice(16)[S.vr.p2i||0]];S.vr.p2[tt2.id]=+el.getAttribute('data-s');save();hap();render();break;
  case 'vreview':go({v:'review',id:el.getAttribute('data-id')});break;
  case 'cards':hap();go({v:'cards'});break;
  case 'cardsfree':hap();go({v:'cards',free:true});break;
  case 'flip':if(!V.flip){V.flip=true;hap();render()}break;
  case 'rate':var r=+el.getAttribute('data-r');rateCard(V.q[V.k],r);hap(r===2?'ok':r===1?'mid':'bad');if(r===0)V.q.push(V.q[V.k]);V.k++;V.flip=false;render(1);break;
  case 'method':hap();go({v:'method'});break;
  case 'fsec':V.sec=el.getAttribute('data-s')||null;render();break;
  case 'fopen':el.classList.toggle('open');break;
  case 'reset':confirmBox('Стереть весь прогресс: решённые задачи, карточки и варианты?',function(){var m=S.mig;S=blank();S.mig=m;save();render()});break;
  }});
function refreshAns(t){var a=document.querySelector('.ans');var tmp=document.createElement('div');tmp.innerHTML=answerUI(t,V.st,V.v==='vrun');a.replaceWith(tmp.firstChild);if(V.v==='vrun')saveExamAns(t,V.st);else mainForLine(t)}
// swipe between tasks
var sx=0,sy=0,stt=0;
$app.addEventListener('touchstart',function(e){var p=e.touches[0];sx=p.clientX;sy=p.clientY;stt=Date.now()},{passive:true});
$app.addEventListener('touchend',function(e){if(V.v!=='line'&&V.v!=='vrun')return;var p=e.changedTouches[0],dx=p.clientX-sx,dy=p.clientY-sy;if(Date.now()-stt>600||Math.abs(dx)<70||Math.abs(dy)>50)return;
  if(e.target.closest('table,.katex,center,input'))return;
  if(V.v==='line'){if(dx<0&&V.i<V.ids.length-1){V.i++;V.st=null;hap();render(1)}else if(dx>0&&V.i>0){hap();prevTask()}}
  else{if(dx<0&&S.vr.i<21){S.vr.i++;save();hap();render(1)}else if(dx>0&&S.vr.i>0){S.vr.i--;save();hap();render(-1)}}},{passive:true});

/* ---------- boot ---------- */
window.__app={get S(){return S},go:go,setTab:setTab,render:render,get V(){return V},TASKS:TASKS,line:line,score:score,startVariant:startVariant};
Promise.all([getJSON('data/index.json'),getJSON('data/method.json')]).then(function(r){IDX=r[0];METH=r[1];MIG=METH.migrate||{};migrateLocal();
  return new Promise(function(res){cloudLoad(res);setTimeout(res,1500)})}).then(function(){var p=qs.get('view');render(0);loadForm().then(function(){if(V.v==='home')render()})
}).catch(function(e){$app.innerHTML='<div class="empty">Ошибка загрузки: '+esc(e.message)+'</div>'});
})();
