(function(){
'use strict';
var $=function(s){return document.querySelector(s)};
var reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var ACC={teal:'var(--teal)',info:'var(--info)',mag:'var(--mag)',warn:'var(--warn)'};
var SEED_PROJECTS=[
 {id:'baby-tracker',name:'baby-tracker',tag:'ПРОДУКТ · 2026',desc:'Трекер сна и кормлений ребёнка. FastAPI + SQLite, валидация интервалов, экспорт CSV.',stack:['FastAPI','SQLite','pytest'],status:'private',accent:'teal',docs:['tz','ug','pmi','ag'],tests:11,preview:'assets/previews/baby-tracker.svg',repo:'',demo:''},
 {id:'habit-planner',name:'habit-planner',tag:'ПРОДУКТ · 2026',desc:'Трекер привычек и задач: серии, напоминания, недельная статистика.',stack:['Python','Web UI','SQLite'],status:'private',accent:'info',docs:['ug'],tests:6,preview:'assets/previews/habit-planner.svg',repo:'',demo:''},
 {id:'redisk',name:'redisk',tag:'УТИЛИТА · WINDOWS',desc:'Утилита очистки диска для Windows: dry-run, отчёт об освобождённом месте.',stack:['Windows','Desktop','CLI'],status:'private',accent:'warn',docs:['ug'],tests:4,preview:'assets/previews/redisk.svg',repo:'',demo:''}
];
var DATA={projects:SEED_PROJECTS,docs:[],trace:[]};

function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function toast(msg,action){
  var t=$('#toast');$('#toastmsg').textContent=msg;
  var b=$('#toastact');
  if(action){b.hidden=false;b.textContent=action.label;b.onclick=function(){b.hidden=true;action.fn();t.classList.remove('show')}}
  else{b.hidden=true;b.onclick=null}
  t.classList.add('show');clearTimeout(t._h);t._h=setTimeout(function(){t.classList.remove('show')},action?6500:2400);
}
function copyText(txt,msg){
  function ok(){toast(msg||'Скопировано в буфер')}
  function fb(){var ta=document.createElement('textarea');ta.value=txt;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy');ok()}catch(e){toast('Не удалось скопировать')}document.body.removeChild(ta)}
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(txt).then(ok,fb)}else fb();
}
function download(name,text,mime){
  var b=new Blob([text],{type:mime||'text/markdown;charset=utf-8'});var u=URL.createObjectURL(b);
  var a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();
  setTimeout(function(){URL.revokeObjectURL(u);a.remove()},400);toast('Файл сохранён: '+name);
}
function rng(seed){var s=seed>>>0||1;return function(){s^=s<<13;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296}}
function loadJSON(url){return fetch(url,{cache:'no-store'}).then(function(r){if(!r.ok)throw new Error(r.status);return r.json()})}

/* boot data */
Promise.all([
  loadJSON('data/projects.json').catch(function(){return {projects:SEED_PROJECTS}}),
  loadJSON('data/docs.json').catch(function(){return {docs:[]}}),
  loadJSON('data/trace.json').catch(function(){return {rows:[]}})
]).then(function(res){
  DATA.projects=(res[0].projects||SEED_PROJECTS);
  DATA.docs=res[1].docs||[];
  DATA.trace=res[2].rows||[];
  renderProjects();renderDocs('');renderTrace();stats();
}).catch(function(){renderProjects();renderDocs('');renderTrace();stats()});

function stats(){
  var t=DATA.projects.reduce(function(a,p){return a+(+p.tests||0)},0);
  anim($('#st-proj'),DATA.projects.length);anim($('#st-docs'),DATA.docs.length||4);
  anim($('#st-tests'),15);anim($('#st-req'),DATA.trace.length||11);
  function anim(el,to){if(!el)return;if(reduced){el.textContent=to;return}
    var t0=performance.now();(function step(t){var k=Math.min(1,(t-t0)/900);el.textContent=Math.round(to*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(step)})(t0);}
}

/* nav */
var burger=$('#burger'),links=$('#navlinks');
burger.addEventListener('click',function(){var o=links.classList.toggle('open');burger.setAttribute('aria-expanded',o?'true':'false');burger.textContent=o?'✕':'☰'});
links.addEventListener('click',function(e){if(e.target.tagName==='A'){links.classList.remove('open');burger.textContent='☰'}});
var secs=['projects','qa','docs','trace','contact'].map(function(id){return document.getElementById(id)});
var navA=[].slice.call(links.querySelectorAll('a'));
function onScroll(){
  var h=document.documentElement;$('#progress').style.width=(h.scrollTop/(h.scrollHeight-h.clientHeight||1)*100).toFixed(2)+'%';
  var cur='',y=h.scrollTop+90;secs.forEach(function(s){if(s&&s.offsetTop<=y)cur=s.id});
  navA.forEach(function(a){a.classList.toggle('on',a.getAttribute('href')==='#'+cur)});
}
window.addEventListener('scroll',onScroll,{passive:true});onScroll();

/* reveal */
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);
  e.target.querySelectorAll('.bar i').forEach(function(b){b.style.width=b.getAttribute('data-w')+'%'});}})},{threshold:.15});
