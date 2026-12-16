/*
 * Course Atlas framework-agnostic core.
 *
 * The whole page is rendered by this file. Vue 3 / React only host the
 * <course-atlas-app> custom element; they do not own the graph state.
 * 课程图谱由 AntV G6 v5 渲染(径向 compactBox 树布局,内置拖拽/缩放/展开收起);
 * 能力图谱为 DOM 五列 + SVG 贝塞尔连线。
 */
(function () {
  'use strict';

  var COURSE = window.COURSE_DATA;
  var ABILITY = window.ABILITY_DATA;
  var THEMES = window.ATLAS_THEMES || {};
  var ICONS = {
    search: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="7" cy="7" r="4.6"></circle><path d="m10.5 10.5 3 3" stroke-linecap="round"></path></svg>',
    plus: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M8 3v10M3 8h10"></path></svg>',
    minus: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M3 8h10"></path></svg>',
    fit: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6V3h3M10 3h3v3M13 10v3h-3M6 13H3v-3"></path><circle cx="8" cy="8" r="1.5"></circle></svg>',
    refresh: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M13 7a5 5 0 1 0-1.2 4.4"></path><path d="M13 3v4H9"></path></svg>',
    full: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3H3v3M10 3h3v3M13 10v3h-3M6 13H3v-3"></path></svg>',
    collapse: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3H3v3M10 3h3v3M13 10v3h-3M6 13H3v-3"></path><path d="m6 6 4 4M10 6l-4 4"></path></svg>',
    shuffle: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 5h2.2c3.7 0 3.1 6 6.8 6h2"></path><path d="M11 8.5 13.5 11 11 13.5"></path><path d="M2.5 11h2.2c1 0 1.8-.5 2.5-1.3"></path><path d="M11 2.5 13.5 5 11 7.5"></path></svg>'
  };

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function find(list, id) {
    return list.filter(function (item) { return item.id === id; })[0] || null;
  }

  function themeColor(value, fallback) {
    return value || fallback;
  }

  function themeVars(theme) {
    var c = theme.course || {};
    var cats = c.categories || {};
    var ability = theme.ability || {};
    var cols = ability.columns || [];
    var vars = {
      '--primary': theme.primary,
      '--primary-deep': theme.primaryDeep,
      '--primary-light': theme.primaryLight,
      '--primary-soft': theme.primarySoft,
      '--bg': theme.bg,
      '--ink': theme.ink,
      '--ink-soft': theme.inkSoft,
      '--muted': theme.muted,
      '--line': theme.line,
      '--line-strong': theme.lineStrong,
      '--card': theme.card,
      '--accent': theme.accent,
      '--success': theme.success,
      '--hero-to': theme.heroTo,
      '--hero-glow': theme.heroGlow,
      '--graph-bg': theme.graphBg,
      '--graph-glow': theme.graphGlow,
      '--graph-ring': theme.graphRing,
      '--graph-grid': theme.graphGrid,
      '--ability-bg': theme.abilityBg,
      '--ability-glow': theme.abilityGlow,
      '--ability-warm': theme.abilityWarm,
      '--pill-bg': theme.pillBg,
      '--pill-hover': theme.pillHover,
      '--edge-root': c.edges && c.edges.root,
      '--edge-soft': c.edges && c.edges.soft,
      '--edge-tool': c.edges && c.edges.tool,
      '--edge-sequence': c.edges && c.edges.sequence
    };
    ['course', 'level1', 'level2', 'level3'].forEach(function (key) {
      var cat = cats[key] || {};
      vars['--node-' + key] = cat.color;
      vars['--node-' + key + '-light'] = cat.light;
      vars['--node-' + key + '-shadow'] = cat.shadow;
    });
    for (var i = 0; i < 5; i += 1) {
      var column = cols[i] || {};
      vars['--ability-col-' + (i + 1)] = column.color;
      vars['--ability-soft-' + (i + 1)] = column.soft;
    }
    return vars;
  }

  function legendTone(theme, item) {
    var c = theme.course || {};
    if (item.type === 'cat') {
      var key = {
        '课程': 'course',
        '一级节点': 'level1',
        '二级节点': 'level2',
        '三级节点': 'level3'
      }[item.category];
      return ((c.categories || {})[key] || {}).color || item.color;
    }
    if (item.type === 'tag') {
      return (c.tags || {})[item.tag] || item.color || theme.accent;
    }
    var edgeKey = item.lineId === '先后' ? 'sequence' : item.lineId === '包含' ? 'root' : null;
    return edgeKey ? (c.edges || {})[edgeKey] : (item.color || theme.accent);
  }

  function normalizeEventDetail(detail) {
    return Array.isArray(detail) ? detail : [detail];
  }

  class CourseAtlasApp extends HTMLElement {
    constructor() {
      super();
      this._tab = (window.location.hash || '').replace('#', '') === 'ability' ? 'ability' : 'course';
      this._view = '';
      this._themeName = window.ATLAS_THEME_NAME || 'purple';
      this._theme = THEMES[this._themeName] || window.ATLAS_THEME || {};
      this._stack = this.getAttribute('stack-label') || 'Vanilla JS';
      this._cleanup = [];
      this._courseState = null;
      this._abilityState = null;
      this._mounted = false;
    }

    connectedCallback() {
      if (this._mounted) return;
      this._mounted = true;
      this._stack = this.getAttribute('stack-label') || this._stack || 'Vanilla JS';
      this._view = this.getAttribute('view') || this._view || '';
      if (!COURSE || !ABILITY) {
        this.innerHTML = '<div class="page"><h1>数据加载失败</h1><p>请确认 data/course-data.js 与 data/ability-data.js 已加载。</p></div>';
        return;
      }
      this._render();
    }

    disconnectedCallback() {
      this._destroyGraphs();
    }

    setTheme(name) {
      if (!THEMES[name] || name === this._themeName) return;
      this._themeName = name;
      this._theme = THEMES[name];
      window.ATLAS_THEME_NAME = name;
      window.ATLAS_THEME = this._theme;
      try { window.localStorage.setItem('atlas-theme', name); } catch (e) {}
      this._render();
    }

    setTab(tab) {
      if (tab !== 'course' && tab !== 'ability') return;
      if (tab === this._tab) return;
      this._tab = tab;
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', '#' + tab);
      }
      this._renderGraphs();
      this._syncTabs();
      var section = this.querySelector('.graph-section');
      if (section) window.scrollTo({ top: section.offsetTop - 18, behavior: 'smooth' });
    }

    _applyThemeVars() {
      var vars = themeVars(this._theme);
      var root = document.documentElement;
      Object.keys(vars).forEach(function (key) {
        if (vars[key]) {
          root.style.setProperty(key, vars[key]);
          this.style.setProperty(key, vars[key]);
        }
      }, this);
      root.setAttribute('data-theme', this._themeName);
      this.setAttribute('data-theme', this._themeName);
    }

    _render() {
      this._destroyGraphs();
      this._applyThemeVars();
      if (this._view === 'course' || this._view === 'ability') {
        this.innerHTML = '<div class="atlas-embed"></div>';
        var host = this.querySelector('.atlas-embed');
        if (this._view === 'ability') this._buildAbility(host);
        else this._buildCourse(host);
        return;
      }
      this.innerHTML = this._shell();
      this._bindShell();
      this._renderGraphs();
      this._syncTabs();
    }

    _destroyGraphs() {
      this._cleanup.forEach(function (fn) { try { fn(); } catch (e) {} });
      this._cleanup = [];
      this._courseState = null;
      this._abilityState = null;
    }

    _shell() {
      var course = COURSE;
      var theme = this._theme;
      var themeButtons = Object.keys(THEMES).map(function (key) {
        var preset = THEMES[key];
        var active = key === this._themeName ? ' active' : '';
        return '<button type="button" class="theme-choice' + active + '" data-theme="' + esc(key) + '" title="切换到' + esc(preset.label) + '">' +
          '<span class="theme-dot" style="background:' + esc(preset.primary) + '"></span>' +
          '<span class="theme-name">' + esc(preset.label) + '</span></button>';
      }, this).join('');
      return '' +
        '<div class="atlas-app">' +
        '<div class="ambient ambient-a"></div><div class="ambient ambient-b"></div>' +
        '<header class="topbar">' +
        '<div class="brand"><span class="brand-mark">G</span><span class="brand-name">职教图谱 <b>Lab</b></span>' +
        '<span class="brand-sep"></span><span class="brand-sub">课程知识图谱 · 交互原型</span></div>' +
        '<div class="top-actions">' +
        '<div class="theme-switcher" aria-label="切换配色"><span class="theme-switcher-label">配色</span>' + themeButtons + '</div>' +
        '<span class="demo-pill"><i></i>Mock 数据</span>' +
        '<span class="top-note">' + esc(this._stack) + ' · framework-agnostic core</span>' +
        '</div></header>' +
        '<main class="page">' +
        '<section class="course-hero"><div class="hero-copy">' +
        '<div class="eyebrow"><span class="eyebrow-dot"></span>课程知识图谱 · 可视化 Demo</div>' +
        '<h1>' + esc(course.title) + ' <span class="course-badge">国家精品</span></h1>' +
        '<p class="hero-sub">' + esc(course.subtitle) + '</p>' +
        '<div class="hero-meta"><span><i class="meta-dot"></i>' + esc(course.school) + '</span>' +
        '<span>' + esc(course.term) + '</span><span>授课：' + esc(course.teacher) + '</span>' +
        '<span class="mono">' + esc(course.code) + '</span></div></div>' +
        '<div class="hero-stat-grid">' +
        this._stat('◈', 'glyph-purple', course.stats.nodes, '图谱节点') +
        this._stat('↗', 'glyph-blue', course.stats.relations, '知识关系') +
        this._stat('✦', 'glyph-cyan', course.stats.skills, '技能点') +
        this._stat('◎', 'glyph-amber', course.stats.positions, '关联岗位') +
        '</div></section>' +
        '<section class="analytics-card"><div class="analytics-head"><div><h2>图谱数据分析</h2>' +
        '<p>以目标页面为参照的 Mock 统计，数据与下方图谱同源。</p></div><span class="soft-tag">COURSE ATLAS / 2026</span></div>' +
        '<div class="analytics-grid">' + this._analytics() + '</div></section>' +
        '<section class="graph-section"><div class="section-heading"><div><div class="section-kicker">KNOWLEDGE &amp; ABILITY ATLAS</div>' +
        '<h2>课程图谱 · 能力图谱</h2></div><div class="section-heading-right"><span class="live-dot"></span>' +
        '<span>可视化已加载</span><span class="heading-divider"></span><span>点击左侧切换视图</span></div></div>' +
        '<div class="graph-workspace"><aside class="graph-nav"><div class="graph-nav-label">图谱视图</div>' +
        '<button class="graph-tab" data-tab="course"><span class="graph-tab-icon">⌘</span><span class="graph-tab-copy"><b>课程图谱</b><small>COURSE MAP</small></span><span class="graph-tab-arrow">›</span></button>' +
        '<button class="graph-tab" data-tab="ability"><span class="graph-tab-icon">✦</span><span class="graph-tab-copy"><b>能力图谱</b><small>POSITION MAP</small></span><span class="graph-tab-arrow">›</span></button>' +
        '<div class="graph-nav-note"><span class="note-line"></span><p>课程图谱：节点关系网络<br />能力图谱：岗位能力映射</p></div>' +
        '<div class="graph-nav-foot"><span class="nav-foot-dot"></span>数据仅用于演示</div></aside>' +
        '<div class="graph-main"></div></div></section></main>' +
        '<footer class="page-footer"><span>' + esc(course.title) + ' · 课程图谱实验</span>' +
        '<span>Mock data / ' + esc(this._stack) + ' / relation-graph v3 / SVG connectors</span></footer>' +
        '</div>';
    }

    _stat(glyph, className, value, label) {
      return '<div class="hero-stat"><span class="stat-glyph ' + className + '">' + glyph + '</span>' +
        '<div><b>' + esc(value) + '</b><small>' + esc(label) + '</small></div></div>';
    }

    _analytics() {
      var course = COURSE;
      var theme = this._theme;
      var chart = (theme.course && theme.course.chart) || [];
      var breakdown = course.stats.resourcesBreakdown || [];
      var total = breakdown.reduce(function (sum, item) { return sum + item.value; }, 0) || 1;
      var start = 0;
      var parts = breakdown.map(function (item, index) {
        var end = start + (item.value / total) * 100;
        var color = chart[index] || item.color;
        var part = color + ' ' + start.toFixed(2) + '% ' + end.toFixed(2) + '%';
        start = end;
        return part;
      });
      var legendRows = breakdown.map(function (item, index) {
        return '<div class="donut-legend-row"><span class="legend-dot" style="background-color:' + esc(chart[index] || item.color) + '"></span>' +
          '<span class="donut-legend-name">' + esc(item.name) + '</span><b>' + esc(item.value) + '</b></div>';
      }).join('');
      var structure = (course.stats.structureBreakdown || []).map(function (item, index) {
        var color = chart[index] || item.color;
        return '<div class="structure-row"><span class="structure-icon" style="color:' + esc(color) + ';background-color:' + esc(color) + '18">' + esc(String(item.name).slice(0, 1)) + '</span>' +
          '<div class="structure-copy"><div><span>' + esc(item.name) + '</span><b>' + esc(item.value) + '</b></div>' +
          '<div class="structure-track"><i style="width:' + Math.max(10, item.value / 3 * 100) + '%;background-color:' + esc(color) + '"></i></div></div></div>';
      }).join('');
      var richnessItems = [
        ['知识点数', course.stats.richness.knowledgePoints], ['技能点数', course.stats.richness.skillPoints],
        ['知识关系数', course.stats.richness.knowledgeRelations], ['关联岗位数', course.stats.richness.relatedPositions],
        ['关联比赛数', course.stats.richness.relatedCompetitions], ['关联证书数', course.stats.richness.relatedCertificates],
        ['关联资源数', course.stats.richness.relatedResources], ['完成作业数', course.stats.richness.completedAssignments],
        ['完成测验数', course.stats.richness.completedQuizzes], ['完成考试数', course.stats.richness.completedExams]
      ];
      var learningItems = [
        ['学习节点次数', course.stats.learning.studyNodeCount], ['学习资源次数', course.stats.learning.studyResourceCount],
        ['完成作业次数', course.stats.learning.completedAssignments], ['完成测验次数', course.stats.learning.completedQuizzes],
        ['完成考试次数', course.stats.learning.completedExams]
      ];
      return '' +
        '<div class="analytics-block"><div class="block-kicker">资源与节点构成</div>' +
        '<div class="donut-row"><div class="donut" style="background:conic-gradient(' + parts.join(',') + ')">' +
        '<div class="donut-hole"><b>' + esc(course.stats.nodes) + '</b><span>节点</span></div></div>' +
        '<div class="donut-legend">' + legendRows + '</div></div></div>' +
        '<div class="analytics-block"><div class="block-kicker">图谱结构分布</div>' +
        '<div class="structure-list">' + structure + '</div>' +
        '<div class="structure-foot"><span>课程覆盖 ' + course.modules.length + ' 个任务 / 项目</span>' +
        '<span class="mini-bars"><i></i><i></i><i></i><i></i><i></i></span></div></div>' +
        '<div class="analytics-block richness-block"><div class="block-kicker">图谱内容丰富度</div>' +
        '<div class="richness-grid">' + richnessItems.map(function (item) {
          return '<div class="richness-item"><b>' + esc(item[1]) + '</b><span>' + esc(item[0]) + '</span></div>';
        }).join('') + '</div><div class="analytics-divider"></div>' +
        '<div class="block-kicker">图谱内容学习情况</div><div class="learning-grid">' +
        learningItems.map(function (item) {
          return '<div class="learning-item"><b>' + esc(item[1]) + '</b><span>' + esc(item[0]) + '</span></div>';
        }).join('') + '</div></div>';
    }

    _bindShell() {
      this.querySelectorAll('[data-theme]').forEach(function (button) {
        button.addEventListener('click', function () { this.setTheme(button.getAttribute('data-theme')); }.bind(this));
      }, this);
      this.querySelectorAll('[data-tab]').forEach(function (button) {
        button.addEventListener('click', function () { this.setTab(button.getAttribute('data-tab')); }.bind(this));
      }, this);
    }

    _syncTabs() {
      this.querySelectorAll('[data-tab]').forEach(function (button) {
        button.classList.toggle('active', button.getAttribute('data-tab') === this._tab);
      }, this);
    }

    _renderGraphs() {
      this._destroyGraphs();
      var host = this.querySelector('.graph-main');
      if (!host) return;
      host.innerHTML = '';
      if (this._tab === 'ability') this._buildAbility(host);
      else this._buildCourse(host);
    }

    /* ------------------------------------------------------------ course */
    _buildCourse(host) {
      var course = COURSE;
      var theme = this._theme;
      var self = this;
      host.innerHTML = '' +
        '<div class="course-graph">' +
        '<div class="graph-toolbar"><div class="toolbar-left">' +
        '<div class="expand-wrap"><button class="soft-btn" type="button" data-action="expand-menu"><span class="caret"></span> 展开节点</button>' +
        '<div class="toolbar-popover expand-popover" data-popover="expand" style="display:none">' +
        '<button type="button" data-action="expand-all"><span class="popover-check">✓</span>展开全部节点</button>' +
        '<button type="button" data-action="collapse-level3"><span class="popover-check" data-role="check-level3"></span>收起三级工具节点</button>' +
        '<button type="button" data-action="focus-root"><span class="popover-check"></span>聚焦课程根节点</button></div></div>' +
        '<span class="graph-caption"><b>' + course.stats.nodes + '</b> 节点 · <b>' + course.stats.relations + '</b> 关系</span>' +
        '<span class="search-result" data-role="search-count" style="display:none"></span></div>' +
        '<div class="toolbar-right"><label class="search-box">' + ICONS.search +
        '<input type="search" data-role="course-search" placeholder="搜索节点 / 任务 / 工具" aria-label="搜索图谱节点" />' +
        '<button class="search-clear" type="button" data-action="clear-search" aria-label="清空搜索" style="display:none">×</button></label>' +
        '<div class="style-wrap"><button class="text-btn" type="button" data-action="style-menu">' + ICONS.shuffle + '切换样式</button>' +
        '<div class="toolbar-popover style-popover" data-popover="style" style="display:none">' +
        '<button type="button" data-style="default" data-action="style-default"><span class="popover-check" data-role="check-default">✓</span>标准样式</button>' +
        '<button type="button" data-style="compact" data-action="style-compact"><span class="popover-check" data-role="check-compact"></span>简洁样式 · 弱化知识标签</button>' +
        '<button type="button" data-action="toggle-labels"><span class="popover-check" data-role="check-labels"></span>显示全部知识点标签</button></div></div></div></div>' +
        '<div class="menu-backdrop" data-role="menu-backdrop" style="display:none"></div>' +
        '<div class="legend-panel"><div class="legend-head"><span>图谱图例</span><button class="legend-collapse" type="button" data-action="collapse-legend">−</button></div>' +
        '<div class="legend-scroll">' + this._legendHtml() + '</div></div>' +
        '<div class="graph-canvas" data-role="graph-canvas"></div>' +
        '<div class="zoom-controls"><button class="zoom-btn" type="button" data-action="fullscreen" title="全屏">' + ICONS.full + '</button>' +
        '<button class="zoom-btn" type="button" data-action="zoom-in" title="放大">' + ICONS.plus + '</button>' +
        '<button class="zoom-btn" type="button" data-action="zoom-out" title="缩小">' + ICONS.minus + '</button>' +
        '<span class="zoom-value" data-role="zoom">100%</span>' +
        '<button class="zoom-btn" type="button" data-action="fit" title="适应画布">' + ICONS.fit + '</button>' +
        '<div class="zoom-divider"></div><button class="zoom-btn" type="button" data-action="reset" title="重置图谱">' + ICONS.refresh + '</button></div>' +
        '<div class="graph-hint">拖拽画布 · 滚轮缩放 · 悬停查看标签 · 点击节点查看详情</div>' +
        '<div class="node-detail" data-role="detail" style="display:none"></div>' +
        '<div class="graph-toast" data-role="toast" style="display:none"></div>' +
        '</div>';

      var root = host.querySelector('.course-graph');
      var canvas = host.querySelector('[data-role="graph-canvas"]');
      var state = {
        keyword: '', activeLegend: null, selected: null, level3Visible: true,
        styleMode: 'default', showAllLabels: false,
        graph: null, toastTimer: null, zoom: 100
      };
      this._courseState = state;

      var CATS = (theme.course && theme.course.categories) || {};
      var EDGE_COLORS = (theme.course && theme.course.edges) || {};
      function metaOf(id) { return find(COURSE.nodes, id); }
      function catOf(id) {
        var meta = metaOf(id);
        return (meta && meta.data && meta.data.category) || '';
      }

      function setToast(message) {
        var toast = root.querySelector('[data-role="toast"]');
        if (!toast) return;
        toast.textContent = message;
        toast.style.display = 'block';
        clearTimeout(state.toastTimer);
        state.toastTimer = setTimeout(function () { toast.style.display = 'none'; }, 1800);
      }

      function nodeDimmed(node) {
        if (state.keyword && node.text.toLowerCase().indexOf(state.keyword.toLowerCase()) === -1) return true;
        var legend = state.activeLegend;
        if (!legend) return false;
        if (legend.type === 'cat') return node.data.category !== legend.category;
        if (legend.type === 'tag') return (node.data.tags || []).indexOf(legend.tag) === -1;
        if (legend.type === 'line') return (node.data.relationTypes || []).indexOf(legend.lineId) === -1;
        return false;
      }

      // 与 nodeDimmed 同规则,供节点 style 函数计算淡化状态
      function styleDimmed(node) {
        return nodeDimmed(node);
      }

      function labelShown(cat) {
        if (cat === '课程' || cat === '一级节点') return true;
        if (state.styleMode === 'compact') return false;
        return !!state.showAllLabels;
      }

      function applyNodeState() {
        var graph = state.graph;
        if (!graph) return;
        var keyword = state.keyword;
        // G6 v5 的 setElementState 增量绘制在首次应用后失效,
        // 改为给节点数据打一个递增标记触发全量重绘,样式函数会重新计算淡化/选中态
        state.styleRev = (state.styleRev || 0) + 1;
        var rev = state.styleRev;
        var tweaks = [];
        COURSE.nodes.forEach(function (node) {
          if (node.data.variant === 'tool' && !state.level3Visible) return;
          tweaks.push({ id: node.id, style: { _rev: rev } });
        });
        try { graph.updateNodeData(tweaks); } catch (e) {}
        try {
          var full = graph.draw();
          if (full && full.then) full.catch(function () {});
        } catch (e) {}
        var count = root.querySelector('[data-role="search-count"]');
        if (count) {
          if (keyword) {
            var matched = COURSE.nodes.filter(function (n) {
              return n.text.toLowerCase().indexOf(keyword.toLowerCase()) > -1;
            }).length;
            count.textContent = '命中 ' + matched + ' 个节点';
            count.style.display = 'inline';
          } else {
            count.style.display = 'none';
          }
        }
        var clear = root.querySelector('[data-action="clear-search"]');
        if (clear) clear.style.display = keyword ? 'block' : 'none';
      }

      function showDetail(node) {
        state.selected = node;
        var detail = root.querySelector('[data-role="detail"]');
        if (!detail) return;
        if (!node) { detail.style.display = 'none'; applyNodeState(); return; }
        var related = [];
        COURSE.edges.forEach(function (edge) {
          if (edge.from === node.id) {
            var to = find(COURSE.nodes, edge.to);
            if (to) related.push(to.text);
          } else if (edge.to === node.id) {
            var from = find(COURSE.nodes, edge.from);
            if (from) related.push(from.text);
          }
        });
        var tags = (node.data.tags || []).map(function (tag) {
          return '<span class="detail-tag">' + esc(tag) + '</span>';
        }).join('');
        detail.innerHTML = '<div class="detail-top"><span class="detail-category">' + esc(node.data.category || '') + '</span>' +
          '<button class="detail-close" type="button" data-action="close-detail">×</button></div>' +
          '<div class="detail-title">' + esc(node.text) + '</div>' +
          '<p class="detail-desc">' + esc(node.data.description || '') + '</p>' +
          '<div class="detail-stats"><div><b>' + (node.data.connections || 0) + '</b><span>直接关联</span></div>' +
          '<div><b>' + (node.data.childrenCount || 0) + '</b><span>下级节点</span></div>' +
          '<div><b>' + (node.data.tags || []).length + '</b><span>标签</span></div></div>' +
          (tags ? '<div class="detail-tags">' + tags + '</div>' : '') +
          '<div class="detail-related">关联：<b>' + esc(related.slice(0, 4).join('、') + (related.length > 4 ? ' 等' : '')) + '</b></div>';
        detail.style.display = 'block';
        var close = detail.querySelector('[data-action="close-detail"]');
        if (close) close.addEventListener('click', function () { showDetail(null); });
        applyNodeState();
      }

      function updateZoom(value) {
        state.zoom = Math.round(value || 100);
        var label = root.querySelector('[data-role="zoom"]');
        if (label) label.textContent = state.zoom + '%';
      }

      function currentZoomPercent() {
        var graph = state.graph;
        if (!graph || !graph.getZoom) return state.zoom;
        try {
          var z = graph.getZoom();
          return Math.round(z <= 20 ? z * 100 : z);
        } catch (e) {
          return state.zoom;
        }
      }

      function coursePositions() {
        var pos = {};
        pos.root = { x: 0, y: 0 };
        var step = (Math.PI * 2) / Math.max(1, COURSE.modules.length);
        COURSE.modules.forEach(function (m, i) {
          var angle = -Math.PI / 2 + i * step;
          var mp = { x: Math.cos(angle) * 330, y: Math.sin(angle) * 214 };
          pos[m.id] = mp;
          var inner = 0, outer = 0;
          var innerCount = Math.ceil(m.children.length / 2);
          var outerCount = Math.floor(m.children.length / 2);
          m.children.forEach(function (c, ci) {
            var isInner = ci % 2 === 0;
            var k = isInner ? inner++ : outer++;
            var count = isInner ? innerCount : outerCount;
            var a2 = angle + (k - (count - 1) / 2) * (isInner ? 0.66 : 0.56);
            var r = isInner ? 128 : 214;
            pos[c.id] = { x: mp.x + Math.cos(a2) * r, y: mp.y + Math.sin(a2) * r };
          });
        });
        var siblings = {};
        COURSE.tools.forEach(function (t) {
          (siblings[t.parent] = siblings[t.parent] || []).push(t);
        });
        Object.keys(siblings).forEach(function (pid) {
          var parent = pos[pid];
          if (!parent) return;
          var base = Math.atan2(parent.y, parent.x);
          var list = siblings[pid];
          var stp = list.length > 2 ? 0.44 : 0.55;
          list.forEach(function (t, i) {
            var a = base + (i - (list.length - 1) / 2) * stp;
            pos[t.id] = { x: parent.x + Math.cos(a) * 76, y: parent.y + Math.sin(a) * 76 };
          });
        });
        if (COURSE._posOverrides) {
          Object.keys(COURSE._posOverrides).forEach(function (id) {
            pos[id] = COURSE._posOverrides[id];
          });
        }
        return pos;
      }

      function buildData() {
        var pos = coursePositions();
        var visible = {};
        var nodes = COURSE.nodes.filter(function (n) {
          if (n.data.variant === 'tool' && !state.level3Visible) return false;
          return true;
        }).map(function (n) {
          visible[n.id] = true;
          var p = pos[n.id] || { x: 0, y: 0 };
          return { id: n.id, data: {}, style: { x: p.x, y: p.y } };
        });
        var edges = COURSE.edges.filter(function (e) {
          return visible[e.from] && visible[e.to];
        }).map(function (e) {
          var edge = { source: e.from, target: e.to };
          if (e.from === 'root') edge.type = 'orbit-curve';
          return edge;
        });
        return { nodes: nodes, edges: edges };
      }

      // ---- 按 g6-radial-demo 的视觉扩展:球形节点(径向渐变+高光)与弯曲主干线 ----
      var EXT_REGISTERED = false;
      function ensureExtensions() {
        if (EXT_REGISTERED || !window.G6) return;
        class OrbNode extends G6.Circle {
          render(attributes, container) {
            if (attributes === undefined) attributes = this.parsedAttributes;
            if (container === undefined) container = this;
            super.render(attributes, container);
            var size = this.getSize(attributes);
            var r = Math.min.apply(null, size) / 2;
            this.upsert('shine', 'circle', {
              cx: -r * 0.32, cy: -r * 0.42, r: r * 0.42,
              fill: 'radial-gradient(circle, rgba(255,255,235,0.67) 0%, rgba(255,242,210,0) 100%)',
              pointerEvents: 'none', zIndex: 1
            }, container);
          }
        }
        class OrbitCurve extends G6.Cubic {
          getControlPoints(source, target) {
            var dx = target[0] - source[0], dy = target[1] - source[1];
            var length = Math.sqrt(dx * dx + dy * dy) || 1;
            var bend = Math.min(45, length * 0.17);
            var nx = -dy / length * bend, ny = dx / length * bend;
            return [
              [source[0] + dx * 0.33 + nx, source[1] + dy * 0.33 + ny],
              [source[0] + dx * 0.72 + nx, source[1] + dy * 0.72 + ny]
            ];
          }
        }
        G6.register(G6.ExtensionCategory.NODE, 'orange-orb', OrbNode);
        G6.register(G6.ExtensionCategory.EDGE, 'orbit-curve', OrbitCurve);
        EXT_REGISTERED = true;
      }

      // 视图收敛:适应画布 → 同步缩放标签与节点状态(坐标由数据 style.x/y 驱动)
      function settleGraph(graph) {
        try { graph.fitView({ padding: 30 }); } catch (e) {}
        try { updateZoom(Math.round(graph.getZoom() * 100)); } catch (e) {}
        applyNodeState();
      }

      function createGraph() {
        if (state.graph && state.graph.destroy) {
          try { state.graph.destroy(); } catch (e) {}
        }
        ensureExtensions();
        canvas.innerHTML = '';
        var container = document.createElement('div');
        container.style.cssText = 'width:100%;height:100%;position:relative;';
        canvas.appendChild(container);

        var graph = new G6.Graph({
          container: container,
          autoFit: 'view',
          autoResize: true,
          padding: 24,
          zoomRange: [0.2, 3],
          data: buildData(),
          node: {
            type: 'orange-orb',
            style: function (d) {
              var cat = catOf(d.id);
              var meta = metaOf(d.id);
              var size = cat === '课程' ? 88 : cat === '一级节点' ? 58 : cat === '二级节点' ? 46 : 36;
              var label = (meta && meta.data && (meta.data.displayText || meta.text)) || '';
              // 高亮/淡化直接由样式函数计算:G6 v5 的 setElementState 增量绘制
              // 在首次应用后会失效(切换筛选后状态卡死),改为数据驱动 + 全量重绘
              var dimmed = meta ? styleDimmed(meta) : false;
              var isSelected = !!(state.selected && state.selected.id === d.id);
              var keyword = state.keyword;
              var isFocus = !!(keyword && meta && meta.text.toLowerCase().indexOf(keyword.toLowerCase()) > -1);
              return {
                size: size,
                fill: cat === '课程'
                  ? 'radial-gradient(circle at 30% 25%, #ffb368 0%, #df590d 40%, #bb3603 100%)'
                  : 'radial-gradient(circle at 30% 25%, #ffbb79 0%, #ff791c 40%, #f66407 100%)',
                opacity: dimmed ? 0.22 : 1,
                stroke: isSelected ? '#da5d13' : '#ffdfc0',
                lineWidth: isSelected ? 3 : (cat === '课程' || cat === '一级节点' ? 5 : 3),
                shadowColor: '#f7792d55',
                shadowBlur: dimmed ? 0 : (cat === '课程' ? 28 : 15),
                shadowOffsetY: 5,
                halo: true,
                haloStroke: '#ffbe8f',
                haloLineWidth: isSelected || isFocus ? 13 : 7,
                haloStrokeOpacity: isSelected ? 0.32 : isFocus ? 0.28 : 0.16,
                iconText: cat === '课程' ? 'AI' : cat === '一级节点' ? '项' : '•',
                iconFill: '#fffdf5',
                iconFontWeight: 750,
                iconFontSize: cat === '课程' ? 26 : cat === '一级节点' ? 22 : 12,
                labelText: label,
                labelPlacement: 'bottom',
                labelOffsetY: 8,
                labelFill: '#604330',
                labelFontSize: cat === '课程' ? 17 : 14,
                labelFontWeight: cat === '课程' ? 600 : 400,
                labelOpacity: dimmed ? 0 : (isSelected || isFocus || labelShown(cat) ? 1 : 0),
                cursor: 'pointer'
              };
            },
            state: {}
          },
          edge: {
            style: function (d) {
              var isRootEdge = d.source === 'root';
              return {
                stroke: isRootEdge ? '#da4604' : '#fa985a',
                lineWidth: isRootEdge ? 1.8 : 1,
                lineDash: isRootEdge ? [7, 6] : [1, 2],
                opacity: isRootEdge ? 0.95 : 0.65,
                endArrow: false,
                lineCap: 'round'
              };
            },
            state: {
              dim: { opacity: 0.12 },
              active: { stroke: '#ee6415', opacity: 1, lineWidth: 2 }
            }
          },
          behaviors: [
            'drag-canvas',
            { type: 'zoom-canvas', sensitivity: 0.6 },
            'drag-element',
            { type: 'hover-activate', degree: 1, animation: false, state: 'active', inactiveState: 'inactive' }
          ]
        });
        state.graph = graph;
        graph.on('node:click', function (e) {
          var node = metaOf(e.target && e.target.id);
          if (node) showDetail(node);
        });
        graph.on('canvas:click', function () { showDetail(null); });
        graph.on('node:dragend', function (e) {
          try {
            var p = graph.getElementPosition(e.target.id);
            if (p) {
              COURSE._posOverrides = COURSE._posOverrides || {};
              COURSE._posOverrides[e.target.id] = { x: p[0], y: p[1] };
            }
          } catch (err) {}
        });
        try {
          graph.on(G6.GraphEvent.AFTER_TRANSFORM, function () {
            try { updateZoom(Math.round(graph.getZoom() * 100)); } catch (e) {}
          });
        } catch (e) {}
        // G6 v5 的 render 是异步的:视口在 render 完成后才初始化
        var renderDone = graph.render();
        if (renderDone && renderDone.then) {
          renderDone.then(function () { settleGraph(graph); }).catch(function () { applyNodeState(); });
        } else {
          settleGraph(graph);
        }
      }

      this._cleanup.push(function () {
        if (state.graph && state.graph.destroy) {
          try { state.graph.destroy(); } catch (e) {}
          state.graph = null;
        }
      });

      this._bindCourseControls(root, state, {
        applyNodeState: applyNodeState,
        showDetail: showDetail,
        setToast: setToast,
        updateZoom: updateZoom,
        createGraph: createGraph,
        redraw: function () {
          if (state.graph && state.graph.draw) {
            state.graph.draw();
            applyNodeState();
          } else if (state.graph && state.graph.setData) {
            state.graph.setData(buildData());
            var rp = state.graph.render();
            (rp && rp.then ? rp : Promise.resolve()).then(function () { settleGraph(state.graph); });
          } else {
            applyNodeState();
          }
        },
        collapseLevel3: function () {
          state.level3Visible = false;
          if (state.graph && state.graph.setData) {
            state.graph.setData(buildData());
            var rp = state.graph.render();
            (rp && rp.then ? rp : Promise.resolve()).then(function () { settleGraph(state.graph); });
          } else {
            applyNodeState();
          }
          setToast('已收起三级工具节点');
        },
        expandAll: function () {
          state.level3Visible = true;
          state.showAllLabels = true;
          if (state.graph && state.graph.setData) {
            state.graph.setData(buildData());
            var rp = state.graph.render();
            (rp && rp.then ? rp : Promise.resolve()).then(function () { settleGraph(state.graph); });
          } else {
            applyNodeState();
          }
          setToast('已展开全部三级节点');
        },
        focusRoot: function () {
          if (state.graph && state.graph.focusElement) state.graph.focusElement('root');
          setToast('已聚焦课程根节点');
        },
        zoomIn: function () {
          if (state.graph && state.graph.zoomBy) state.graph.zoomBy(1.25);
          updateZoom(currentZoomPercent());
        },
        zoomOut: function () {
          if (state.graph && state.graph.zoomBy) state.graph.zoomBy(0.8);
          updateZoom(currentZoomPercent());
        },
        fitView: function () {
          if (state.graph && state.graph.fitView) state.graph.fitView({ padding: 30 });
          updateZoom(currentZoomPercent());
        }
      });
      createGraph();
    }

    _legendHtml() {
      var theme = this._theme;
      var groups = [
        { title: '关系类型', items: (COURSE.legend && COURSE.legend.lines) || [] },
        { title: '节点层级', items: (COURSE.legend && COURSE.legend.categories) || [] },
        { title: '内容标签', items: (COURSE.legend && COURSE.legend.tags) || [] }
      ];
      return groups.map(function (group) {
        var items = group.items.filter(function (item) { return item.count !== 0; });
        if (!items.length) return '';
        return '<div class="legend-group"><div class="legend-group-title">' + esc(group.title) + '</div>' +
          items.map(function (item) {
            return '<button class="legend-item" type="button" data-legend="' + esc(item.key) + '">' +
              '<span class="legend-icon" style="color:' + esc(legendTone(theme, item)) + ';background-color:' + esc(legendTone(theme, item)) + '18">' + esc(item.icon) + '</span>' +
              '<span class="legend-name">' + esc(item.name) + '</span><span class="legend-num">' + esc(item.count) + '</span></button>';
          }).join('') + '</div>';
      }).join('');
    }

    _bindCourseControls(root, state, api) {
      var self = this;
      var search = root.querySelector('[data-role="course-search"]');
      if (search) {
        search.addEventListener('input', function () {
          state.keyword = search.value.trim();
          if (state.selected && state.keyword) {
            var still = state.selected.text.toLowerCase().indexOf(state.keyword.toLowerCase()) > -1;
            if (!still) api.showDetail(null);
          }
          api.applyNodeState();
        });
      }
      root.querySelectorAll('[data-action]').forEach(function (button) {
        button.addEventListener('click', function (event) {
          var action = button.getAttribute('data-action');
          event.stopPropagation();
          if (action === 'expand-menu') {
            var pop = root.querySelector('[data-popover="expand"]');
            var style = root.querySelector('[data-popover="style"]');
            var open = pop.style.display !== 'none';
            pop.style.display = open ? 'none' : 'block';
            style.style.display = 'none';
            root.querySelector('[data-role="menu-backdrop"]').style.display = open ? 'none' : 'block';
          } else if (action === 'style-menu') {
            var pop2 = root.querySelector('[data-popover="style"]');
            var pop3 = root.querySelector('[data-popover="expand"]');
            var open2 = pop2.style.display !== 'none';
            pop2.style.display = open2 ? 'none' : 'block';
            pop3.style.display = 'none';
            root.querySelector('[data-role="menu-backdrop"]').style.display = open2 ? 'none' : 'block';
          } else if (action === 'expand-all') {
            root.querySelector('[data-role="check-level3"]').textContent = '✓';
            root.querySelector('[data-role="check-labels"]').textContent = '✓';
            api.expandAll();
            self._closeMenus(root);
          } else if (action === 'collapse-level3') {
            root.querySelector('[data-role="check-level3"]').textContent = '';
            api.collapseLevel3();
            self._closeMenus(root);
          } else if (action === 'focus-root') {
            api.focusRoot();
            self._closeMenus(root);
          } else if (action === 'style-default') {
            state.styleMode = 'default';
            root.querySelector('[data-role="check-default"]').textContent = '✓';
            root.querySelector('[data-role="check-compact"]').textContent = '';
            api.redraw(); api.setToast('已切换为标准样式'); self._closeMenus(root);
          } else if (action === 'style-compact') {
            state.styleMode = 'compact';
            root.querySelector('[data-role="check-default"]').textContent = '';
            root.querySelector('[data-role="check-compact"]').textContent = '✓';
            api.redraw(); api.setToast('已切换为简洁样式'); self._closeMenus(root);
          } else if (action === 'toggle-labels') {
            state.showAllLabels = !state.showAllLabels;
            root.querySelector('[data-role="check-labels"]').textContent = state.showAllLabels ? '✓' : '';
            api.redraw();
            api.setToast(state.showAllLabels ? '已显示全部节点标签' : '已隐藏知识点标签');
            self._closeMenus(root);
          } else if (action === 'zoom-in') {
            api.zoomIn();
          } else if (action === 'zoom-out') {
            api.zoomOut();
          } else if (action === 'fit') {
            api.fitView();
          } else if (action === 'reset') {
            state.keyword = ''; state.activeLegend = null; state.level3Visible = true;
            state.styleMode = 'default'; state.showAllLabels = false;
            root.querySelectorAll('[data-legend]').forEach(function (item) { item.classList.remove('active'); });
            root.querySelector('[data-role="course-search"]').value = '';
            root.querySelector('[data-role="check-labels"]').textContent = '';
            root.querySelector('[data-role="check-level3"]').textContent = '✓';
            root.querySelector('[data-role="check-default"]').textContent = '✓';
            root.querySelector('[data-role="check-compact"]').textContent = '';
            api.showDetail(null);
            api.createGraph();
            api.setToast('图谱已重新布局');
          } else if (action === 'fullscreen') {
            if (!document.fullscreenElement) {
              root.requestFullscreen && root.requestFullscreen().catch(function () {});
            } else if (document.exitFullscreen) document.exitFullscreen();
          } else if (action === 'collapse-legend') {
            var panel = root.querySelector('.legend-panel');
            var collapsed = panel.classList.toggle('collapsed');
            button.textContent = collapsed ? '+' : '−';
          } else if (action === 'clear-search') {
            search.value = ''; state.keyword = ''; api.applyNodeState();
          } else if (action === 'close-detail') {
            api.showDetail(null);
          }
        });
      });
      root.querySelectorAll('[data-legend]').forEach(function (button) {
        button.addEventListener('click', function () {
          var key = button.getAttribute('data-legend');
          state.activeLegend = state.activeLegend && state.activeLegend.key === key ? null : self._legendItem(key);
          root.querySelectorAll('[data-legend]').forEach(function (item) {
            item.classList.toggle('active', !!(state.activeLegend && item.getAttribute('data-legend') === state.activeLegend.key));
          });
          api.applyNodeState();
        });
      });
      var backdrop = root.querySelector('[data-role="menu-backdrop"]');
      if (backdrop) backdrop.addEventListener('click', function () { self._closeMenus(root); });
      var fullscreenHandler = function () { root.classList.toggle('is-fullscreen', !!document.fullscreenElement); };
      document.addEventListener('fullscreenchange', fullscreenHandler);
      this._cleanup.push(function () { document.removeEventListener('fullscreenchange', fullscreenHandler); });
    }

    _legendItem(key) {
      var all = [];
      if (COURSE.legend) {
        all = all.concat(COURSE.legend.lines || [], COURSE.legend.categories || [], COURSE.legend.tags || []);
      }
      return all.filter(function (item) { return item.key === key; })[0] || null;
    }

    _closeMenus(root) {
      var expand = root.querySelector('[data-popover="expand"]');
      var style = root.querySelector('[data-popover="style"]');
      var backdrop = root.querySelector('[data-role="menu-backdrop"]');
      if (expand) expand.style.display = 'none';
      if (style) style.style.display = 'none';
      if (backdrop) backdrop.style.display = 'none';
    }

    /* ------------------------------------------------------------ ability */
    _buildAbility(host) {
      var self = this;
      var theme = this._theme;
      var themeColumns = (theme.ability && theme.ability.columns) || [];
      var state = {
        keyword: '', showLines: true, selected: null, hovered: null,
        columns: [], linePaths: [], stage: null, svg: null, raf: null,
        resizeObserver: null, cleanup: []
      };
      this._abilityState = state;
      host.innerHTML = '' +
        '<div class="ability-graph"><div class="ability-toolbar"><div class="ability-title">' +
        '<span class="ability-kicker">POSITION MAP</span><strong>岗位能力映射</strong>' +
        '<span class="ability-stat-pill">' + ABILITY.columns.length + ' 列 · ' + ABILITY.stats.nodes + ' 节点 · ' + ABILITY.stats.edges + ' 关系</span></div>' +
        '<div class="ability-actions"><label class="search-box">' + ICONS.search +
        '<input type="search" data-role="ability-search" placeholder="搜索岗位 / 能力 / 知识点" aria-label="搜索能力图谱" />' +
        '<button class="search-clear" type="button" data-action="clear-search" aria-label="清空搜索" style="display:none">×</button></label>' +
        '<label class="switch-control"><span>显示线条</span><button class="switch-track on" type="button" role="switch" aria-checked="true" data-action="toggle-lines"></button></label>' +
        '<button class="ability-reset" type="button" title="重置视图" data-action="reset">' + ICONS.refresh + '</button></div></div>' +
        '<div class="ability-viewport"><div class="ability-stage" data-role="stage"><div class="ability-watermark wm-a"></div><div class="ability-watermark wm-b"></div>' +
        '<div class="ability-columns" data-role="columns"></div>' +
        '<svg class="ability-lines" data-role="lines" preserveAspectRatio="none"></svg>' +
        '<div class="ability-empty-line" data-role="empty-line" style="display:none">搜索时已暂时隐藏连线</div>' +
        '<div class="ability-tip">左右滑动查看各列 · 点击节点查看能力详情</div>' +
        '</div></div><div class="ability-detail" data-role="detail" style="display:none"></div></div>';

      var root = host.querySelector('.ability-graph');
      state.stage = root.querySelector('[data-role="stage"]');
      state.svg = root.querySelector('[data-role="lines"]');
      state.columnsHost = root.querySelector('[data-role="columns"]');

      function columnThemed(column, index) {
        var themed = themeColumns[index] || {};
        return Object.assign({}, column, {
          color: themed.color || column.color,
          soft: themed.soft || column.soft,
          text: themed.text || column.text || '#ffffff'
        });
      }

      function filtered() {
        var q = state.keyword.trim().toLowerCase();
        return ABILITY.columns.map(function (column, index) {
          var themed = columnThemed(column, index);
          var nodes = column.nodes.filter(function (node) {
            if (!q) return true;
            return ((node.name || '') + ' ' + (node.description || '') + ' ' + ((node.tags || []).join(' '))).toLowerCase().indexOf(q) > -1;
          });
          return Object.assign({}, themed, { nodes: nodes });
        });
      }

      function focusedId() {
        if (state.selected) return state.selected.id;
        if (state.hovered) return state.hovered.id;
        return null;
      }

      // 双向邻接表:from→to 为链路易方向(岗位→…→课程)
      var adjOut = {};
      var adjIn = {};
      ABILITY.edges.forEach(function (edge) {
        (adjOut[edge.from] = adjOut[edge.from] || []).push(edge.to);
        (adjIn[edge.to] = adjIn[edge.to] || []).push(edge.from);
      });

      // 选中节点的所有祖先(逆向回溯)+ 所有子孙(顺向传递)
      function relatedSet(fid) {
        var set = {};
        set[fid] = true;
        var stack = [fid];
        while (stack.length) {
          var cur = stack.pop();
          (adjOut[cur] || []).forEach(function (next) {
            if (!set[next]) { set[next] = true; stack.push(next); }
          });
        }
        stack = [fid];
        while (stack.length) {
          var cur2 = stack.pop();
          (adjIn[cur2] || []).forEach(function (prev) {
            if (!set[prev]) { set[prev] = true; stack.push(prev); }
          });
        }
        return set;
      }

      function getRelated() {
        var fid = focusedId();
        if (!fid) return null;
        if (state._relatedFor === fid && state._related) return state._related;
        state._relatedFor = fid;
        state._related = relatedSet(fid);
        return state._related;
      }

      function isDimmed(node) {
        var rel = getRelated();
        if (!rel) return false;
        return !rel[node.id];
      }

      function edgeTone(edge) {
        var tones = (theme.ability && theme.ability.edgeTones) || {};
        var key = edge.type === '岗位能力' ? 'position' : edge.type === '能力支撑' ? 'skill' : edge.type === '知识归属' ? 'module' : 'course';
        return tones[key] || edge.tone || '#7E26FF';
      }

      function renderColumns() {
        var columns = filtered();
        state.columns = columns;
        state.columnsHost.innerHTML = columns.map(function (column) {
          return '<div class="ability-column column-' + esc(column.key) + '">' +
            '<div class="ability-column-head" style="background:' + esc(column.color) + ';color:' + esc(column.text) + '">' +
            '<span>' + esc(column.title) + '</span><span class="head-count">' + column.nodes.length + '</span></div>' +
            '<div class="ability-column-sub">' + esc(column.subtitle) + '</div>' +
            '<div class="ability-column-body" style="border-color:' + esc(column.color) + '35;background:' + esc(column.soft) + '">' +
            column.nodes.map(function (node) {
              return '<button type="button" class="ability-pill' + (isDimmed(node) ? ' is-dimmed' : '') + '" data-node="' + esc(node.id) + '" style="--col-color:' + esc(column.color) + '" title="' + esc(node.name) + '">' +
                '<span class="ability-pill-name">' + esc(node.name) + '</span><span class="ability-pill-degree">' + (node.degree || 0) + '</span>' +
                '<span class="anchor-dot anchor-left" data-anchor="left-' + esc(node.id) + '"></span>' +
                '<span class="anchor-dot anchor-right" data-anchor="right-' + esc(node.id) + '"></span></button>';
            }).join('') +
            (column.nodes.length ? '' : '<div class="empty-state">没有匹配的节点</div>') + '</div></div>';
        }).join('');
        state.columnsHost.querySelectorAll('.ability-column-body').forEach(function (body) {
          body.addEventListener('scroll', scheduleLines);
        });
        state.columnsHost.querySelectorAll('[data-node]').forEach(function (button) {
          var node = find(ABILITY.nodes, button.getAttribute('data-node'));
          button.addEventListener('click', function () { selectNode(node); });
          button.addEventListener('mouseenter', function () { state.hovered = node; updateFocus(); });
          button.addEventListener('mouseleave', function () { state.hovered = null; updateFocus(); });
        });
      }

      function updateFocus() {
        var fid = focusedId();
        state.columnsHost.querySelectorAll('[data-node]').forEach(function (button) {
          var node = find(ABILITY.nodes, button.getAttribute('data-node'));
          button.classList.toggle('is-focus', !!fid && node && node.id === fid);
          button.classList.toggle('is-dimmed', !!node && isDimmed(node));
        });
        renderLines();
      }

      function selectNode(node) {
        if (node === null) {
          state.selected = null;
          root.querySelector('[data-role="detail"]').style.display = 'none';
          updateFocus();
          return;
        }
        if (!node) return;
        state.selected = state.selected && state.selected.id === node.id ? null : node;
        var detail = root.querySelector('[data-role="detail"]');
        if (state.selected) {
          var tags = (node.tags || []).map(function (tag) { return '<span class="detail-tag">' + esc(tag) + '</span>'; }).join('');
          detail.innerHTML = '<div class="detail-top"><span class="detail-category">' + esc(node.columnTitle || '') + '</span>' +
            '<button class="detail-close" type="button" data-action="close-detail">×</button></div>' +
            '<div class="detail-title">' + esc(node.name) + '</div><p class="detail-desc">' + esc(node.description || '') + '</p>' +
            '<div class="detail-stats"><div><b>' + (node.degree || 0) + '</b><span>关联边</span></div>' +
            '<div><b>' + (node.column === 'position' ? '岗位' : node.column === 'course' ? '课程' : '能力') + '</b><span>节点类型</span></div>' +
            '<div><b>' + (node.tags || []).length + '</b><span>标签</span></div></div>' +
            (tags ? '<div class="detail-tags">' + tags + '</div>' : '');
          detail.style.display = 'block';
          var close = detail.querySelector('[data-action="close-detail"]');
          if (close) close.addEventListener('click', function () { selectNode(null); });
        } else {
          detail.style.display = 'none';
        }
        updateFocus();
      }

      function getAnchor(side, id) {
        return state.stage.querySelector('[data-anchor="' + side + '-' + id + '"]');
      }

      function renderLines() {
        if (!state.svg) return;
        var stageRect = state.stage.getBoundingClientRect();
        var width = Math.max(1, Math.round(stageRect.width));
        var height = Math.max(1, Math.round(stageRect.height));
        state.svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
        state.svg.setAttribute('width', width);
        state.svg.setAttribute('height', height);
        var visible = state.showLines && !state.keyword.trim();
        state.svg.style.display = visible ? 'block' : 'none';
        var empty = root.querySelector('[data-role="empty-line"]');
        empty.style.display = !visible && state.keyword ? 'block' : 'none';
        if (!visible) return;
        var fid = focusedId();
        var paths = [];
        ABILITY.edges.forEach(function (edge) {
          var start = getAnchor('right', edge.from);
          var end = getAnchor('left', edge.to);
          if (!start || !end) return;
          var a = start.getBoundingClientRect();
          var b = end.getBoundingClientRect();
          var x1 = a.left + a.width / 2 - stageRect.left;
          var y1 = a.top + a.height / 2 - stageRect.top;
          var x2 = b.left + b.width / 2 - stageRect.left;
          var y2 = b.top + b.height / 2 - stageRect.top;
          if (x1 < -20 || y1 < -20 || y1 > stageRect.height + 20) return;
          if (x2 < -20 || y2 < -20 || y2 > stageRect.height + 20) return;
          var midX = (x1 + x2) / 2;
          var rel = getRelated();
          var active = !!rel && rel[edge.from] && rel[edge.to];
          paths.push('<path class="ability-line" d="M ' + x1.toFixed(1) + ' ' + y1.toFixed(1) +
            ' C ' + midX.toFixed(1) + ' ' + y1.toFixed(1) + ', ' + midX.toFixed(1) + ' ' + y2.toFixed(1) +
            ', ' + x2.toFixed(1) + ' ' + y2.toFixed(1) + '" stroke="' + esc(edgeTone(edge)) +
            '" stroke-width="' + (active ? 1.8 : 1) + '" stroke-opacity="' + (fid ? (active ? 0.82 : 0.035) : 0.2) + '"></path>');
        });
        state.svg.innerHTML = paths.join('');
      }

      function scheduleLines() {
        if (state.raf) cancelAnimationFrame(state.raf);
        state.raf = requestAnimationFrame(function () { state.raf = null; renderLines(); });
      }

      function reset() {
        state.keyword = ''; state.selected = null; state.hovered = null; state.showLines = true;
        var search = root.querySelector('[data-role="ability-search"]');
        if (search) search.value = '';
        var toggle = root.querySelector('[data-action="toggle-lines"]');
        if (toggle) { toggle.classList.add('on'); toggle.setAttribute('aria-checked', 'true'); }
        root.querySelector('[data-role="detail"]').style.display = 'none';
        renderColumns(); scheduleLines();
      }

      var search = root.querySelector('[data-role="ability-search"]');
      if (search) {
        search.addEventListener('input', function () {
          state.keyword = search.value.trim();
          if (state.selected) {
            var visible = filtered().some(function (column) {
              return column.nodes.some(function (node) { return node.id === state.selected.id; });
            });
            if (!visible) state.selected = null;
          }
          root.querySelector('[data-action="clear-search"]').style.display = state.keyword ? 'block' : 'none';
          renderColumns(); scheduleLines();
        });
      }
      root.querySelectorAll('[data-action]').forEach(function (button) {
        button.addEventListener('click', function (event) {
          var action = button.getAttribute('data-action');
          event.stopPropagation();
          if (action === 'toggle-lines') {
            state.showLines = !state.showLines;
            button.classList.toggle('on', state.showLines);
            button.setAttribute('aria-checked', String(state.showLines));
            scheduleLines();
          } else if (action === 'reset') {
            reset();
          } else if (action === 'clear-search') {
            search.value = ''; state.keyword = ''; state.selected = null;
            button.style.display = 'none'; renderColumns(); scheduleLines();
          } else if (action === 'close-detail') {
            selectNode(null);
          }
        });
      });
      var resizeHandler = function () { scheduleLines(); };
      window.addEventListener('resize', resizeHandler);
      state.cleanup.push(function () { window.removeEventListener('resize', resizeHandler); });
      if (window.ResizeObserver) {
        state.resizeObserver = new ResizeObserver(function () { scheduleLines(); });
        state.resizeObserver.observe(state.stage);
        state.cleanup.push(function () { state.resizeObserver.disconnect(); });
      }
      if (state.raf) cancelAnimationFrame(state.raf);
      this._cleanup.push(function () { state.cleanup.forEach(function (fn) { try { fn(); } catch (e) {} }); if (state.raf) cancelAnimationFrame(state.raf); });
      renderColumns();
      setTimeout(scheduleLines, 80);
    }
  }

  if (!customElements.get('course-atlas-app')) {
    customElements.define('course-atlas-app', CourseAtlasApp);
  }
})();
