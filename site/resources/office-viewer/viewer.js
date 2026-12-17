(function(){
 'use strict';
 var params=new URLSearchParams(location.search),raw=params.get('src'),type=params.get('type'),title=params.get('title')||'课程资料';
 var root=document.getElementById('document'),viewport=document.getElementById('viewport'),status=document.getElementById('viewer-status'),state=document.getElementById('file-state');
 var controller=new AbortController(),viewer=null,workbook=null,shownRows=200;
 document.title=title+' · 原文件预览';document.body.dataset.format=type||'';
 var labels={ppt:'PPTX原文件预览',word:'Word原文件预览',excel:'Excel原文件预览'};document.getElementById('format-label').textContent=labels[type]||'原文件预览';
 function message(heading,text){status.hidden=false;document.getElementById('status-title').textContent=heading;document.getElementById('status-message').textContent=text;}
 function notify(kind,text){try{parent.postMessage({kind:'course-office-preview',state:kind,message:text||''},location.origin);}catch(_){}}
 function ready(){status.hidden=true;state.textContent='原文件已载入';document.body.dataset.previewReady='true';notify('ready');}
 function script(src){return new Promise(function(resolve,reject){var s=document.createElement('script');s.src=src;s.onload=resolve;s.onerror=function(){reject(Error('预览组件加载失败，请刷新页面重试。'));};document.head.appendChild(s);});}
 async function bytes(url){
  var response=await fetch(url,{signal:controller.signal});if(!response.ok)throw Error('资料加载失败（'+response.status+'），请确认文件已发布。');
  var length=Number(response.headers.get('content-length')||0),reader=response.body&&response.body.getReader();if(!reader)return response.arrayBuffer();
  var chunks=[],received=0;
  while(true){var part=await reader.read();if(part.done)break;chunks.push(part.value);received+=part.value.length;message('正在加载原文件',length?'已加载 '+Math.min(100,Math.round(received/length*100))+'% · '+(received/1048576).toFixed(1)+' MB':'已加载 '+(received/1048576).toFixed(1)+' MB');}
  var result=new Uint8Array(received),offset=0;chunks.forEach(function(chunk){result.set(chunk,offset);offset+=chunk.length;});
  if(received<100)throw Error('该资料不是完整的Office文件，请联系课程负责人重新上传。');
  if(new TextDecoder().decode(result.slice(0,180)).startsWith('version https://git-lfs.github.com/spec/v1'))throw Error('该资料尚未以真实文件发布，请联系课程负责人。');
  return result.buffer;
 }
 function updatePages(){if(!viewer)return;document.getElementById('page-count').textContent=(viewer.currentSlideIndex+1)+' / '+viewer.slideCount;document.getElementById('prev-page').disabled=viewer.currentSlideIndex<=0;document.getElementById('next-page').disabled=viewer.currentSlideIndex>=viewer.slideCount-1;}
 async function showPpt(buffer){
  if(!/\.pptx$/i.test(new URL(raw,location.href).pathname))throw Error('此浏览器阅读器支持PPTX格式。旧版PPT请下载查看，或另提供PPTX原文件。');
  message('正在解析PPTX','正在直接读取幻灯片与图片，大课件解析可能需要稍等。');
  var library=await import('./vendor/pptx-renderer.mjs');
  viewer=await library.PptxViewer.open(buffer,root,{renderMode:'slide',lazySlides:true,lazyMedia:true,fitMode:'contain',pdfjs:false,onSlideChange:updatePages});
  document.getElementById('ppt-controls').hidden=false;updatePages();
  document.getElementById('prev-page').onclick=async function(){if(viewer.currentSlideIndex>0){await viewer.goToSlide(viewer.currentSlideIndex-1,{behavior:'instant'});updatePages();}};
  document.getElementById('next-page').onclick=async function(){if(viewer.currentSlideIndex<viewer.slideCount-1){await viewer.goToSlide(viewer.currentSlideIndex+1,{behavior:'instant'});updatePages();}};
  window.addEventListener('keydown',function(event){if(event.key==='ArrowLeft')document.getElementById('prev-page').click();if(event.key==='ArrowRight')document.getElementById('next-page').click();});
  ready();
 }
 async function showWord(buffer){
  if(!/\.docx$/i.test(new URL(raw,location.href).pathname))throw Error('此浏览器阅读器支持DOCX格式。旧版DOC请下载查看，或另提供DOCX原文件。');
  message('正在解析Word','直接读取文档内容、图片与表格。');await script('./vendor/jszip.min.js');await script('./vendor/docx-preview.min.js');
  await window.docx.renderAsync(buffer,root,null,{inWrapper:true,breakPages:true,ignoreLastRenderedPageBreak:true,renderHeaders:true,renderFooters:true,renderFootnotes:true,renderEndnotes:true,useBase64URL:false});ready();
 }
 function table(){
  var name=document.getElementById('sheet-select').value,sheet=workbook.Sheets[name],range=window.XLSX.utils.decode_range(sheet['!ref']||'A1'),last=Math.min(range.e.r,range.s.r+shownRows-1),endColumn=Math.min(range.e.c,range.s.c+199);
  root.replaceChildren();var grid=document.createElement('table');grid.className='sheet-grid';var head=document.createElement('thead'),hr=document.createElement('tr');hr.appendChild(document.createElement('th'));
  for(var c=range.s.c;c<=endColumn;c++){var th=document.createElement('th');th.textContent=window.XLSX.utils.encode_col(c);hr.appendChild(th);}head.appendChild(hr);grid.appendChild(head);
  var body=document.createElement('tbody'),merges=sheet['!merges']||[];
  for(var r=range.s.r;r<=last;r++){var row=document.createElement('tr'),index=document.createElement('th');index.textContent=r+1;row.appendChild(index);
   for(var col=range.s.c;col<=endColumn;col++){
    var merge=merges.find(function(m){return r>=m.s.r&&r<=m.e.r&&col>=m.s.c&&col<=m.e.c;});
    if(merge&&(r!==merge.s.r||col!==merge.s.c))continue;
    var cell=document.createElement('td'),value=sheet[window.XLSX.utils.encode_cell({r:r,c:col})];
    cell.textContent=value?window.XLSX.utils.format_cell(value):'';
    if(merge){cell.rowSpan=Math.min(merge.e.r,last)-r+1;cell.colSpan=Math.min(merge.e.c,endColumn)-col+1;}
    row.appendChild(cell);
   }body.appendChild(row);
  }
  grid.appendChild(body);root.appendChild(grid);document.getElementById('row-state').textContent='工作表：'+name+' · 已显示 '+(last-range.s.r+1)+' / '+(range.e.r-range.s.r+1)+' 行'+(endColumn<range.e.c?' · 当前显示前200列':'');
  document.getElementById('more-rows').hidden=last>=range.e.r;
 }
 async function showExcel(buffer){
  message('正在解析Excel','直接读取工作表与单元格内容。');await script('./vendor/xlsx.full.min.js');workbook=window.XLSX.read(buffer,{type:'array',cellDates:true,cellNF:true,cellText:true});
  var select=document.getElementById('sheet-select');workbook.SheetNames.forEach(function(name){var option=document.createElement('option');option.value=option.textContent=name;select.appendChild(option);});
  select.onchange=function(){shownRows=200;viewport.scrollTop=0;table();};document.getElementById('more-rows').onclick=function(){shownRows+=200;table();};
  document.getElementById('sheet-controls').hidden=false;document.getElementById('sheet-footer').hidden=false;table();ready();
 }
 async function load(){
  try{if(!raw)throw Error('没有指定资料文件。');var url=new URL(raw,location.href);if(!/^https?:$/.test(url.protocol)||url.origin!==location.origin)throw Error('请通过课程网站或本地预览服务打开站内资料。');
   var buffer=await bytes(url.href);if(type==='ppt')await showPpt(buffer);else if(type==='word')await showWord(buffer);else if(type==='excel')await showExcel(buffer);else throw Error('该格式请下载原文件查看。');
  }catch(error){if(error.name==='AbortError')return;document.body.classList.add('has-error');message('暂时无法预览',error.message||'请重试，或下载原文件查看。');document.getElementById('retry-button').hidden=false;notify('error',error.message);}
 }
 document.getElementById('retry-button').onclick=function(){location.reload();};
 window.addEventListener('keydown',function(event){if(event.key==='Escape'){event.preventDefault();notify('close');}});
 window.addEventListener('pagehide',function(){controller.abort();if(viewer)viewer.destroy();});
 load();
})();
