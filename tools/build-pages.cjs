const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const root=path.resolve(__dirname,'..'),source=path.join(root,'site'),dest=path.join(root,'_site');
execFileSync(process.execPath,[path.join(__dirname,'sync-home-header.cjs')],{stdio:'inherit'});
execFileSync(process.execPath,[path.join(__dirname,'sync-resources.cjs')],{stdio:'inherit'});
execFileSync(process.execPath,[path.join(__dirname,'check-site.cjs')],{stdio:'inherit'});
// 发布目录始终为仓库内固定路径，避免旧资源在重新构建后残留。
if(dest!==path.join(root,'_site')||!dest.startsWith(root+path.sep))throw Error('发布目录不正确');
if(fs.existsSync(dest))fs.rmSync(dest,{recursive:true,force:true});
fs.cpSync(source,dest,{recursive:true,filter(file){const rel=path.relative(source,file).split(path.sep).join('/');return !rel.endsWith('.gitkeep')&&!rel.endsWith('.txt');}});
fs.writeFileSync(path.join(dest,'.nojekyll'),'');
console.log('已生成_site，可用于GitHub Pages发布。');
