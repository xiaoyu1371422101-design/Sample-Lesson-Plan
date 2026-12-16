/* 抵消电脑浏览器页面缩放，页面排布及视觉尺寸维持在100%时的状态。 */
(function(){
  'use strict';
  var levels=[0.25,0.33,0.5,0.67,0.75,0.8,0.9,1,1.1,1.25,1.5,1.75,2,2.5,3,4,5];
  var ratio=window.devicePixelRatio||1;
  var approx=window.outerWidth&&window.innerWidth ? window.outerWidth/window.innerWidth : 1;
  var zoom=levels.reduce(function(best,item){return Math.abs(item-approx)<Math.abs(best-approx)?item:best;},1);
  if(Math.abs(zoom-approx)>0.12)zoom=1;
  var systemRatio=ratio/zoom;
  // 同一显示器跨页面保持校准，刷新时仍抵消当前缩放。
  var key='course-display-scale-v1';
  try{
    var saved=JSON.parse(sessionStorage.getItem(key)||'null');
    if(saved&&saved.screenWidth===screen.width&&saved.screenHeight===screen.height)systemRatio=saved.ratio;
    else sessionStorage.setItem(key,JSON.stringify({ratio:systemRatio,screenWidth:screen.width,screenHeight:screen.height}));
  }catch(_){}
  var previous=0;
  function apply(){
    var factor=systemRatio/(window.devicePixelRatio||1);
    if(Math.abs(factor-previous)<0.00001)return;
    document.documentElement.style.zoom=String(factor);
    document.documentElement.style.setProperty('--display-compensation',String(factor));
    previous=factor;
    window.dispatchEvent(new CustomEvent('course-display-change'));
  }
  apply();
  window.addEventListener('resize',apply);
  if(window.visualViewport)visualViewport.addEventListener('resize',apply);
  var query;
  function watch(){
    if(query)query.removeEventListener('change',changed);
    query=matchMedia('(resolution: '+(window.devicePixelRatio||1)+'dppx)');
    query.addEventListener('change',changed);
  }
  function changed(){apply();watch();}
  watch();
})();
