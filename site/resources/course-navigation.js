(function () {
  'use strict';
  var ids = ['course-graph', 'role-capability', 'civics-materials', 'learning-path', 'course-resources', 'assessment'];
  var panels = Array.from(document.querySelectorAll('.lv4-panel[data-panel]'));
  if (!panels.length) return;
  var tabs = Array.from(document.querySelectorAll('.lv4-tab[data-tab]'));
  var current = null;
  var scrollFrame = null;

  function normalized(id) {
    return id === 'teaching-resources' ? 'course-resources' : id;
  }

  function selectionFromUrl() {
    var url = new URL(location.href);
    var tab = normalized(url.searchParams.get('tab') || url.hash.replace(/^#section-/, ''));
    if (ids.indexOf(tab) >= 0) return { tab: tab, overview: false };
    return { tab: 'course-graph', overview: true };
  }

  function activate(selection) {
    current = selection;
    panels.forEach(function (panel) {
      var on = panel.dataset.panel === selection.tab;
      panel.hidden = !on;
      if (on) {
        var mount = panel.querySelector('.atlas-mount:not([data-mounted])');
        if (mount) {
          mount.dataset.mounted = '1';
          var app = document.createElement('course-atlas-app');
          app.setAttribute('view', mount.dataset.atlasView);
          mount.appendChild(app);
        }
      }
    });
    tabs.forEach(function (tab) {
      var on = tab.dataset.tab === selection.tab;
      tab.classList.toggle('is-active', on);
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
    });
    document.querySelectorAll('.nav-link').forEach(function (link) {
      var on = selection.overview ? link.hasAttribute('data-overview-link') : link.dataset.tabLink === selection.tab;
      link.classList.toggle('is-current', on);
      if (on) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    // 图谱只挂载一次，重新显示时更新可用尺寸。
    window.dispatchEvent(new Event('resize'));
  }

  function locate() {
    var bar = document.querySelector('.lv4-tabs');
    if (!bar) return;
    if (scrollFrame !== null) window.cancelAnimationFrame(scrollFrame);
    bar.scrollIntoView({ block: 'start', behavior: 'instant' });
    // 等新栏目完成一帧布局，再校正一次定位，避免图谱挂载影响滚动位置。
    scrollFrame = window.requestAnimationFrame(function () {
      scrollFrame = null;
      if (current && !current.overview) bar.scrollIntoView({ block: 'start', behavior: 'instant' });
    });
  }

  function select(selection, scrollToPanel) {
    if (scrollFrame !== null) {
      window.cancelAnimationFrame(scrollFrame);
      scrollFrame = null;
    }
    var url = new URL(location.href);
    if (selection.overview) {
      url.searchParams.delete('tab');
      url.hash = '';
    } else {
      url.searchParams.set('tab', selection.tab);
      url.hash = 'section-' + selection.tab;
    }
    if (url.href !== location.href) {
      history.pushState({ courseTab: selection.tab, overview: selection.overview }, '', url);
    }
    activate(selection);
    if (selection.overview) window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    else if (scrollToPanel) locate();
  }

  document.addEventListener('click', function (event) {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    var control = event.target.closest('[data-overview-link], [data-tab-link], .lv4-tab[data-tab]');
    if (!control) return;
    if (control.hasAttribute('data-overview-link')) {
      event.preventDefault();
      select({ tab: 'course-graph', overview: true }, false);
      return;
    }
    var tab = normalized(control.dataset.tabLink || control.dataset.tab);
    if (ids.indexOf(tab) < 0) return;
    event.preventDefault();
    select({ tab: tab, overview: false }, true);
  });

  tabs.forEach(function (tab, index) {
    tab.addEventListener('keydown', function (event) {
      var next = event.key === 'ArrowRight' ? (index + 1) % tabs.length : event.key === 'ArrowLeft' ? (index + tabs.length - 1) % tabs.length : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : -1;
      if (next >= 0) {
        event.preventDefault();
        tabs[next].focus();
      }
      if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        select({ tab: tab.dataset.tab, overview: false }, true);
      }
    });
  });

  function restoreSelection() {
    var selection = selectionFromUrl();
    if (!current || current.tab !== selection.tab || current.overview !== selection.overview) activate(selection);
  }
  window.addEventListener('popstate', restoreSelection);
  window.addEventListener('hashchange', restoreSelection);
  activate(selectionFromUrl());
  if (current.overview) window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  else {
    locate();
    window.addEventListener('load', function () {
      if (!current.overview) locate();
    }, { once: true });
  }
})();