function watch(root){(root||document).querySelectorAll('.rv:not(.in)').forEach(function(el){io.observe(el)})}
watch();

/* hero terminal */
var HL=[['dim','$ pytest -m "smoke or contract or negative"'],['in','collected 15 items · target=jsonplaceholder'],
['ok','test_smoke.py::test_responds            PASSED'],['ok','test_smoke.py::test_unknown_404         PASSED'],
['ok','test_data_integrity.py::test_posts_ref  PASSED'],['ok','test_data_integrity.py::test_filter     PASSED'],
['wr','test_smoke.py::test_double_delete       WARN  мок не персистит'],['ok','test_negative.py::test_invalid_payload  PASSED'],
['dim','──────────────────────────────────────────'],['ok','14 passed, 1 warning in 2.41s'],['in','report → reports/report.html']];
(function(){
  var box=$('#heroterm');if(!box)return;
  if(reduced){box.innerHTML=HL.map(function(l){return '<span class="'+l[0]+'">'+esc(l[1])+'</span>'}).join('\n');return}
  var li=0,ci=0;
  function tick(){
    if(li>=HL.length){setTimeout(function(){box.innerHTML='';li=0;ci=0;tick()},2600);return}
    var line=HL[li];ci++;
    var shown=HL.slice(0,li).map(function(l){return '<span class="'+l[0]+'">'+esc(l[1])+'</span>'}).join('\n');
    box.innerHTML=shown+(li?'\n':'')+'<span class="'+line[0]+'">'+esc(line[1].slice(0,ci))+'</span><span class="caret"></span>';
    if(ci>=line[1].length){li++;ci=0;setTimeout(tick,180)}else setTimeout(tick,14);
  }
  tick();
})();

