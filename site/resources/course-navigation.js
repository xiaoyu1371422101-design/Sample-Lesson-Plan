(function(){
 'use strict';
 var ids=['course-graph','role-capability','civics-materials','learning-path','course-resources','assessment'];
 var panels=[].slice.call(document.querySelectorAll('.lv4-panel[data-panel]'));
 if(!panels.length)return;
 var tabs=[].slice.call(document.querySelectorAll('.lv4-tab[data-tab]'));
 function overview(){document.querySelectorAll('.nav-link').forEach(function(link){var on=link.textContent.trim()==='课程概览';link.classList.toggle('is-current',on);if(on)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');});}
 function normalized(id){return id==='teaching-resources'?'course-resources':id;}
 function activate(id,write){
  id=normalized(id);if(ids.indexOf(id)<0)return;
  panels.forEach(function(panel){var on=panel.dataset.panel===id;panel.hidden=!on;
   if(on){var mount=panel.querySelector('.atlas-mount:not([data-mounted])');if(mount){mount.dataset.mounted='1';var app=document.createElement('course-atlas-app');app.setAttribute('view',mount.dataset.atlasView);mount.appendChild(app);}}
  });
  tabs.forEach(function(tab){var on=tab.dataset.tab===id;tab.classList.toggle('is-active',on);tab.setAttribute('aria-selected',String(on));tab.tabIndex=on?0:-1;});
  document.querySelectorAll('.nav-link').forEach(function(link){var on=link.dataset.tabLink===id;link.classList.toggle('is-current',on);if(on)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');});
  if(write){try{var url=new URL(location.href);url.searchParams.set('tab',id);url.hash='section-'+id;history.replaceState(null,'',url);}catch(_){}}
 }
 function locate(id){
  var panel=panels.find(function(item){return item.dataset.panel===normalized(id);});if(!panel)return;
  var bar=document.querySelector('.lv4-tabs');
  // scrollIntoView原生计算支持页面缩放补偿，避免坐标单位混用。
  (bar||panel).scrollIntoView({block:'start',behavior:'instant'});
 }
 document.querySelectorAll('[data-tab-link]').forEach(function(link){link.addEventListener('click',function(event){if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;event.preventDefault();activate(link.dataset.tabLink,true);locate(link.dataset.tabLink);});});
 document.querySelectorAll('[data-overview-link]').forEach(function(link){link.addEventListener('click',function(event){if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;event.preventDefault();activate('course-graph',false);overview();try{history.replaceState(null,'',new URL('./index.html',location.href));}catch(_){}window.scrollTo({top:0,left:0,behavior:'instant'});});});
 tabs.forEach(function(tab,index){tab.addEventListener('click',function(event){event.preventDefault();activate(tab.dataset.tab,true);locate(tab.dataset.tab);});tab.addEventListener('keydown',function(event){var next=event.key==='ArrowRight'?(index+1)%tabs.length:event.key==='ArrowLeft'?(index+tabs.length-1)%tabs.length:event.key==='Home'?0:event.key==='End'?tabs.length-1:-1;if(next>=0){event.preventDefault();tabs[next].focus();}if(event.key===' '){event.preventDefault();activate(tab.dataset.tab,true);locate(tab.dataset.tab);}});});
 var params=new URLSearchParams(location.search),explicit=params.get('tab');
 var initial=normalized(explicit||document.documentElement.dataset.initialTab||'course-graph');
 activate(initial,false);
 var jump=Boolean(explicit||document.documentElement.dataset.jumpToPanel==='true'||location.hash.indexOf('section-')>=0);
 if(!jump){overview();window.scrollTo({top:0,left:0,behavior:'instant'});}
 if(jump){locate(initial);window.addEventListener('load',function(){locate(initial);},{once:true});}
 window.addEventListener('popstate',function(){var selected=new URLSearchParams(location.search).get('tab');var id=normalized(selected||document.documentElement.dataset.initialTab||'course-graph');activate(id,false);if(!selected&&document.documentElement.dataset.jumpToPanel!=='true'){overview();window.scrollTo({top:0,left:0,behavior:'instant'});}else locate(id);});
})();
