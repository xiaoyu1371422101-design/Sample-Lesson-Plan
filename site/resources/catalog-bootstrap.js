(function(){
 'use strict';
 var outline=window.COURSE_OUTLINE,files=window.COURSE_RESOURCE_FILES||[];
 if(!outline)return;
 var labels={video:'视频',image:'图片',ppt:'PPT',excel:'Excel',word:'Word',pdf:'PDF',html:'HTML'};
 var colors={video:'#C9425E',image:'#B5440F',ppt:'#A9761A',excel:'#1B6B4F',word:'#415F94',pdf:'#B5440F',html:'#7954a4'};
 var tones={video:'#FCEEF1',image:'#FFF0E5',ppt:'#FAF3E4',excel:'#EDF7F0',word:'#EEF2FA',pdf:'#FFF0E5',html:'#F3EFFA'};
 var phases={"preparation":"课前预习","design":"教学设计","courseware":"教学课件","microvideo":"微课视频","case":"教学案例","practice":"课后实训","assessment":"验收评价","instruction":"课中教学","other":"未分类"};
 var tasks=outline.projects.flatMap(function(project){return project.tasks.map(function(t){return Object.assign({},t,{project:'m'+project.no,projectName:project.name,stageName:'',counts:{all:0,video:0,image:0,pdf:0,ppt:0,excel:0,word:0,html:0},stats:{count:0}});});});
 var taskMap=Object.fromEntries(tasks.map(function(t){return[t.no,t];}));
 var resources={};
 files.forEach(function(file,index){
  var task=taskMap[file.taskCode];if(!task||!labels[file.type]||!file.src)return;
  var key=file.key||'resource-'+index;
  resources[key]=Object.assign({key:key,typeLabel:labels[file.type],typeColor:colors[file.type],phase:'other',summary:'',badge:'',caption:'',durationLabel:'',dateLabel:'',dimensions:'',pageCount:null,sheetCount:null,chapters:[],kkUrl:'',metaLabel:'',absSrc:file.src},file,{taskName:task.name,stageName:''});
  task.stats.count++;task.counts.all++;task.counts[file.type]++;
 });
 window.__RESOURCES__={kkEnabled:true,tasks:tasks,resources:resources};
 function node(tag,cls,text){var el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;}
 var rail=document.querySelector('.project-rail');rail.replaceChildren();
 var heading=node('div','rail-heading');heading.append(node('h2','','项目与任务'),node('span','',outline.projects.length+' 个项目 · '+tasks.length+' 个任务'));rail.append(heading);
 outline.projects.forEach(function(project){
  var block=node('details','library-project');block.dataset.project='m'+project.no;block.open=project.no===1;
  var summary=node('summary');summary.append(node('span','project-index',String(project.no).padStart(2,'0')),node('strong','',project.name),node('span','project-chevron','⌄'));block.append(summary);
  var nav=node('nav');nav.setAttribute('aria-label',project.name+'任务');
  project.tasks.forEach(function(task){var link=node('a','task-link');link.href='./任务_'+task.no+'.html';link.dataset.taskLink=task.no;link.append(node('b','',task.no),node('span','',task.name),node('span','task-dot',taskMap[task.no].stats.count||'—'));nav.append(link);});
  block.append(nav);rail.append(block);
 });
 var canvas=document.querySelector('.library-canvas');canvas.querySelectorAll('[data-task-group]').forEach(function(el){el.remove();});
 tasks.forEach(function(task){
  var group=node('section');group.dataset.taskGroup=task.no;group.hidden=true;group.setAttribute('aria-label',task.name+'资料');
  var grid=node('div','rsc-grid');
  Object.values(resources).filter(function(r){return r.taskCode===task.no;}).forEach(function(r,index){
   var card=node('article','rsc-card lv4-card');Object.assign(card.dataset,{key:r.key,task:task.no,type:r.type,phase:r.phase||'other',search:[r.title,r.summary,labels[r.type],phases[r.phase],task.name].join(' ').toLowerCase(),title:r.title,date:r.dateLabel||'',sort:String(index)});
   card.style.setProperty('--rc-accent',colors[r.type]);card.style.setProperty('--rc-tint',tones[r.type]);
   var cover=node('button','rsc-cover relative block overflow-hidden');cover.type='button';cover.dataset.preview=r.key;cover.setAttribute('aria-label','在线预览：'+r.title);
   var backdrop=node('span','rsc-cover-fallback absolute flex items-center justify-center');backdrop.setAttribute('aria-hidden','true');backdrop.append(node('span','rsc-cover-glyph relative',labels[r.type]),node('span','rsc-cover-ring rsc-cover-ring--a absolute w-[190px] h-[190px] right-[-46px] top-[-70px]'),node('span','rsc-cover-ring rsc-cover-ring--b absolute w-[120px] h-[120px] left-[-30px] bottom-[-54px]'));
   cover.append(backdrop,node('span','rsc-pill absolute left-[14px] top-[14px] z-[2] py-1 px-2.5 rounded-full bg-[var(--rc-accent)] text-white',labels[r.type]));
   var body=node('div','rsc-body flex flex-col gap-2');body.append(node('span','rsc-kind',labels[r.type]),node('h3','rsc-card-title',r.title));
   if(r.metaLabel)body.append(node('p','rsc-card-meta',r.metaLabel));
   var footer=node('div','rsc-card-foot flex items-center justify-between gap-3');footer.append(node('span','rsc-updated',r.dateLabel?'更新 '+r.dateLabel:phases[r.phase||'other']));
   var preview=node('button','rsc-go lv4-pill-btn','在线预览 →');preview.type='button';preview.dataset.preview=r.key;footer.append(preview);body.append(footer);card.append(cover,body);
   [card].concat([].slice.call(card.querySelectorAll('*'))).forEach(function(el){el.setAttribute('data-astro-cid-mqpvwvb6','');});
   grid.append(card);
  });
  group.append(grid);canvas.insertBefore(group,document.querySelector('[data-search-empty]'));
 });
})();