/* projects */
function renderProjects(){
  var g=$('#pgrid');if(!g)return;
  g.innerHTML=DATA.projects.map(function(p,i){
    var chips=(p.stack||[]).map(function(s,j){return '<span class="chip '+['','b','m','w'][j%4]+'">'+esc(s)+'</span>'}).join('');
    var links='';
    if(p.repo)links+='<a class="mini" href="'+esc(p.repo)+'" target="_blank" rel="noopener">Код ↗</a>';
    if(p.demo)links+='<a class="mini" href="'+esc(p.demo)+'" target="_blank" rel="noopener">Демо ↗</a>';
    return '<article class="pcard rv" style="--acc:'+(ACC[p.accent]||ACC.teal)+';transition-delay:'+(i*80)+'ms">'+
      '<img class="cover" src="'+esc(p.preview)+'" alt="Превью '+esc(p.name)+'" loading="lazy">'+
      '<div class="in"><span class="tag">'+esc(p.tag)+'</span><h3>'+esc(p.name)+'</h3><p>'+esc(p.desc)+'</p>'+
      '<div class="chips">'+chips+'</div>'+
      '<div class="pmeta"><span>документов <b>'+(p.docs||[]).length+'</b></span><span>тест-кейсов <b>'+(+p.tests||0)+'</b></span><span>код <b>'+esc(p.status==='public'?'public':'приватный')+'</b></span></div>'+
      '<div class="pbtns"><button class="mini solid" data-proj="'+esc(p.id)+'">Документация</button><button class="mini" data-case="'+esc(p.id)+'">Кейсы</button>'+links+'</div></div></article>';
  }).join('')||'<p style="color:var(--muted)">Проектов пока нет — добавьте их в админке /admin.</p>';
  watch(g);
}
$('#pgrid').addEventListener('click',function(e){
  var b=e.target.closest('[data-proj]'),c=e.target.closest('[data-case]');
  if(b){
    var p=DATA.projects.filter(function(x){return x.id===b.getAttribute('data-proj')})[0];if(!p)return;
    var ds=DATA.docs.filter(function(d){return (p.docs||[]).indexOf(d.id)>=0});
    openDrawer(p.name+' · документация',
      '<h4>Стек</h4><p>'+esc((p.stack||[]).join(' · '))+'</p><h4>Артефакты</h4><ul>'+
      (ds.length?ds.map(function(d){return '<li><b>'+esc(d.title)+'</b> · '+esc(d.std)+' · '+esc(d.ver)+'</li>'}).join(''):'<li>Документы готовятся</li>')+
      '</ul><h4>Где смотреть</h4><p>Раздел «Документация» и матрица трассировки ниже; текст документа скачивается кнопкой в карточке.</p>',
      ds.map(function(d){return d.body}).join('\n\n---\n\n')||p.desc, p.id);
  }
  if(c){
    var pid=c.getAttribute('data-case');
    var rows=pid==='baby-tracker'?DATA.trace:DATA.trace.slice(0,4);
    openDrawer('Кейсы тестирования · '+pid,
      '<h4>Подход</h4><p>Чёрный ящик по границам, эквивалентное разбиение, негативные сценарии. Каждый кейс связан с требованием и автотестом.</p><h4>Фрагмент матрицы</h4><ul>'+
      rows.map(function(r){return '<li><b>'+r.f+'</b> '+esc(r.req)+' → '+r.tc+' → <span class="mono">'+r.at+'</span></li>'}).join('')+
      '</ul><h4>Отчёт</h4><p>Полный прогон и выгрузка отчёта — в QA-лаборатории.</p>',
      rows.map(function(r){return r.f+' '+r.req+' -> '+r.tc+' -> '+r.at}).join('\n'),'cases-'+pid);
  }
});

/* QA runner */
var TESTS=[
 {n:'health · сервис отвечает',s:'smoke',note:'2xx на / и /health'},
 {n:'unknown path · 404',s:'smoke',note:'несуществующий путь не даёт 5xx'},
 {n:'time budget · < 2000 ms',s:'smoke',note:'бюджет времени ответа'},
 {n:'content-type · application/json',s:'contract',note:'тип содержимого на 2xx'},
 {n:'list shape · массив или items',s:'contract',note:'форма списка стабильна'},
 {n:'pagination · page/limit не ломает',s:'contract',note:'параметры пагинации принимаются'},
 {n:'error body ·结构化 404',s:'contract',note:'ошибка приходит в JSON'},
 {n:'referential · posts → users',s:'integrity',note:'у каждого поста есть автор'},
 {n:'referential · comments → posts',s:'integrity',note:'комментарии не висят в воздухе'},
 {n:'filter · userId консистентен',s:'integrity',note:'фильтр не пропускает чужие записи'},
 {n:'unique ids · без дублей',s:'integrity',note:'идентификаторы уникальны'},
 {n:'email format · regex',s:'integrity',note:'формат почт валиден'},
 {n:'cross-rate · USD×EUR ≈ 1',s:'integrity',note:'инвариант кросс-курса',only:'frankfurter'},
 {n:'anon · 401/403 без токена',s:'negative',note:'закрытое не открыто анониму'},
 {n:'invalid payload · 400/422',s:'negative',note:'пустое имя отклоняется'},
 {n:'double delete · без 5xx',s:'negative',note:'повторное удаление безопасно'}
];
var QUIRKS={jsonplaceholder:{warn:['double delete · без 5xx'],wnote:'мок не персистит удаление: особенность стенда'},
 booker:{warn:['content-type · application/json'],wnote:'DELETE возвращает 201: нестандартный код, зафиксировано'},
 countries:{warn:[],wnote:''},frankfurter:{warn:['list shape · массив или items'],wnote:'ответ — объект rates: ожидаемо для источника'}};
