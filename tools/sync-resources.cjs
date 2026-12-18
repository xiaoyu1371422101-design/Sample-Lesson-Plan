/* 以 index.html 为准，同步各栏目顶部的视频、课程信息和动态图。 */
const fs = require('fs');
const path = require('path');

const pages = ['课程图谱.html', '岗位能力图谱.html', '思政素养.html', '学习路径.html', '课程资源.html', '教学资源.html', '教学评价.html'];

function heroRange(html) {
  const start = html.indexOf('<div class="hero-body ');
  const end = html.indexOf('</header>', start);
  if (start < 0 || end < 0) throw Error('找不到首页顶部区域');
  return { start, end };
}

function syncHomeHeaders(siteRoot) {
  const home = fs.readFileSync(path.join(siteRoot, 'index.html'), 'utf8');
  const range = heroRange(home);
  const shared = home.slice(range.start, range.end);
  if (!shared.includes('course-intro.mp4') || !shared.includes('data-course-banner')) {
    throw Error('首页必须包含课程介绍视频和动态图后才能同步');
  }
  const styles = [...home.matchAll(/<link\b[^>]*href="\.\/resources\/(?:home-layout\.fixed\.css|banner\/[^"?]+\.css)[^"]*"[^>]*>/g)].map(match => match[0]);
  const scripts = [...home.matchAll(/<script\b[^>]*src="\.\/resources\/banner\/[^"]+"[^>]*><\/script>/g)].map(match => match[0]);
  if (styles.length < 2 || scripts.length < 2) throw Error('首页缺少动态图样式或脚本');
  for (const page of pages) {
    const file = path.join(siteRoot, page);
    let html = fs.readFileSync(file, 'utf8');
    const target = heroRange(html);
    html = html.slice(0, target.start) + shared + html.slice(target.end);
    html = html.replace(/<link\b[^>]*href="\.\/resources\/(?:home-layout\.fixed\.css|banner\/[^"?]+\.css)[^"]*"[^>]*>/g, '');
    html = html.replace(/<script\b[^>]*src="\.\/resources\/banner\/[^"]+"[^>]*><\/script>/g, '');
    html = html.replace('</head>', styles.join('') + '</head>');
    html = html.replace('</body>', scripts.join('') + '</body>');
    fs.writeFileSync(file, html, 'utf8');
  }
  console.log('已同步首页和 ' + pages.length + ' 个栏目页的视频与动态图。');
}

if (require.main === module) syncHomeHeaders(path.resolve(__dirname, '../site'));
module.exports = { syncHomeHeaders, pages };
