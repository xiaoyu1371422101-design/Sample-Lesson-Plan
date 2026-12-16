/* 无需安装第三方依赖。扫描course-content目录并生成浏览器可读取的资源清单。 */
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=path.resolve(__dirname,'../site');
const outline=JSON.parse(fs.readFileSync(path.join(root,'data/course-outline.json'),'utf8'));
const phaseDirs={"课前预习":"preparation","教学设计":"design","教学课件":"courseware","微课视频":"microvideo","教学案例":"case","课后实训":"practice","验收评价":"assessment","未分类":"other","课中教学":"instruction"};
const types={'.mp4':'video','.webm':'video','.ogg':'video','.jpg':'image','.jpeg':'image','.png':'image','.gif':'image','.webp':'image','.svg':'image','.ppt':'ppt','.pptx':'ppt','.xls':'excel','.xlsx':'excel','.csv':'excel','.doc':'word','.docx':'word','.pdf':'pdf','.html':'html','.htm':'html'};
const base=path.join(root,'course-content');
const metaPath=path.join(root,'data/resource-meta.json');
const metadata=fs.existsSync(metaPath)?JSON.parse(fs.readFileSync(metaPath,'utf8')):{};
const results=[],warnings=[];
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(item=>{const f=path.join(dir,item.name);return item.isDirectory()?walk(f):[f];});}
for(const project of outline.projects)for(const task of project.tasks)for(const[folder,phase]of Object.entries(phaseDirs)){
 const dir=path.join(base,String(project.no).padStart(2,'0'),task.no,folder);fs.mkdirSync(dir,{recursive:true});
 for(const file of walk(dir)){
  const ext=path.extname(file).toLowerCase(),type=types[ext];if(!type)continue;
  // HTML旁边的“xxx_files”或“xxx.assets”属于配套素材，不单独列成课程资料。
  if(path.relative(dir,file).split(path.sep).slice(0,-1).some(x=>/_files$|\.assets$|^assets$/i.test(x)))continue;
  const rel=path.relative(root,file).split(path.sep).join('/');const override=metadata[rel]||{};
  const stat=fs.statSync(file),mb=stat.size/1048576,size=mb>=1?mb.toFixed(1)+' MB':Math.max(1,Math.round(stat.size/1024))+' KB';
  const preview=override.previewFile||'';
  if(preview&&(!path.resolve(root,preview).startsWith(root+path.sep)||!fs.existsSync(path.resolve(root,preview))))throw Error('预览文件必须存在于网站文件夹内：'+preview);
  const encode=(f)=>'./'+f.replace(/^\.\//,'').split('/').map(encodeURIComponent).join('/');
  results.push({key:crypto.createHash('sha1').update(rel).digest('hex').slice(0,16),taskCode:task.no,type:type,phase:phase==='instruction'?(override.phase || (type==='ppt'?'courseware':type==='video'?'microvideo':'other')):phase,src:encode(rel),title:override.title||path.basename(file,ext),metaLabel:override.metaLabel||size,dateLabel:override.dateLabel||stat.mtime.toISOString().slice(0,10),summary:override.summary||'',kkUrl:preview?encode(preview):'',previewType:override.previewType||(preview&&/\.pdf$/i.test(preview)?'pdf':preview?'html':''),previewSrc:preview?encode(preview):'',originalName:path.basename(file)});
 }
}
results.sort((a,b)=>a.taskCode.localeCompare(b.taskCode,undefined,{numeric:true})||a.title.localeCompare(b.title,'zh-CN'));
const js='// 自动生成。新增文件后运行“同步课程资源.cmd”。\nwindow.COURSE_RESOURCE_FILES = '+JSON.stringify(results,null,2)+';\n';
fs.writeFileSync(path.join(root,'data/course-resources.js'),js,'utf8');
fs.writeFileSync(path.join(root,'data/course-resources.json'),JSON.stringify(results,null,2)+'\n','utf8');
console.log('同步完成：'+outline.projects.length+'个项目，'+outline.projects.reduce((s,p)=>s+p.tasks.length,0)+'个任务，'+results.length+'份资料。');
if(!results.length)console.log('已创建全部资料目录。放入文件后再次运行即可。');