var state={running:false,timer:null,results:[],t0:0,elapsed:0};
function scopes(){var a=[];['smoke','contract','integrity','negative'].forEach(function(s){if($('#sc-'+s).checked)a.push(s)});return a}
function seedNum(){var v=parseInt($('#seed').value,10);return isNaN(v)?4217:v}
function buildQueue(){
  var sc=scopes(),target=$('#target').value,q=[];
  TESTS.forEach(function(t){
    if(sc.indexOf(t.s)<0)return;
    if(t.only&&t.only!==target)return;
    if(target==='frankfurter'&&t.s==='integrity'&&t.n.indexOf('referential')===0)return;
    if(target==='countries'&&t.n.indexOf('email')===0)return;
    q.push({n:t.n,s:t.s,note:t.note,status:'pass'});
  });
  var r=rng(seedNum());
  for(var i=q.length-1;i>0;i--){var j=Math.floor(r()*(i+1));var tmp=q[i];q[i]=q[j];q[j]=tmp}
  var qk=QUIRKS[target];
  q.forEach(function(t){if(qk.warn.indexOf(t.n)>=0){t.status='warn';t.note=qk.wnote}});
  if($('#chaos').checked&&q.length){
    var f1=Math.floor(r()*q.length);q[f1].status='fail';q[f1].note='инъецированный дефект: 500 на ответе';
    if(q.length>3){var f2=(f1+2)%q.length;q[f2].status='fail';q[f2].note='инъецированный дефект: таймаут 10 с'}
  }
  return q;
}
function logLine(cls,txt){var box=$('#log');var d=document.createElement('div');d.className=cls;d.textContent=txt;box.appendChild(d);box.scrollTop=box.scrollHeight}
function counts(){var c={pass:0,warn:0,fail:0};state.results.forEach(function(r){c[r.status]=(c[r.status]||0)+1});return c}
function paint(){
  var c=counts(),total=state.results.length||1;
  $('#c-pass').textContent=c.pass;$('#c-warn').textContent=c.warn;$('#c-fail').textContent=c.fail;
  $('#c-total').textContent=state.results.length;$('#c-time').textContent=state.elapsed.toFixed(1)+'s';
  $('#d-pct').textContent=state.results.length?Math.round(100*(c.pass+c.warn)/state.results.length)+'%':'—';
  var C=2*Math.PI*46;
  function seg(id,val,off){var el=$(id);var len=C*val/total;el.setAttribute('stroke-dasharray',len+' '+(C-len));el.setAttribute('stroke-dashoffset',-off)}
  seg('#d-pass',c.pass,0);seg('#d-warn',c.warn,C*c.pass/total);seg('#d-fail',c.fail,C*(c.pass+c.warn)/total);
  var tb=$('#rtbody');
  tb.innerHTML=state.results.length?state.results.map(function(r,i){
    var b=r.status==='pass'?'pass':r.status==='warn'?'warn':'fail';
    return '<tr class="rowline" data-ri="'+i+'"><td class="mono">'+esc(r.n)+'</td><td><span class="badge info">'+r.s+'</span></td><td><span class="badge '+b+'">'+r.status+'</span></td><td style="color:var(--muted)">'+esc(r.note)+'</td></tr>';
  }).join(''):'<tr><td colspan="4" style="color:var(--slate)">Результатов пока нет.</td></tr>';
}
function setRunning(on){
  state.running=on;$('#run').disabled=on;$('#stop').disabled=!on;$('#led').classList.toggle('run',on);
  $('#c-state').textContent=on?'прогон':'ожидание';
  $('#exp-md').disabled=on||!state.results.length;$('#exp-json').disabled=on||!state.results.length;
}
function stopRun(finished){
  clearTimeout(state.timer);state.timer=null;setRunning(false);
  if(finished){var c=counts();
    logLine('dim','──────────────────────────────────────────');
    logLine(c.fail?'wr':'ok',c.pass+' passed, '+c.warn+' warning, '+c.fail+' failed in '+state.elapsed.toFixed(2)+'s');
    logLine('in','report → reports/report.html · выгрузка кнопками слева');
    $('#c-state').textContent=c.fail?'есть failures':'завершено';$('#loglabel').textContent='stdout · прогон завершён';
  }else{$('#c-state').textContent='остановлено';$('#loglabel').textContent='stdout · остановлено вручную'}
  paint();
}
function startRun(){
  if(state.running)return;
  var q=buildQueue();if(!q.length){toast('Выберите хотя бы один объём проверок');return}
  state.results=[];state.elapsed=0;state.t0=performance.now();
  $('#log').innerHTML='';$('#loglabel').textContent='stdout · '+$('#target').value;$('#c-target').textContent=$('#target').value;
  setRunning(true);
  logLine('dim','$ pytest -m "'+scopes().join(' or ')+'" · seed #'+seedNum());
  logLine('in','collected '+q.length+' items · target='+$('#target').value);
  var i=0;
  function step(){
    if(!state.running)return;
    if(i>=q.length){state.elapsed=(performance.now()-state.t0)/1000;stopRun(true);return}
    var t=q[i];state.elapsed=(performance.now()-state.t0)/1000;state.results.push(t);
    logLine(t.status==='pass'?'ok':'wr',(t.status==='pass'?'PASSED  ':t.status==='warn'?'WARN    ':'FAILED  ')+t.n+(t.status!=='pass'?'  · '+t.note:''));
    paint();i++;
    state.timer=setTimeout(step,(reduced?30:260)/(parseFloat($('#speed').value)||1));
  }
  step();
}
$('#run').addEventListener('click',startRun);
$('#stop').addEventListener('click',function(){stopRun(false)});
$('#speed').addEventListener('input',function(){$('#speedval').textContent='×'+parseFloat(this.value).toFixed(1)});
$('#seed').addEventListener('input',function(){$('#seedval').textContent='#'+(this.value||'—')});
$('#rand').addEventListener('click',function(){var v=Math.floor(Math.random()*9000+1000);$('#seed').value=v;$('#seedval').textContent='#'+v;toast('Зерно #'+v)});
$('#reset').addEventListener('click',function(){
  stopRun(false);state.results=[];state.elapsed=0;
  $('#target').selectedIndex=0;$('#speed').value=1;$('#speedval').textContent='×1.0';$('#chaos').checked=false;
  $('#seed').value=4217;$('#seedval').textContent='#4217';
  ['smoke','contract','integrity','negative'].forEach(function(s){$('#sc-'+s).checked=true});
  $('#log').innerHTML='<span class="dim">Нажмите «Прогнать» — набор адаптируется под выбранную цель и объём.</span>';
  $('#c-target').textContent='—';$('#loglabel').textContent='stdout · ожидание запуска';paint();toast('Пульт сброшен');
});
function reportMD(){
  var c=counts();var L=['# Отчёт прогона API-тестов','','- Цель: '+$('#target').value,'- Зерно: #'+seedNum(),'- Объём: '+scopes().join(', '),'- Время: '+state.elapsed.toFixed(2)+' s','- Итог: '+c.pass+' passed / '+c.warn+' warn / '+c.fail+' failed','','| Проверка | Объём | Статус | Наблюдение |','|---|---|---|---|'];
  state.results.forEach(function(r){L.push('| '+r.n+' | '+r.s+' | '+r.status+' | '+r.note+' |')});
  return L.join('\n');
}
$('#exp-md').addEventListener('click',function(){download('api-run-report.md',reportMD())});
$('#exp-json').addEventListener('click',function(){download('api-run-report.json',JSON.stringify({target:$('#target').value,seed:seedNum(),scopes:scopes(),elapsed:state.elapsed,results:state.results},null,2),'application/json')});
$('#rtbody').addEventListener('click',function(e){
  var tr=e.target.closest('[data-ri]');if(!tr)return;
  var r=state.results[+tr.getAttribute('data-ri')];
  openDrawer(r.n,'<h4>Статус</h4><p><span class="badge '+(r.status==='pass'?'pass':r.status==='warn'?'warn':'fail')+'">'+r.status+'</span> · объём '+r.s+'</p><h4>Наблюдение</h4><p>'+esc(r.note)+'</p><h4>Как воспроизвести</h4><pre>BASE_URL='+$('#target').value+' pytest -k "'+esc(r.n.split(' · ')[0])+'"</pre>','report');
});
$('#copyenv').addEventListener('click',function(){copyText('BASE_URL=https://api.example.com RESOURCE_PATH=/items AUTH_TOKEN=*** pytest -m "smoke or contract"','Команда скопирована')});
paint();

