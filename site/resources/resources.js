/* 资源中心交互：任务切换 / 格式筛选 / 搜索 / 排序 / 在线预览弹层
 * 数据来自构建期内联的 window.__RESOURCES__（见 pages/resources/index.astro）。
 * 无框架，保持与首页 index.astro 内联脚本同一风格。
 */
(function () {
  'use strict';

  var DATA = window.__RESOURCES__;
  if (!DATA) return;

  // 分类属于当前任务，放在任务标题和资料列表之间；所有任务页共用此布局。
  var taskPhases = document.querySelector('.library-phases');
  var taskCanvas = document.querySelector('.library-canvas');
  var canvasResults = taskCanvas && taskCanvas.querySelector('.canvas-results');
  if (taskPhases && canvasResults) {
    taskCanvas.insertBefore(taskPhases, canvasResults);
    var taskPhaseStyle = document.createElement('style');
    taskPhaseStyle.textContent = '.library-canvas > .canvas-header{border-bottom:0;padding-bottom:8px}.library-canvas > .library-phases{flex-wrap:wrap;gap:0 14px;padding:0;max-width:100%;overflow:visible}.library-canvas > .library-phases button{flex:0 0 auto}';
    document.head.appendChild(taskPhaseStyle);
  }


  var videoStatusStyle=document.createElement('style');
  videoStatusStyle.textContent='.rsc-video-stage{position:relative}.resource-video-status{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:28px;background:rgba(18,10,6,.66);color:#fff0de;font:15px/1.9 "Microsoft YaHei",sans-serif;text-align:center;pointer-events:none}.resource-video-status[hidden]{display:none!important}';
  document.head.appendChild(videoStatusStyle);
  var htmlPreviewStyle = document.createElement('style');
  htmlPreviewStyle.textContent = '.library-html-preview{position:relative;flex-direction:column}.library-html-preview:not([hidden]){display:flex}.library-html-preview .rsc-html-toolbar{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:10px 18px;background:#fffdfb;border-bottom:1px solid #eaded2;font:13px/1.6 "Microsoft YaHei",sans-serif;flex:0 0 auto}.rsc-html-toolbar a{color:#a64215;text-decoration:underline;white-space:nowrap}.library-html-preview iframe{flex:1;min-height:0}.rsc-html-loading{flex:0 0 auto;padding:10px 18px;background:#fff7ed;color:#795c48;font:13px/1.8 "Microsoft YaHei",sans-serif;pointer-events:none}.rsc-html-loading[hidden]{display:none!important}';
  document.head.appendChild(htmlPreviewStyle);
  function videoStatus(text) {
    var stage=document.querySelector('.rsc-video-stage');if(!stage)return;
    var status=stage.querySelector('[data-video-status]');
    if(!status){status=document.createElement('div');status.className='resource-video-status';status.dataset.videoStatus='';status.setAttribute('role','status');status.setAttribute('aria-live','polite');stage.appendChild(status);}
    status.textContent=text||'';status.hidden=!text;
  }

  var TYPE_ORDER = { video: 0, image: 1, pdf: 2, ppt: 3, excel: 4, word: 5, html: 6 };

  var state = {
    task: null,
    type: 'all',
    phase: 'all',
    q: '',
    sort: 'updated',
    preview: null,
  };

  var el = {
    groups: Array.prototype.slice.call(document.querySelectorAll('[data-task-group]')),
    chips: Array.prototype.slice.call(document.querySelectorAll('[data-type-filter]')),
    counts: Array.prototype.slice.call(document.querySelectorAll('[data-count-for]')),
    taskMeta: document.querySelector('[data-task-meta]'),
    resultCount: document.querySelector('[data-result-count]'),
    searchInput: document.querySelector('[data-search-input]'),
    searchEmpty: document.querySelector('[data-search-empty]'),
    sortSelect: document.querySelector('[data-sort-select]'),
    modal: document.querySelector('[data-preview-modal]'),
    panel: document.querySelector('[data-modal-panel]'),
    backdrop: document.querySelector('[data-modal-backdrop]'),
    modalTitle: document.querySelector('[data-modal-title]'),
    modalType: document.querySelector('[data-modal-type]'),
    modalMeta: document.querySelector('[data-modal-meta]'),
    modalDownload: document.querySelector('[data-modal-download]'),
    modalPrev: document.querySelector('[data-modal-prev]'),
    modalNext: document.querySelector('[data-modal-next]'),
    modalClose: document.querySelector('[data-modal-close]'),
    bodies: Array.prototype.slice.call(document.querySelectorAll('[data-preview-body]')),
    previewEmpty: document.querySelector('[data-preview-empty]'),
  };

  var taskByNo = Object.create(null);
  DATA.tasks.forEach(function (task) {
    taskByNo[task.no] = task;
  });

  var trigger = null;
  var preview = {
    key: null,
    resource: null,
    index: 0,
    list: [],
    pdf: null,
    pdfDoc: null,
    pdfPage: 1,
    pdfScale: 1,
    pdfFit: true,
    pdfLoading: null,
    officeTimer: null,
    htmlTimer: null,
  };

  /* ------------------------------------------------------------------ URL 状态 */

  function readUrl() {
    var params = new URLSearchParams(window.location.search);
    var task = params.get('task') || document.documentElement.dataset.defaultTask || null;
    var type = params.get('type');
    var q = params.get('q');
    var sort = params.get('sort');
    var key = params.get('preview');

    if (type && /^(all|video|image|pdf|ppt|excel|word|html)$/.test(type)) state.type = type;
    if (q) state.q = q.trim().toLowerCase();
    var phase = params.get('phase');
    if (Array.from(document.querySelector('[data-phase-select]').options).some(option => option.value === phase)) state.phase = phase;
    if (sort && /^(updated|type|title)$/.test(sort)) state.sort = sort;
    state.task = task && taskByNo[task] ? task : '1.1';
    var resource = key && Object.hasOwn(DATA.resources, key) && DATA.resources[key];
    if (!task && resource) state.task = resource.taskCode;
    else if (!task && (type || q || sort)) {
      const first = DATA.tasks.find(item => item.stats.count > 0);
      if (first) state.task = first.no;
    }
    state.preview = resource && state.task === resource.taskCode ? key : null;
  }

  function writeUrl() {
    var params = new URLSearchParams(window.location.search);
    if (state.task) params.set('task', state.task);
    else params.delete('task');
    if (state.type !== 'all') params.set('type', state.type);
    else params.delete('type');
    if (state.phase !== 'all') params.set('phase', state.phase);
    else params.delete('phase');
    if (state.q) params.set('q', state.q);
    else params.delete('q');
    if (state.sort !== 'updated') params.set('sort', state.sort);
    else params.delete('sort');
    if (state.preview) params.set('preview', state.preview);
    else params.delete('preview');
    var url = window.location.pathname + (params.toString() ? '?' + params.toString() : '');
    try { history.replaceState(null, '', url + window.location.hash); } catch (_) {}
  }

  /* ------------------------------------------------------------------ 列表渲染 */

  function matches(card) {
    if (state.phase !== 'all' && card.dataset.phase !== state.phase) return false;
    if (state.type !== 'all' && card.getAttribute('data-type') !== state.type) return false;
    if (!state.q) return true;
    return (card.getAttribute('data-search') || '').indexOf(state.q) >= 0;
  }

  function sortCards(cards) {
    return cards.slice().sort(function (a, b) {
      if (state.sort === 'title') {
        return a.getAttribute('data-title').localeCompare(b.getAttribute('data-title'), 'zh-Hans-CN');
      }
      if (state.sort === 'type') {
        var ta = TYPE_ORDER[a.getAttribute('data-type')] || 0;
        var tb = TYPE_ORDER[b.getAttribute('data-type')] || 0;
        if (ta !== tb) return ta - tb;
      }
      var da = a.getAttribute('data-date') || '';
      var db = b.getAttribute('data-date') || '';
      if (da !== db) return db.localeCompare(da);
      return (Number(a.getAttribute('data-sort')) || 0) - (Number(b.getAttribute('data-sort')) || 0);
    });
  }

  function applySort() {
    document.querySelectorAll('.rsc-grid').forEach(function (grid) {
      var cards = Array.prototype.slice.call(grid.querySelectorAll('.rsc-card'));
      sortCards(cards).forEach(function (card) {
        grid.appendChild(card);
      });
    });
  }

  function render() {
    var task = taskByNo[state.task] || DATA.tasks[0];
    state.task = task.no;
    document.querySelector('[data-task-heading]').textContent = task.no + '　' + task.name;
    document.querySelector('[data-project-label]').textContent = '项目 ' + task.project.slice(1).padStart(2, '0') + ' / ' + task.projectName;
    document.querySelector('[data-phase-select]').value = state.phase;
    document.querySelectorAll('[data-phase-tab]').forEach(function(tab) {
      var active = tab.dataset.phaseTab === state.phase;
      tab.classList.toggle('is-active', active); tab.setAttribute('aria-pressed', String(active));
    });
    document.querySelectorAll('[data-task-link]').forEach(function(link) {
      var active = link.dataset.taskLink === task.no;
      if (active) { link.setAttribute('aria-current','page'); link.closest('details').open=true; }
      else link.removeAttribute('aria-current');
    });
    var matching=[], phaseCounts={"all":0,"preparation":0,"design":0,"courseware":0,"microvideo":0,"case":0,"practice":0,"assessment":0}, counts={all:0,video:0,image:0,ppt:0,excel:0,word:0,pdf:0,html:0};
    el.groups.forEach(function(group) {
      var current=group.dataset.taskGroup === task.no;
      group.hidden=!current;
      if(!current)return;
      group.querySelectorAll('.rsc-card').forEach(function(card) {
        phaseCounts.all++; if(Object.hasOwn(phaseCounts,card.dataset.phase))phaseCounts[card.dataset.phase]++;
        if(state.phase==='all'||card.dataset.phase===state.phase){counts.all++;counts[card.dataset.type]=(counts[card.dataset.type]||0)+1;}
        card.hidden=!matches(card); if(!card.hidden)matching.push(card);
      });
      group.querySelectorAll('.phase-group').forEach(function(section){section.hidden=!section.querySelector('.rsc-card:not([hidden])');});
    });
    el.chips.forEach(function(chip){var on=chip.dataset.typeFilter===state.type;chip.classList.toggle('is-active',on);chip.setAttribute('aria-pressed',String(on));});
    el.counts.forEach(function(counter){counter.textContent=String(counts[counter.dataset.countFor]||0);});
    document.querySelectorAll('[data-phase-count]').forEach(function(counter){counter.textContent=String(phaseCounts[counter.dataset.phaseCount]||0);});
    var phase = document.querySelector('[data-phase-tab="'+state.phase+'"]');
    el.taskMeta.textContent = task.stats.count + ' 份资料 · ' + (state.phase!=='all' && phase ? phase.querySelector('[data-phase-label]').textContent : '全部教学环节');
    el.resultCount.textContent = matching.length + ' 份资料';
    el.searchEmpty.hidden=matching.length>0;
    var emptyTitle = document.querySelector('[data-search-empty] h3');
    var hasTaskResources = task.stats.count > 0;
    if (emptyTitle) emptyTitle.textContent = hasTaskResources ? '暂无匹配的资料' : '课程建设中……';
    var emptyClear = document.querySelector('[data-clear]');
    if (emptyClear) emptyClear.hidden = !hasTaskResources;
    document.querySelector('[data-empty-message]').textContent = !hasTaskResources ? '课程资源正在整理上线，敬请期待。' : state.phase!=='all' ? '当前教学环节暂无匹配资料，可重置筛选查看本任务全部资料。' : '试试其他格式或关键词，或重置筛选查看全部资料。';
    if(el.searchInput.value!==state.q)el.searchInput.value=state.q;
    document.querySelector('[data-library-reset]').hidden=!state.q;
  }

  /* ------------------------------------------------------------------ 弹层 */

  function bodyFor(type) {
    if (type === 'video' || type === 'image' || type === 'pdf' || type === 'html') return type;
    return 'office';
  }

  function showBody(name) {
    el.bodies.forEach(function (body) {
      body.hidden = body.getAttribute('data-preview-body') !== name;
    });
  }

  function setModalChrome(resource) {
    if (el.modalTitle) el.modalTitle.textContent = resource.title;
    if (el.modalType) {
      el.modalType.textContent = resource.typeLabel;
      el.modalType.style.color = resource.typeColor || '';
    }
    if (el.modalMeta) {
      var parts = [resource.taskName + ' · 任务 ' + resource.taskCode];
      if (resource.metaLabel) parts.push(resource.metaLabel);
      if (resource.dateLabel) parts.push('更新于 ' + resource.dateLabel);
      el.modalMeta.textContent = parts.join(' · ');
    }
    var href = resource.type === 'video' || resource.type === 'image' ? resource.src : resource.src;
    if (el.modalDownload) {
      el.modalDownload.href = href || '#';
      el.modalDownload.setAttribute('download', '');
      el.modalDownload.style.display = href ? '' : 'none';
    }
  }

  function clearPreview() {
    var body = document;
    var video = body.querySelector('[data-video]');
    if (video) {
      try {
        video.pause();
      } catch (e) {}
      video.onloadedmetadata=video.oncanplay=video.onplaying=video.onwaiting=video.onerror=null;
      videoStatus('');
      video.removeAttribute('src');
      video.load();
    }
    var htmlFrame = document.querySelector('[data-html-preview]');
    if (preview.htmlTimer !== null) {
      window.clearInterval(preview.htmlTimer);
      preview.htmlTimer = null;
    }
    if (htmlFrame) {
      htmlFrame.onload = htmlFrame.onerror = null;
      htmlFrame.removeAttribute('src');
    }
    var htmlLoading = document.querySelector('[data-html-loading]');
    if (htmlLoading) htmlLoading.hidden = true;
    var iframe = body.querySelector('[data-office]');
    if (iframe) iframe.removeAttribute('src');
    if (preview.officeTimer) {
      window.clearTimeout(preview.officeTimer);
      preview.officeTimer = null;
    }
    if (preview.pdfDoc) {
      try {
        preview.pdfDoc.destroy();
      } catch (e) {}
      preview.pdfDoc = null;
    }
  }

  function openPreview(key, source) {
    var resource = DATA.resources[key];
    if (!resource) return;
    trigger = source || null;
    preview.key = key;
    preview.resource = resource;

    var cards = Array.from(document.querySelectorAll('[data-task-group]:not([hidden]) .rsc-card'));
    var visible = cards.filter(function (card) {
      return !card.hidden;
    });
    preview.list = visible;
    preview.index = Math.max(
      0,
      visible.findIndex(function (card) {
        return card.getAttribute('data-key') === key;
      })
    );

    var nativeOffice=['ppt','word','excel'].indexOf(resource.type)>=0;
    setModalChrome(resource);
    clearPreview();
    showBody(bodyFor(nativeOffice ? resource.type : (resource.previewType || resource.type)));
    if (el.previewEmpty) el.previewEmpty.hidden = true;
    if (el.modal) {
      el.modal.hidden = false;
      el.modal.setAttribute('aria-hidden', 'false');
    }
    document.body.style.overflow = 'hidden';

    if (!nativeOffice && (resource.type === 'html' || resource.previewType === 'html')) {
      showBody('html'); el.previewEmpty.hidden = Boolean(resource.src);
      if (resource.src) mountHtml(resource);
    }
    var hasFile = Boolean(resource.src);
    if (nativeOffice) {
      mountOffice(resource);
    } else if (resource.type === 'html' || resource.previewType === 'html') {
      // 已在上方挂载HTML，继续执行弹层导航与焦点设置。
    } else if (!hasFile) {
      showBody('empty');
      if (el.previewEmpty) el.previewEmpty.hidden = false;
    } else if (resource.type === 'video') {
      mountVideo(resource);
    } else if (resource.type === 'image') {
      mountImage(resource);
    } else if (resource.type === 'pdf' || resource.previewType === 'pdf') {
      mountPdf(Object.assign({}, resource, {src: resource.previewSrc || resource.src}));
    } else {
      mountOffice(resource);
    }

    updateNavButtons();
    state.preview = key;
    writeUrl();
    if (el.panel) {
      try {
        el.panel.focus({ preventScroll: true });
      } catch (e) {
        el.panel.focus();
      }
    }
  }

  function closePreview() {
    if (!el.modal || el.modal.hidden) return;
    el.modal.hidden = true;
    el.modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    clearPreview();
    state.preview = null;
    writeUrl();
    if (trigger) {
      try {
        trigger.focus({ preventScroll: true });
      } catch (e) {}
      trigger = null;
    }
  }

  function updateNavButtons() {
    if (el.modalPrev) el.modalPrev.disabled = preview.index <= 0;
    if (el.modalNext) el.modalNext.disabled = preview.index >= preview.list.length - 1;
  }

  function stepPreview(delta) {
    var next = preview.index + delta;
    if (next < 0 || next >= preview.list.length) return;
    var card = preview.list[next];
    openPreview(card.getAttribute('data-key'), card.querySelector('[data-preview]'));
  }

  /* ------------------------------------------------------------------ 各格式预览 */

  function mountHtml(resource) {
    var frame = document.querySelector('[data-html-preview]');
    if (!frame) return;
    var stage = frame.parentElement;
    var toolbar = stage.querySelector('[data-html-toolbar]');
    if (!toolbar) {
      toolbar = document.createElement('div');
      toolbar.className = 'rsc-html-toolbar';
      toolbar.dataset.htmlToolbar = '';
      var label = document.createElement('span');
      label.textContent = '实训网页预览';
      var link = document.createElement('a');
      link.textContent = '新窗口打开 ↗';
      link.target = '_blank';
      link.rel = 'noopener';
      toolbar.append(label, link);
      stage.insertBefore(toolbar, frame);
    }
    var loading = stage.querySelector('[data-html-loading]');
    if (!loading) {
      loading = document.createElement('div');
      loading.className = 'rsc-html-loading';
      loading.dataset.htmlLoading = '';
      loading.setAttribute('role', 'status');
      loading.setAttribute('aria-live', 'polite');
      stage.insertBefore(loading, frame);
    }
    var url = new URL(resource.previewSrc || resource.src, location.href);
    toolbar.querySelector('a').href = url.href;
    loading.textContent = '正在加载实训网页' + (resource.metaLabel ? '（' + resource.metaLabel + '）' : '') + '，首次打开可能需要较长时间，请稍候。也可点击上方“新窗口打开”。';
    loading.hidden = false;
    frame.title = resource.title;
    function stopChecking() {
      if (preview.htmlTimer !== null) window.clearInterval(preview.htmlTimer);
      preview.htmlTimer = null;
    }
    function ready(fromLoadEvent) {
      if (preview.key !== resource.key || el.modal.hidden) return;
      try {
        var doc = frame.contentDocument;
        var current = new URL(frame.contentWindow.location.href);
        if (!doc || current.origin !== url.origin || current.pathname !== url.pathname) return;
        if (doc.readyState === 'loading') return;
      } catch (_) {
        if (!fromLoadEvent) return;
      }
      loading.hidden = true;
      stopChecking();
    }
    frame.onload = function () {
      ready(true);
    };
    frame.onerror = function () {
      if (preview.key !== resource.key || el.modal.hidden) return;
      stopChecking();
      loading.textContent = '实训网页加载失败，请关闭后重试，或点击上方“新窗口打开”。';
      loading.hidden = false;
    };
    frame.src = url.href;
    // DOM 已可操作时即可结束提示，不等待图片和视频的 load 事件。
    preview.htmlTimer = window.setInterval(function () { ready(false); }, 200);
  }

  function mountVideo(resource) {
    var video = document.querySelector('[data-video]');
    var chapters = document.querySelector('[data-chapters]');
    var rates = document.querySelector('[data-rates]');
    if (!video) return;

    if (resource.posterUrl) video.setAttribute('poster', resource.posterUrl);
    else video.removeAttribute('poster');
    video.preload='metadata';video.controls=true;video.playsInline=true;
    videoStatus('正在加载视频…');
    function currentVideo(){return preview.key===resource.key&&el.modal&&!el.modal.hidden;}
    video.onloadedmetadata=function(){if(currentVideo())videoStatus('');};
    video.oncanplay=video.onplaying=function(){if(currentVideo())videoStatus('');};
    video.onwaiting=function(){if(currentVideo())videoStatus('视频缓冲中…');};
    video.onerror=function(){if(!currentVideo())return;var code=video.error&&video.error.code;videoStatus(code===2?'视频加载失败，请检查网络后重试，或点击下载查看。':'视频暂时无法播放，请联系课程负责人确认文件完整性或浏览器支持的编码。');};
    video.src = resource.src;
    video.playbackRate = 1;
    video.load();
    var playRequest=video.play();
    if(playRequest&&playRequest.catch)playRequest.catch(function(error){if(currentVideo()&&error.name==='NotAllowedError')videoStatus('');});

    if (chapters) {
      chapters.textContent = '';
      (resource.chapters || []).forEach(function (chapter) {
        var button = document.createElement('button');
        button.type = 'button';
        button.className = 'rsc-chapter';
        button.setAttribute('data-time', String(chapter.timeSec));
        var no = document.createElement('span');
        no.className = 'rsc-chapter-no';
        no.textContent = chapter.no;
        var title = document.createElement('span');
        title.textContent = chapter.title;
        var time = document.createElement('span');
        time.className = 'rsc-chapter-time';
        time.textContent = formatTime(chapter.timeSec);
        button.appendChild(no);
        button.appendChild(title);
        button.appendChild(time);
        button.addEventListener('click', function () {
          try {
            video.currentTime = chapter.timeSec;
            video.play();
          } catch (e) {}
        });
        chapters.appendChild(button);
      });
      if (!(resource.chapters || []).length) chapters.textContent = '';
    }

    if (rates) {
      rates.textContent = '';
      [0.75, 1, 1.25, 1.5, 2].forEach(function (rate) {
        var button = document.createElement('button');
        button.type = 'button';
        button.className = 'rsc-rate' + (rate === 1 ? ' is-active' : '');
        button.textContent = rate + '×';
        button.addEventListener('click', function () {
          video.playbackRate = rate;
          Array.prototype.forEach.call(rates.children, function (node) {
            node.classList.toggle('is-active', node === button);
          });
        });
        rates.appendChild(button);
      });
    }
  }

  var imageState = { zoom: 1, rotate: 0 };

  function applyImageTransform() {
    var img = document.querySelector('[data-image]');
    var label = document.querySelector('[data-zoom-value]');
    if (img) {
      img.style.transform = 'scale(' + imageState.zoom + ') rotate(' + imageState.rotate + 'deg)';
    }
    if (label) label.textContent = Math.round(imageState.zoom * 100) + '%';
  }

  function mountImage(resource) {
    var img = document.querySelector('[data-image]');
    var size = document.querySelector('[data-image-size]');
    if (!img) return;
    imageState.zoom = 1;
    imageState.rotate = 0;
    img.src = resource.src;
    img.alt = resource.title;
    applyImageTransform();
    if (size) {
      var parts = [];
      if (resource.dimensions) parts.push(resource.dimensions);
      parts.push('JPG');
      size.textContent = parts.join(' · ');
    }
  }

  function formatTime(seconds) {
    var m = Math.floor(seconds / 60);
    var s = Math.round(seconds % 60);
    return m + ':' + (s < 10 ? '0' + s : String(s));
  }

  function pdfLib() {
    if (!preview.pdfLib) {
      preview.pdfLib = import('./vendor/pdfjs/pdf.min.mjs').then(function (lib) {
        lib.GlobalWorkerOptions.workerSrc = './resources/vendor/pdfjs/pdf.worker.min.mjs';
        return lib;
      });
    }
    return preview.pdfLib;
  }

  function renderPdfPage() {
    if (!preview.pdfDoc) return;
    var canvas = document.querySelector('[data-pdf-canvas]');
    var pageLabel = document.querySelector('[data-pdf-page]');
    var totalLabel = document.querySelector('[data-pdf-total]');
    var zoomLabel = document.querySelector('[data-pdf-zoom-value]');
    if (!canvas) return;

    preview.pdfDoc.getPage(preview.pdfPage).then(function (page) {
      var stage = canvas.parentElement;
      var baseViewport = page.getViewport({ scale: 1 });
      var available = Math.max(320, (stage ? stage.clientWidth : 800) - 48);
      var scale = preview.pdfFit ? available / baseViewport.width : preview.pdfScale;
      var viewport = page.getViewport({ scale: scale });
      var ratio = window.devicePixelRatio || 1;
      canvas.width = Math.floor(viewport.width * ratio);
      canvas.height = Math.floor(viewport.height * ratio);
      canvas.style.width = Math.floor(viewport.width) + 'px';
      canvas.style.height = Math.floor(viewport.height) + 'px';
      var ctx = canvas.getContext('2d');
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      page.render({ canvasContext: ctx, viewport: viewport });
      if (pageLabel) pageLabel.textContent = String(preview.pdfPage);
      if (totalLabel) totalLabel.textContent = String(preview.pdfDoc.numPages);
      if (zoomLabel) zoomLabel.textContent = Math.round(scale * 100) + '%';
      var loading = document.querySelector('[data-pdf-loading]');
      if (loading) loading.hidden = true;
    });
  }

  function mountPdf(resource) {
    var loading = document.querySelector('[data-pdf-loading]');
    var outline = document.querySelector('[data-pdf-outline]');
    if (outline) outline.hidden = true;
    if (loading) loading.hidden = false;
    preview.pdfPage = 1;
    preview.pdfFit = true;

    pdfLib()
      .then(function (lib) {
        return lib.getDocument({
          url: resource.src,
          cMapUrl: './resources/vendor/pdfjs/cmaps/',
          cMapPacked: true,
          standardFontDataUrl: './resources/vendor/pdfjs/standard_fonts/',
        }).promise;
      })
      .then(function (doc) {
        if (preview.key !== resource.key) {
          doc.destroy();
          return;
        }
        preview.pdfDoc = doc;
        renderPdfPage();
        renderOutline(doc);
      })
      .catch(function () {
        if (loading) loading.textContent = 'PDF 加载失败，可下载后查看。';
      });
  }

  function renderOutline(doc) {
    var panel = document.querySelector('[data-pdf-outline]');
    var toggle = document.querySelector('[data-pdf-outline-toggle]');
    if (!panel || !toggle) return;
    doc.getOutline().then(function (outline) {
      panel.textContent = '';
      if (!outline || !outline.length) {
        toggle.hidden = true;
        return;
      }
      toggle.hidden = false;
      var flat = [];
      outline.forEach(function (item) {
        flat.push({ title: item.title, dest: item.dest, child: false });
        if (item.items && item.items.length) {
          item.items.slice(0, 8).forEach(function (child) {
            flat.push({ title: child.title, dest: child.dest, child: true });
          });
        }
      });
      flat.forEach(function (item) {
        var button = document.createElement('button');
        button.type = 'button';
        button.className = 'rsc-outline-item' + (item.child ? ' rsc-outline-item--child' : '');
        button.textContent = item.title;
        button.addEventListener('click', function () {
          doc.getDestination(item.dest).then(function (dest) {
            if (!dest) return;
            return doc.getPageIndex(dest[0]);
          }).then(function (index) {
            if (typeof index === 'number') {
              preview.pdfPage = index + 1;
              renderPdfPage();
              panel.hidden = true;
            }
          }).catch(function () {});
        });
        panel.appendChild(button);
      });
    });
  }

  function mountOffice(resource) {
    var iframe=document.querySelector('[data-office]');
    var loading=document.querySelector('[data-office-loading]'),fallback=document.querySelector('[data-office-fallback]');
    if(!iframe)return;
    if(loading)loading.hidden=true;if(fallback)fallback.hidden=true;
    var url=new URL('./resources/office-viewer/index.html',location.href);
    url.searchParams.set('src',new URL(resource.src,location.href).href);url.searchParams.set('type',resource.type);url.searchParams.set('title',resource.title);
    iframe.title=resource.title+' · 原文件在线预览';
    iframe.setAttribute('sandbox','allow-scripts allow-same-origin allow-downloads');
    iframe.src=url.href;
  }

  /* ------------------------------------------------------------------ 事件绑定 */

  function bind() {
    window.addEventListener('message',function(event){
      var frame=document.querySelector('[data-office]');
      if(event.origin!==location.origin||!frame||event.source!==frame.contentWindow||event.data?.kind!=='course-office-preview')return;
      if(event.data.state==='close')closePreview();
    });
    document.querySelector('[data-search-form]').addEventListener('submit',function(event){event.preventDefault();state.q=el.searchInput.value.trim().toLowerCase();render();writeUrl();});
    document.querySelectorAll('[data-phase-tab]').forEach(function(tab){tab.addEventListener('click',function(){state.phase=state.phase===tab.dataset.phaseTab?'all':tab.dataset.phaseTab;render();writeUrl();});});
    document.querySelectorAll('[data-task-link]').forEach(function(link){link.addEventListener('click',function(event){
      if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
      event.preventDefault();state.task=link.dataset.taskLink;state.phase='all';state.type='all';state.q='';state.preview=null;render();writeUrl();
    });});
    document.querySelector('[data-library-reset]').addEventListener('click',function(){state.phase=state.type='all';state.q='';render();writeUrl();el.searchInput.focus();});
    document.querySelectorAll('[data-task-select]').forEach(select => {
      select.addEventListener('change', () => location.assign('./任务_' + select.value + '.html'));
    });
    document.querySelector('[data-phase-select]').addEventListener('change', event => {
      state.phase = event.target.value;
      render();
      writeUrl();
    });
    document.querySelector('[data-clear]').addEventListener('click', () => {
      state.phase = state.type = 'all';
      state.q = '';
      render();
      writeUrl();
      el.searchInput.focus();
    });

    el.chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        state.type = chip.getAttribute('data-type-filter') || 'all';
        render();
        writeUrl();
      });
    });

    if (el.searchInput) {
      document.addEventListener('keydown', function (event) {
        var isK = (event.key === 'k' || event.key === 'K') && (event.metaKey || event.ctrlKey);
        if (isK && state.task) {
          event.preventDefault();
          el.searchInput.focus();
          el.searchInput.select();
        }
      });
    }

    if (el.sortSelect) {
      el.sortSelect.addEventListener('change', function () {
        state.sort = el.sortSelect.value;
        applySort();
        render();
        writeUrl();
      });
    }

    document.addEventListener('click', function (event) {
      var target = event.target.closest ? event.target.closest('[data-preview]') : null;
      if (!target) return;
      event.preventDefault();
      openPreview(target.getAttribute('data-preview'), target);
    });

    if (el.modalClose) el.modalClose.addEventListener('click', closePreview);
    if (el.backdrop) el.backdrop.addEventListener('click', closePreview);
    if (el.modalPrev) el.modalPrev.addEventListener('click', function () { stepPreview(-1); });
    if (el.modalNext) el.modalNext.addEventListener('click', function () { stepPreview(1); });

    document.addEventListener('keydown', function (event) {
      if (!el.modal || el.modal.hidden) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        closePreview();
      } else if (event.key === 'ArrowLeft' && event.target.tagName !== 'VIDEO') {
        stepPreview(-1);
      } else if (event.key === 'ArrowRight' && event.target.tagName !== 'VIDEO') {
        stepPreview(1);
      }
    });

    // 图片工具条
    var zoomIn = document.querySelector('[data-zoom-in]');
    var zoomOut = document.querySelector('[data-zoom-out]');
    var zoomFit = document.querySelector('[data-zoom-fit]');
    var rotate = document.querySelector('[data-rotate]');
    if (zoomIn) zoomIn.addEventListener('click', function () {
      imageState.zoom = Math.min(4, imageState.zoom + 0.25);
      applyImageTransform();
    });
    if (zoomOut) zoomOut.addEventListener('click', function () {
      imageState.zoom = Math.max(0.25, imageState.zoom - 0.25);
      applyImageTransform();
    });
    if (zoomFit) zoomFit.addEventListener('click', function () {
      imageState.zoom = 1;
      imageState.rotate = 0;
      applyImageTransform();
    });
    if (rotate) rotate.addEventListener('click', function () {
      imageState.rotate = (imageState.rotate + 90) % 360;
      applyImageTransform();
    });

    // PDF 工具条
    var pdfPrev = document.querySelector('[data-pdf-prev]');
    var pdfNext = document.querySelector('[data-pdf-next]');
    var pdfZoomIn = document.querySelector('[data-pdf-zoom-in]');
    var pdfZoomOut = document.querySelector('[data-pdf-zoom-out]');
    var pdfFitBtn = document.querySelector('[data-pdf-fit]');
    var outlineToggle = document.querySelector('[data-pdf-outline-toggle]');
    if (pdfPrev) pdfPrev.addEventListener('click', function () {
      if (preview.pdfPage > 1) {
        preview.pdfPage -= 1;
        renderPdfPage();
      }
    });
    if (pdfNext) pdfNext.addEventListener('click', function () {
      if (preview.pdfDoc && preview.pdfPage < preview.pdfDoc.numPages) {
        preview.pdfPage += 1;
        renderPdfPage();
      }
    });
    if (pdfZoomIn) pdfZoomIn.addEventListener('click', function () {
      preview.pdfFit = false;
      preview.pdfScale = Math.min(3, (preview.pdfScale || 1) + 0.2);
      renderPdfPage();
    });
    if (pdfZoomOut) pdfZoomOut.addEventListener('click', function () {
      preview.pdfFit = false;
      preview.pdfScale = Math.max(0.4, (preview.pdfScale || 1) - 0.2);
      renderPdfPage();
    });
    if (pdfFitBtn) pdfFitBtn.addEventListener('click', function () {
      preview.pdfFit = true;
      renderPdfPage();
    });
    if (outlineToggle) outlineToggle.addEventListener('click', function () {
      var panel = document.querySelector('[data-pdf-outline]');
      if (panel) panel.hidden = !panel.hidden;
    });

    window.addEventListener('resize', function () {
      if (preview.pdfDoc && preview.pdfFit && el.modal && !el.modal.hidden) renderPdfPage();
    });
  }

  /* ------------------------------------------------------------------ 启动 */

  readUrl();
  if (el.sortSelect) el.sortSelect.value = state.sort;
  applySort();
  render();
  bind();
  writeUrl();

  if (state.preview) {
    var card = Array.from(document.querySelectorAll('.rsc-card')).find(item => item.dataset.key === state.preview);
    openPreview(state.preview, card ? card.querySelector('[data-preview]') : null);
  }
})();
