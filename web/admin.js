(function(){
'use strict';
var $=function(s){return document.querySelector(s)};
var ACC={teal:'var(--teal)',info:'var(--info)',mag:'var(--mag)',warn:'var(--warn)'};
var S={projects:[],docs:[],q:'',status:'all',accent:'all',sort:'order',dir:1,sel:{},views:[],undo:null,online:true};
var pendingPreview=null, editingId=null;

function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function toast(msg,action){
  var t=$('#toast');$('#toastmsg').textContent=msg;var b=$('#toastact');
  if(action){b.hidden=false;b.textContent=action.label;b.onclick=function(){b.hidden=true;action.fn();t.classList.remove('show')}}
  else{b.hidden=true;b.onclick=null}
  t.classList.add('show');clearTimeout(t._h);t._h=setTimeout(function(){t.classList.remove('show')},action?7000:2600);
}
function api(method,path,body){
  return fetch(path,{method:method,headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined})
    .then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j.error||('HTTP '+r.status));return j})});
}
function snapshot(){return JSON.parse(JSON.stringify(S.projects))}
function pushUndo(label,fn){
  S.undo={label:label,fn:fn};
  toast(label,{label:'Отменить',fn:function(){var u=S.undo;S.undo=null;if(u)u.fn()}});
}
function load(){
  return api('GET','/api/projects').then(function(j){
    S.projects=j.projects;S.docs=j.docs||[];S.online=true;$('#offline').classList.remove('on');render();
  }).catch(function(e){S.online=false;$('#offline').classList.add('on');render()});
}
function visible(){
  var q=S.q.toLowerCase();
  var list=S.projects.filter(function(p){
    if(S.status!=='all'&&p.status!==S.status)return false;
    if(S.accent!=='all'&&p.accent!==S.accent)return false;
    if(q&&((p.name||'')+' '+(p.desc||'')+' '+(p.stack||[]).join(' ')).toLowerCase().indexOf(q)<0)return false;
    return true;
  });
  var d=S.dir;
  if(S.sort==='name')list.sort(function(a,b){return d*a.name.localeCompare(b.name,'ru')});
  else if(S.sort==='updated')list.sort(function(a,b){return d*((b.updatedAt||'')<(a.updatedAt||'')?-1:1)});
  else if(S.sort==='tests')list.sort(function(a,b){return d*((+b.tests||0)-(+a.tests||0))});
  return list;
}
function render(){
  var list=visible();
  var rows=$('#rows');
  if(!list.length){rows.innerHTML='<div class="empty">Ничего не найдено. Измените поиск или фильтры, либо создайте проект.</div>'}
  else rows.innerHTML=list.map(function(p){
    return '<div class="row" draggable="true" data-id="'+esc(p.id)+'">'+
      '<input type="checkbox" data-sel="'+esc(p.id)+'" '+(S.sel[p.id]?'checked':'')+' aria-label="Выбрать '+esc(p.name)+'">'+
      '<img src="'+esc(p.preview)+'" alt="">'+
      '<div><div class="nm">'+esc(p.name)+' <span class="badge '+(p.status==='public'?'pass':'warn')+'">'+esc(p.status)+'</span></div>'+
      '<div class="tg">'+esc(p.tag)+'</div><div class="ds">'+esc(p.desc)+'</div></div>'+
      '<div class="num">docs <b>'+(p.docs||[]).length+'</b><br>tests <b>'+(+p.tests||0)+'</b></div>'+
      '<div class="num">'+esc((p.updatedAt||'').slice(0,10))+'</div>'+
      '<div class="acts"><button class="ibtn" data-view="'+esc(p.id)+'" title="Карточка">👁</button><button class="ibtn" data-edit="'+esc(p.id)+'" title="Редактировать">✎</button><button class="ibtn" data-dup="'+esc(p.id)+'" title="Дублировать">⧉</button><button class="ibtn d" data-del="'+esc(p.id)+'" title="Удалить">🗑</button></div></div>';
  }).join('');
  var n=Object.keys(S.sel).filter(function(k){return S.sel[k]}).length;
  $('#bulkbar').classList.toggle('on',n>0);$('#bulkcount').textContent=n+' выбрано';
  var all=list.length&&list.every(function(p){return S.sel[p.id]});
  $('#selall').checked=!!all;
  bindDrag();
}
/* drag reorder */
var dragId=null;
function bindDrag(){
  document.querySelectorAll('.row').forEach(function(r){
    r.addEventListener('dragstart',function(e){dragId=r.getAttribute('data-id');r.classList.add('drag');e.dataTransfer.effectAllowed='move';try{e.dataTransfer.setData('text/plain',dragId)}catch(_){}});
    r.addEventListener('dragend',function(){r.classList.remove('drag');document.querySelectorAll('.row.over').forEach(function(x){x.classList.remove('over')});dragId=null});
    r.addEventListener('dragover',function(e){e.preventDefault();if(dragId&&r.getAttribute('data-id')!==dragId)r.classList.add('over')});
    r.addEventListener('dragleave',function(){r.classList.remove('over')});
    r.addEventListener('drop',function(e){
      e.preventDefault();r.classList.remove('over');
      var target=r.getAttribute('data-id');if(!dragId||dragId===target)return;
      var before=snapshot();
      var ids=S.projects.map(function(p){return p.id});
      ids.splice(ids.indexOf(dragId),1);ids.splice(ids.indexOf(target),0,dragId);
      S.projects.sort(function(a,b){return ids.indexOf(a.id)-ids.indexOf(b.id)});
      render();
      api('POST','/api/reorder',{ids:ids}).catch(function(err){S.projects=before;render();toast('Ошибка порядка: '+err.message)});
      pushUndo('Порядок изменён',function(){S.projects=before;render();api('POST','/api/snapshot',{projects:before}).catch(function(){})});
    });
  });
}
/* selection */
$('#rows').addEventListener('change',function(e){
  var c=e.target.closest('[data-sel]');if(!c)return;
  S.sel[c.getAttribute('data-sel')]=c.checked;render();
});
$('#selall').addEventListener('change',function(){
  var on=this.checked;visible().forEach(function(p){S.sel[p.id]=on});render();
});
$('#bulkclear').addEventListener('click',function(){S.sel={};render()});
$('#bulkdel').addEventListener('click',function(){
  var ids=Object.keys(S.sel).filter(function(k){return S.sel[k]});if(!ids.length)return;
  var before=snapshot();
  S.projects=S.projects.filter(function(p){return ids.indexOf(p.id)<0});S.sel={};render();
  api('POST','/api/projects/bulk-delete',{ids:ids}).catch(function(err){S.projects=before;render();toast('Ошибка: '+err.message)});
  pushUndo('Удалено проектов: '+ids.length,function(){S.projects=before;render();api('POST','/api/snapshot',{projects:before}).catch(function(){})});
});
/* row actions */
$('#rows').addEventListener('click',function(e){
  var v=e.target.closest('[data-view]'),ed=e.target.closest('[data-edit]'),du=e.target.closest('[data-dup]'),de=e.target.closest('[data-del]');
  if(v)openView(v.getAttribute('data-view'));
  if(ed)openForm(ed.getAttribute('data-edit'));
  if(de){
    var id=de.getAttribute('data-del');var before=snapshot();var p=byId(id);
    S.projects=S.projects.filter(function(x){return x.id!==id});delete S.sel[id];render();closeDrawer();
    api('DELETE','/api/projects/'+encodeURIComponent(id)).catch(function(err){S.projects=before;render();toast('Ошибка: '+err.message)});
    pushUndo('Удалён «'+p.name+'»',function(){S.projects=before;render();api('POST','/api/snapshot',{projects:before}).catch(function(){})});
  }
  if(du){
    var src=byId(du.getAttribute('data-dup'));var before=snapshot();
    var copy=JSON.parse(JSON.stringify(src));copy.id=src.id+'-copy';copy.name=src.name+' (копия)';copy.updatedAt=new Date().toISOString();
    S.projects.push(copy);render();
    api('POST','/api/projects',copy).then(function(j){copy.id=j.project.id;render()}).catch(function(err){S.projects=before;render();toast('Ошибка: '+err.message)});
    pushUndo('Создана копия',function(){S.projects=before;render();api('POST','/api/snapshot',{projects:before}).catch(function(){})});
  }
});
function byId(id){return S.projects.filter(function(p){return p.id===id})[0]}
/* toolbar */
$('#q').addEventListener('input',function(){S.q=this.value;render()});
$('#f-status').addEventListener('change',function(){S.status=this.value;render()});
$('#f-accent').addEventListener('change',function(){S.accent=this.value;render()});
$('#sort').addEventListener('change',function(){S.sort=this.value;render()});
$('#dir').addEventListener('click',function(){S.dir*=-1;this.textContent=S.dir===1?'↓':'↑';render()});
$('#new').addEventListener('click',function(){openForm(null)});
/* saved views */
try{S.views=JSON.parse(localStorage.getItem('pf.views')||'[]')}catch(e){S.views=[]}
function renderViews(){
  $('#viewlist').innerHTML=S.views.length?S.views.map(function(v,i){
    return '<div class="vl"><button class="abtn" data-vapply="'+i+'" style="flex:1;text-align:left">'+esc(v.name)+'</button><button class="ibtn d" data-vdel="'+i+'">🗑</button></div>';
  }).join(''):'<p style="color:var(--muted);font-size:12.5px">Пока нет сохранённых видов.</p>';
}
$('#viewsbtn').addEventListener('click',function(){renderViews();$('#viewpop').classList.toggle('on')});
$('#viewsave').addEventListener('click',function(){
  var name=$('#viewname').value.trim();if(!name){toast('Введите название вида');return}
  S.views.push({name:name,q:S.q,status:S.status,accent:S.accent,sort:S.sort,dir:S.dir});
  localStorage.setItem('pf.views',JSON.stringify(S.views));$('#viewname').value='';renderViews();toast('Вид сохранён: '+name);
});
$('#viewlist').addEventListener('click',function(e){
  var a=e.target.closest('[data-vapply]'),d=e.target.closest('[data-vdel]');
  if(a){var v=S.views[+a.getAttribute('data-vapply')];S.q=v.q;S.status=v.status;S.accent=v.accent;S.sort=v.sort;S.dir=v.dir;
    $('#q').value=v.q;$('#f-status').value=v.status;$('#f-accent').value=v.accent;$('#sort').value=v.sort;$('#dir').textContent=v.dir===1?'↓':'↑';
    $('#viewpop').classList.remove('on');render();toast('Вид применён: '+v.name)}
  if(d){S.views.splice(+d.getAttribute('data-vdel'),1);localStorage.setItem('pf.views',JSON.stringify(S.views));renderViews()}
});
/* export / import */
$('#exp').addEventListener('click',function(){
  var blob=new Blob([JSON.stringify({version:1,projects:S.projects},null,2)],{type:'application/json'});
  var u=URL.createObjectURL(blob);var a=document.createElement('a');a.href=u;a.download='projects-backup.json';a.click();
  setTimeout(function(){URL.revokeObjectURL(u)},400);toast('Экспорт сохранён');
});
$('#impbtn').addEventListener('click',function(){$('#imp').click()});
$('#imp').addEventListener('change',function(){
  var f=this.files[0];if(!f)return;var rd=new FileReader();
  rd.onload=function(){
    try{
      var j=JSON.parse(rd.result);var list=j.projects||j;
      if(!Array.isArray(list))throw new Error('ожидается массив projects');
      var before=snapshot();S.projects=list;render();
      api('POST','/api/snapshot',{projects:list}).then(function(){toast('Импортировано проектов: '+list.length)})
        .catch(function(err){S.projects=before;render();toast('Ошибка импорта: '+err.message)});
      pushUndo('Импорт заменил коллекцию',function(){S.projects=before;render();api('POST','/api/snapshot',{projects:before}).catch(function(){})});
    }catch(err){toast('Некорректный JSON: '+err.message)}
  };
  rd.readAsText(f);this.value='';
});
/* drawer */
var drawer=$('#drawer'),scrim=$('#scrim');
function openDrawer(title,html,foot){
  $('#dtitle').textContent=title;$('#dbody').innerHTML=html;$('#dfoot').innerHTML=foot||'';
  drawer.classList.add('open');scrim.classList.add('open');document.body.style.overflow='hidden';$('#dclose').focus();
}
function closeDrawer(){drawer.classList.remove('open');scrim.classList.remove('open');document.body.style.overflow='';pendingPreview=null;editingId=null}
$('#dclose').addEventListener('click',closeDrawer);
scrim.addEventListener('click',closeDrawer);
document.addEventListener('keydown',function(e){if(e.key==='Escape'){closeDrawer();$('#viewpop').classList.remove('on')}});
function openView(id){
  var p=byId(id);if(!p)return;
  openDrawer(p.name,
    '<img class="viewcover" src="'+esc(p.preview)+'" alt="Превью '+esc(p.name)+'">'+
    '<div class="kv"><span class="k">статус</span><span><span class="badge '+(p.status==='public'?'pass':'warn')+'">'+esc(p.status)+'</span></span>'+
    '<span class="k">акцент</span><span style="color:'+ (ACC[p.accent]||ACC.teal) +'">'+esc(p.accent)+'</span>'+
    '<span class="k">стек</span><span>'+esc((p.stack||[]).join(' · '))+'</span>'+
    '<span class="k">документы</span><span>'+esc((p.docs||[]).join(', ')||'—')+'</span>'+
    '<span class="k">тест-кейсы</span><span>'+(+p.tests||0)+'</span>'+
    '<span class="k">обновлено</span><span class="mono">'+esc(p.updatedAt||'—')+'</span>'+
    '<span class="k">repo</span><span>'+(p.repo?'<a href="'+esc(p.repo)+'" target="_blank" rel="noopener">'+esc(p.repo)+'</a>':'—')+'</span>'+
    '<span class="k">demo</span><span>'+(p.demo?'<a href="'+esc(p.demo)+'" target="_blank" rel="noopener">'+esc(p.demo)+'</a>':'—')+'</span></div>'+
    '<h4>Описание</h4><p>'+esc(p.desc)+'</p>',
    '<button class="btn btn-p" id="v-edit" style="flex:1;justify-content:center">✎ Редактировать</button><button class="btn btn-s" id="v-del">Удалить</button>');
  $('#v-edit').onclick=function(){openForm(id)};
  $('#v-del').onclick=function(){
    var before=snapshot();S.projects=S.projects.filter(function(x){return x.id!==id});render();closeDrawer();
    api('DELETE','/api/projects/'+encodeURIComponent(id)).catch(function(err){S.projects=before;render();toast('Ошибка: '+err.message)});
    pushUndo('Удалён «'+p.name+'»',function(){S.projects=before;render();api('POST','/api/snapshot',{projects:before}).catch(function(){})});
  };
}
function openForm(id){
  editingId=id;pendingPreview=null;
  var p=id?byId(id):{name:'',tag:'ПРОДУКТ · 2026',desc:'',stack:[],status:'private',accent:'teal',docs:[],tests:0,repo:'',demo:'',preview:''};
  openDrawer(id?'Редактирование · '+p.name:'Новый проект',
    '<div class="form">'+
    '<div><label>Название *</label><input type="text" id="f-name" value="'+esc(p.name)+'" placeholder="my-product"><div class="err" id="e-name">Название обязательно</div></div>'+
    '<div><label>Тег / категория</label><input type="text" id="f-tag" value="'+esc(p.tag)+'"></div>'+
    '<div><label>Описание</label><textarea id="f-desc">'+esc(p.desc)+'</textarea></div>'+
    '<div><label>Стек (через запятую)</label><input type="text" id="f-stack" value="'+esc((p.stack||[]).join(', '))+'"></div>'+
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">'+
    '<div><label>Статус</label><select id="f-status"><option value="private"'+(p.status==='private'?' selected':'')+'>приватный</option><option value="public"'+(p.status==='public'?' selected':'')+'>публичный</option></select></div>'+
    '<div><label>Акцент</label><select id="f-accent">'+['teal','info','mag','warn'].map(function(a){return '<option value="'+a+'"'+(p.accent===a?' selected':'')+'>'+a+'</option>'}).join('')+'</select></div></div>'+
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">'+
    '<div><label>Тест-кейсов</label><input type="number" id="f-tests" min="0" value="'+(+p.tests||0)+'"></div>'+
    '<div><label>Repo URL</label><input type="url" id="f-repo" value="'+esc(p.repo)+'" placeholder="https://github.com/…"></div></div>'+
    '<div><label>Demo URL</label><input type="url" id="f-demo" value="'+esc(p.demo)+'" placeholder="https://…"></div>'+
    '<div><label>Документы проекта</label><div class="docchecks">'+S.docs.map(function(d){return '<label><input type="checkbox" value="'+d.id+'"'+((p.docs||[]).indexOf(d.id)>=0?' checked':'')+'> '+esc(d.title)+' · '+esc(d.ver)+'</label>'}).join('')+'</div></div>'+
    '<div><label>Превью (png / jpg / svg / webp, до 3 МБ)</label><div class="drop" id="drop">'+(p.preview?'<img src="'+esc(p.preview)+'" alt="">':'')+'Перетащите файл или кликните для выбора<input type="file" id="f-file" accept="image/png,image/jpeg,image/svg+xml,image/webp" hidden></div></div>'+
    '</div>',
    '<button class="btn btn-p" id="f-save" style="flex:1;justify-content:center">Сохранить</button><button class="btn btn-s" id="f-cancel">Отмена</button>');
  $('#f-cancel').onclick=closeDrawer;
  var drop=$('#drop'),file=$('#f-file');
  drop.onclick=function(){file.click()};
  drop.addEventListener('dragover',function(e){e.preventDefault();drop.classList.add('hot')});
  drop.addEventListener('dragleave',function(){drop.classList.remove('hot')});
  drop.addEventListener('drop',function(e){e.preventDefault();drop.classList.remove('hot');if(e.dataTransfer.files[0])readPreview(e.dataTransfer.files[0])});
  file.addEventListener('change',function(){if(this.files[0])readPreview(this.files[0])});
  function readPreview(f){
    if(f.size>3*1024*1024){toast('Файл больше 3 МБ');return}
    var rd=new FileReader();
    rd.onload=function(){pendingPreview=rd.result;drop.innerHTML='<img src="'+rd.result+'" alt="">'+esc(f.name)+' · готово к загрузке';};
    rd.readAsDataURL(f);
  }
  $('#f-save').onclick=function(){
    var name=$('#f-name').value.trim();
    if(!name){$('#e-name').classList.add('on');$('#f-name').focus();return}
    $('#e-name').classList.remove('on');
    var payload={
      name:name,tag:$('#f-tag').value.trim()||'ПРОЕКТ',desc:$('#f-desc').value.trim(),
      stack:$('#f-stack').value.split(',').map(function(s){return s.trim()}).filter(Boolean),
      status:$('#f-status').value,accent:$('#f-accent').value,tests:parseInt($('#f-tests').value,10)||0,
      repo:$('#f-repo').value.trim(),demo:$('#f-demo').value.trim(),
      docs:[].slice.call(document.querySelectorAll('.docchecks input:checked')).map(function(c){return c.value})
    };
    var before=snapshot();
    if(editingId){
      var p=byId(editingId);Object.assign(p,payload);p.updatedAt=new Date().toISOString();render();
      api('PUT','/api/projects/'+encodeURIComponent(editingId),payload)
        .then(function(){return uploadIfAny(editingId)})
        .then(function(){toast('Сохранено: '+name);closeDrawer()})
        .catch(function(err){S.projects=before;render();toast('Ошибка: '+err.message)});
    }else{
      var temp=JSON.parse(JSON.stringify(payload));temp.id='tmp-'+Date.now();temp.preview='assets/previews/baby-tracker.svg';temp.updatedAt=new Date().toISOString();
      S.projects.push(temp);render();
      api('POST','/api/projects',payload).then(function(j){
        temp.id=j.project.id;temp.preview=j.project.preview;render();
        return uploadIfAny(j.project.id);
      }).then(function(){toast('Создан проект: '+name);closeDrawer()})
      .catch(function(err){S.projects=before;render();toast('Ошибка: '+err.message)});
    }
  };
  function uploadIfAny(id){
    if(!pendingPreview)return Promise.resolve();
    return api('POST','/api/upload',{id:id,dataUrl:pendingPreview}).then(function(j){
      var p=byId(id);if(p)p.preview=j.preview;render();
    });
  }
}
load();
})();