/* docs */
function renderDocs(filter){
  var f=(filter||'').toLowerCase();
  var list=DATA.docs.filter(function(d){return !f||d.title.toLowerCase().indexOf(f)>=0||d.std.toLowerCase().indexOf(f)>=0||d.sections.join(' ').toLowerCase().indexOf(f)>=0});
  $('#didx').innerHTML=list.length?list.map(function(d){return '<button class="didx" data-go="'+d.id+'"><span class="t">'+esc(d.title)+'</span><span class="s">'+esc(d.std)+' · '+d.ver+'</span></button>'}).join(''):'<p style="color:var(--papermut);font-size:14px;padding:8px 4px">Ничего не найдено.</p>';
  $('#sheets').innerHTML=list.length?list.map(function(d,i){
    return '<article class="sheet rv" id="sheet-'+d.id+'" style="transition-delay:'+(i*70)+'ms"><span class="stamp">'+esc(d.std)+'</span><h3>'+esc(d.title)+'</h3>'+
    '<div class="meta">'+esc(d.std)+' · '+d.ver+' · ред. от '+d.date+' · объект: baby-tracker</div>'+
    '<ol>'+d.sections.map(function(s){return '<li>'+esc(s)+'</li>'}).join('')+'</ol><div class="exc">'+esc(d.exc)+'</div>'+
    '<div class="acts"><button class="pbtn solid" data-open="'+d.id+'">Открыть документ</button><button class="pbtn" data-dl="'+d.id+'">↓ Скачать .md</button><button class="pbtn" data-cp="'+d.id+'">Скопировать текст</button></div></article>';
  }).join(''):'<p style="color:var(--papermut)">Документы не загружены.</p>';
  watch($('#sheets'));
}
$('#docsearch').addEventListener('input',function(){renderDocs(this.value)});
$('#didx').addEventListener('click',function(e){
  var b=e.target.closest('[data-go]');if(!b)return;
  var el=document.getElementById('sheet-'+b.getAttribute('data-go'));
  if(el){el.scrollIntoView({behavior:reduced?'auto':'smooth',block:'start'});
    document.querySelectorAll('.didx').forEach(function(x){x.classList.toggle('on',x===b)})}
});
$('#sheets').addEventListener('click',function(e){
  function doc(id){return DATA.docs.filter(function(d){return d.id===id})[0]}
  var o=e.target.closest('[data-open]'),dl=e.target.closest('[data-dl]'),cp=e.target.closest('[data-cp]');
  if(o){var d=doc(o.getAttribute('data-open'));openDrawer(d.title,'<h4>'+esc(d.std)+' · '+d.ver+'</h4><pre>'+esc(d.body)+'</pre>',d.body,d.id)}
  if(dl){var d2=doc(dl.getAttribute('data-dl'));download(d2.id+'-baby-tracker-'+d2.ver+'.md',d2.body)}
  if(cp){var d3=doc(cp.getAttribute('data-cp'));copyText(d3.body,'Текст документа скопирован: '+d3.title)}
});

