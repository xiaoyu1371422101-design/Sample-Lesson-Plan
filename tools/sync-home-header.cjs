/* 所有栏目使用 index.html 切换显示，旧栏目网址保留兼容入口。 */
const fs = require('fs');
const path = require('path');
const routes = {
  '课程图谱.html': 'course-graph',
  '岗位能力图谱.html': 'role-capability',
  '思政素养.html': 'civics-materials',
  '学习路径.html': 'learning-path',
  '课程资源.html': 'course-resources',
  '教学资源.html': 'course-resources',
  '教学评价.html': 'assessment',
};
function syncHomeHeaders(siteRoot) {
  const home = fs.readFileSync(path.join(siteRoot, 'index.html'), 'utf8');
  for (const tab of new Set(Object.values(routes))) {
    if (!home.includes('data-panel="' + tab + '"')) throw Error('首页缺少栏目：' + tab);
  }
  if (!home.includes('course-intro.mp4') || !home.includes('data-course-banner')) throw Error('首页缺少课程介绍视频或动态图');
  for (const [name, tab] of Object.entries(routes)) {
    const target = './index.html?tab=' + tab + '#section-' + tab;
    const redirect = '<!doctype html>\n<html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + name.replace('.html', '') + ' · AI+新媒体运营</title><link rel="canonical" href="' + target + '"><meta http-equiv="refresh" content="0;url=' + target + '"><script>(function(){var url=new URL("./index.html",location.href);url.search=location.search;if(!url.searchParams.has("tab"))url.searchParams.set("tab",' + JSON.stringify(tab) + ');url.hash=location.hash||"section-"+url.searchParams.get("tab");location.replace(url.href);})();</script></head><body><p>正在打开课程栏目……<a href="' + target + '">点击进入</a></p></body></html>\n';
    fs.writeFileSync(path.join(siteRoot, name), redirect, 'utf8');
  }
  console.log('已生成 7 个栏目兼容入口，顶部和栏目内容统一使用 index.html。');
}
if (require.main === module) syncHomeHeaders(path.resolve(__dirname, '../site'));
module.exports = { syncHomeHeaders, pages: Object.keys(routes) };
