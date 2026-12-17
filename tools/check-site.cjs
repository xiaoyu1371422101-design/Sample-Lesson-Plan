const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'../site');
const outline=JSON.parse(fs.readFileSync(path.join(root,'data/course-outline.json'),'utf8'));
const resources=JSON.parse(fs.readFileSync(path.join(root,'data/course-resources.json'),'utf8'));
const tasks=new Set(outline.projects.flatMap(p=>p.tasks.map(t=>t.no)));
let errors=[];
for(const task of tasks)if(!fs.existsSync(path.join(root,'任务_'+task+'.html')))errors.push('任务页面不存在：'+task);
for(const r of resources){
 if(!tasks.has(r.taskCode))errors.push('资源任务编号不存在：'+r.taskCode);
 for(const ref of [r.src,r.previewSrc].filter(Boolean)){
  const file=path.resolve(root,decodeURIComponent(ref.replace(/^\.\//,'')));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file))errors.push('资源链接不存在：'+ref);
 }
}
for(const file of fs.readdirSync(root).filter(f=>f.endsWith('.html'))){
 const html=fs.readFileSync(path.join(root,file),'utf8');
 for(const m of html.matchAll(/(?:href|src)=["'](\.\/[^"']+)["']/g)){
  const ref=m[1].split(/[?#]/)[0];let target;try{target=path.resolve(root,decodeURIComponent(ref));}catch{errors.push('链接编码错误：'+file+' '+ref);continue;}
  if(!fs.existsSync(target))errors.push('页面链接不存在：'+file+' → '+ref);
 }
}
function inspect(dir){for(const item of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,item.name);if(item.isDirectory()){inspect(file);continue;}const stat=fs.statSync(file);if(stat.size>=100*1024*1024)errors.push('文件达到100MiB，无法通过普通Git推送：'+path.relative(root,file));if(/\.(mp4|webm|ogg|m4v)$/i.test(item.name)&&stat.size<1024)errors.push('视频文件疑似空文件（小于1KB）：'+path.relative(root,file));}}
inspect(root);
if(errors.length){console.error(errors.join('\n'));process.exit(1);}
console.log('检查通过：'+outline.projects.length+'个项目、'+tasks.size+'个任务、'+resources.length+'份资料，页面与资源链接完整。');