/* trace */
function renderTrace(){
  var rows=DATA.trace;
  var auto=rows.filter(function(r){return r.cov==='auto'}).length;
  var warn=rows.filter(function(r){return r.cov==='warn'}).length;
  var man=rows.filter(function(r){return r.cov==='manual'}).length;
  var none=rows.length-auto-warn-man;
  var COV=[{t:'Покрыто автотестами',n:auto,w:rows.length?Math.round(auto/rows.length*100):0,c:'var(--pass)'},
    {t:'Ручные тест-кейсы',n:man,w:rows.length?Math.round(man/rows.length*100):0,c:'var(--info)'},
    {t:'С наблюдением (warn)',n:warn,w:rows.length?Math.round(warn/rows.length*100):0,c:'var(--warn)'},
    {t:'Без покрытия',n:none,w:rows.length?Math.round(none/rows.length*100):0,c:'var(--fail)'}];
  $('#cov').innerHTML=COV.map(function(c){return '<div class="c"><div class="n" style="color:'+c.c+'">'+c.n+'</div><div class="bar"><i data-w="'+c.w+'" style="background:'+c.c+'"></i></div><div class="t">'+c.t+'</div></div>'}).join('');
  $('#tbody').innerHTML=rows.map(function(r,i){
    var b=r.cov==='auto'?'pass':r.cov==='warn'?'warn':'info';
    var label=r.cov==='auto'?'auto':r.cov==='warn'?'auto · warn':'manual';
    return '<tr class="rowline" data-tr="'+i+'"><td><span class="req">'+r.f+'</span></td><td>'+esc(r.req)+'</td><td><span class="tc">'+r.tc+'</span></td><td><span class="at">'+r.at+'</span></td><td><span class="badge '+b+'">'+label+'</span></td></tr>';
  }).join('');
  watch($('#cov'));
}
$('#tbody').addEventListener('click',function(e){
  var tr=e.target.closest('[data-tr]');if(!tr)return;
  var r=DATA.trace[+tr.getAttribute('data-tr')];
  document.querySelectorAll('#tbody tr').forEach(function(x){x.classList.toggle('sel',x===tr)});
  openDrawer(r.f+' · '+r.req,
    '<h4>Связи</h4><p>Требование <b>'+r.f+'</b> → тест-кейс <b>'+r.tc+'</b> → автотест <span class="mono">'+r.at+'</span></p>'+
    '<h4>Шаги тест-кейса</h4><ol>'+r.steps.map(function(s){return '<li>'+esc(s)+'</li>'}).join('')+'</ol>'+
    '<h4>Код автотеста</h4><pre>'+esc(r.code)+'</pre>',
    r.f+' '+r.req+'\n'+r.tc+'\n'+r.at+'\n\n'+r.code,r.f);
});

/* drawer */
var drawer=$('#drawer'),scrim=$('#scrim'),dPayload='',dName='';
function openDrawer(title,html,payload,name){
  $('#dtitle').textContent=title;$('#dbody').innerHTML=html;dPayload=payload||'';dName=name||'artifact';
  drawer.classList.add('open');scrim.classList.add('open');document.body.style.overflow='hidden';$('#dclose').focus();
}
function closeDrawer(){drawer.classList.remove('open');scrim.classList.remove('open');document.body.style.overflow=''}
$('#dclose').addEventListener('click',closeDrawer);
scrim.addEventListener('click',closeDrawer);
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&drawer.classList.contains('open'))closeDrawer()});
$('#dload').addEventListener('click',function(){download(dName+'.md',dPayload||$('#dbody').textContent)});
$('#dcopy').addEventListener('click',function(){copyText(dPayload||$('#dbody').textContent,'Текст карточки скопирован')});

/* contact */
$('#copymail').addEventListener('click',function(){copyText('tambovtsev.tosha@yandex.com','Почта скопирована — напишите мне')});
document.querySelectorAll('[data-copy]').forEach(function(b){b.addEventListener('click',function(){copyText(b.getAttribute('data-copy'))})});
})();