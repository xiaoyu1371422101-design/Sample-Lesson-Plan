(function(){
 'use strict';
 var host=document.querySelector('[data-course-banner]');if(!host||!window.gsap)return;
 var gsap=window.gsap,svg=host.querySelector('svg');
 var settings={job:{origin:[304,1024],delay:0,float:16},conversion:{origin:[897,851],delay:.5,float:14},teaching:{origin:[934,515],delay:1,float:18},evaluation:{origin:[845,237],delay:1.5,float:15}};
 var fine=matchMedia('(hover: hover) and (pointer: fine)'),touchTimers={},animations=[];
 // 平台与图标分层；悬停层只保留图标和文字，不放大底座。
 Object.keys(settings).forEach(function(id){
  var group=host.querySelector('[data-node="'+id+'"]'),hover=group.querySelector('.node-hover');
  var hit=host.querySelector('[data-hotspot="'+id+'"]'),o=settings[id].origin.join(' ');
  gsap.set(group.querySelector('.node-breath'),{svgOrigin:o});gsap.set(hover,{svgOrigin:o});
  animations.push(gsap.to(group.querySelector('.node-breath'),{scale:1.006,duration:2,ease:'sine.inOut',repeat:-1,yoyo:true,delay:settings[id].delay}));
  // 图标与文字独立浮动，热区保持稳定，悬停放大使用独立内层。
  var floating=gsap.fromTo(group.querySelector('.node-float'),{y:-settings[id].float},{y:settings[id].float,duration:2,ease:'sine.inOut',repeat:-1,yoyo:true});
  floating.totalTime(settings[id].delay).play();animations.push(floating);
  function setActive(on){
   hit.setAttribute('aria-pressed',String(on));host.dataset.currentNode=on?id:host.dataset.currentNode===id?'':host.dataset.currentNode;
   gsap.to(hover,{scale:on?1.1:1,duration:.3,ease:'power2.out',overwrite:'auto'});
   gsap.to(group.querySelector('.node-glow'),{opacity:on?.5:0,duration:.3,ease:'power2.out',overwrite:'auto'});
  }
  hit.addEventListener('pointerenter',function(){if(fine.matches)setActive(true);});
  hit.addEventListener('pointerleave',function(){if(fine.matches&&document.activeElement!==hit)setActive(false);});
  hit.addEventListener('focus',function(){setActive(true);});hit.addEventListener('blur',function(){setActive(false);});
  hit.addEventListener('click',function(){if(!fine.matches){clearTimeout(touchTimers[id]);setActive(true);touchTimers[id]=setTimeout(function(){setActive(false);},1500);}});
  hit.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();setActive(true);clearTimeout(touchTimers[id]);touchTimers[id]=setTimeout(function(){setActive(false);},1500);}});
 });
 var brain=host.querySelector('.banner-brain-light');
 animations.push(gsap.fromTo(host.querySelector('.banner-brain-float'),{y:-12},{y:12,duration:2.8,ease:'sine.inOut',repeat:-1,yoyo:true}));
 animations.push(gsap.fromTo(host.querySelector('.banner-ai-float'),{y:9},{y:-9,duration:2.5,ease:'sine.inOut',repeat:-1,yoyo:true}));
 animations.push(gsap.to(brain,{opacity:.45,duration:1.5,ease:'sine.inOut',repeat:-1,yoyo:true}));
 host.querySelectorAll('.brain-spark').forEach(function(spark,i){animations.push(gsap.fromTo(spark,{opacity:.2},{opacity:.85,duration:1.5,ease:'sine.inOut',repeat:-1,yoyo:true,delay:i*.11}));});
 var route=host.querySelector('#banner-flow-route'),length=route.getTotalLength(),phase={t:0};
 var dots=[].slice.call(host.querySelectorAll('[data-flow-dot]')),glow=host.querySelector('.flow-head-glow');
 function flow(){dots.forEach(function(dot,i){var at=(phase.t-i*.0045+1)%1,p=route.getPointAtLength(at*length);dot.setAttribute('cx',p.x.toFixed(2));dot.setAttribute('cy',p.y.toFixed(2));if(i===0){glow.setAttribute('cx',p.x.toFixed(2));glow.setAttribute('cy',p.y.toFixed(2));}});}
 flow();animations.push(gsap.to(phase,{t:1,duration:10,ease:'none',repeat:-1,onUpdate:flow}));
 host.dataset.animationReady='true';
 window.__COURSE_BANNER_DEMO__={host:host,animations:animations,settings:settings,flowPhase:phase};
 document.addEventListener('visibilitychange',function(){animations.forEach(function(animation){document.hidden?animation.pause():animation.resume();});});
})();
