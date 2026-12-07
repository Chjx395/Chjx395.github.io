(() => {
  'use strict';
  const data = window.INTRIADAPT;
  const $ = id => document.getElementById(id);
  const menu = document.querySelector('.menu-toggle');
  const nav = $('main-nav');
  menu.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') !== 'true';
    menu.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
  });
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    menu.setAttribute('aria-expanded', 'false'); nav.classList.remove('is-open');
  }));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') { menu.setAttribute('aria-expanded', 'false'); nav.classList.remove('is-open'); }
  });

  // Native tab semantics, including keyboard navigation.
  function tabs(group, callback) {
    const buttons = [...group.querySelectorAll('[role=tab]')];
    function choose(button) {
      buttons.forEach(b => { b.setAttribute('aria-selected', String(b === button)); b.tabIndex = b === button ? 0 : -1; });
      callback(button);
    }
    buttons.forEach((button, i) => {
      button.addEventListener('click', () => choose(button));
      button.addEventListener('keydown', event => {
        let next;
        if (event.key === 'ArrowRight') next = (i + 1) % buttons.length;
        if (event.key === 'ArrowLeft') next = (i + buttons.length - 1) % buttons.length;
        if (event.key === 'Home') next = 0;
        if (event.key === 'End') next = buttons.length - 1;
        if (next !== undefined) { event.preventDefault(); choose(buttons[next]); buttons[next].focus(); }
      });
    });
  }

  let sceneId = 'Metropolis';
  function renderComparison() {
    const sample = data.comparisons.find(s => s.id === sceneId);
    const kind = $('error-kind').value;
    const metric = sample.metrics[kind];
    $('comparison-rgb').src = sample.rgb;
    $('comparison-rgb').alt = `Held-out ${sample.title.toLowerCase()} example from ${sample.dataset}`;
    $('comparison-before').src = metric.baseline;
    $('comparison-after').src = metric.ours;
    const label = kind === 'depth' ? 'metric depth error' : 'pre-reprojection ray-angle error';
    $('comparison-before').alt = `MoGe2 ${label} map for ${sample.dataset}`;
    $('comparison-after').alt = `IntriAdapt ${label} map for ${sample.dataset}`;
    $('mae-baseline').textContent = `MAE ${metric.baseline_mae.toFixed(2)} ${metric.unit}`;
    $('mae-ours').textContent = `MAE ${metric.ours_mae.toFixed(2)} ${metric.unit}`;
    $('scene-dataset').textContent = sample.dataset;
    $('comparison-panel').setAttribute('aria-labelledby', `scene-${sceneId}`);
    $('comparison-note').textContent = kind === 'depth'
      ? 'Depth MAE (m), without scale/shift alignment. Shared log color scale; black = invalid.'
      : 'Ray MAE (°), before final reprojection. Shared linear color scale; black = invalid.';
  }
  tabs(document.querySelector('.scene-tabs'), button => { sceneId = button.dataset.scene; renderComparison(); });
  $('error-kind').addEventListener('change', renderComparison);
  function setReveal(value) {
    const pct = Math.round(Math.max(0, Math.min(100, value)));
    $('comparison-slider').value = String(pct);
    $('comparison-images').style.setProperty('--split', `${100 - pct}%`);
    $('slider-value').textContent = `${pct}%`;
    $('comparison-slider').setAttribute('aria-valuetext', `${pct} percent adapted result visible`);
  }
  $('comparison-slider').addEventListener('input', event => setReveal(Number(event.target.value)));
  const canvas = $('comparison-images');
  let dragging = false;
  function moveDivider(event) { const box = canvas.getBoundingClientRect(); setReveal(100 - (event.clientX - box.left) / box.width * 100); }
  canvas.addEventListener('pointerdown', event => { dragging = true; canvas.setPointerCapture(event.pointerId); moveDivider(event); });
  canvas.addEventListener('pointermove', event => { if (dragging) moveDivider(event); });
  canvas.addEventListener('pointerup', () => { dragging = false; });
  canvas.addEventListener('pointercancel', () => { dragging = false; });

  function renderResults(protocol) {
    const result = data.results[protocol];
    $('result-panel').setAttribute('aria-labelledby', `protocol-${protocol}`);
    $('benchmark-label').textContent = result.label;
    $('protocol-note').textContent = result.note;
    $('table-caption').textContent = result.caption;
    const body = $('benchmark-body');
    body.replaceChildren();
    result.rows.forEach(row => {
      const tr = document.createElement('tr');
      if (row.ours) tr.className = 'our-row';
      const th = document.createElement('th'); th.scope = 'row'; th.textContent = row.method; tr.append(th);
      [row.point, row.depth, row.rank].forEach(value => {
        const cell = document.createElement('td'); cell.textContent = value === null ? '—' : value.toFixed(2); tr.append(cell);
      });
      body.append(tr);
    });
  }
  tabs(document.querySelector('.result-tabs'), button => renderResults(button.dataset.protocol));
  renderResults('sequence');

  const dialog = $('figure-dialog');
  document.querySelectorAll('[data-zoom]').forEach(button => button.addEventListener('click', () => {
    const image = $('figure-full');
    image.src = `assets/figures/${button.dataset.zoom}.png`;
    image.alt = button.querySelector('img').alt;
    $('figure-caption').textContent = button.dataset.caption;
    $('figure-pdf').href = `assets/figures/${button.dataset.zoom}.pdf`;
    dialog.showModal(); document.body.classList.add('dialog-open');
  }));
  $('close-figure').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => document.body.classList.remove('dialog-open'));

  $('copy-citation').addEventListener('click', async () => {
    const button = $('copy-citation');
    try {
      await navigator.clipboard.writeText($('bibtex').textContent);
      button.textContent = 'Copied'; $('copy-status').textContent = 'BibTeX copied to clipboard.';
      setTimeout(() => { button.textContent = 'Copy BibTeX'; }, 2500);
    } catch {
      const range = document.createRange(); range.selectNodeContents($('bibtex'));
      const selection = window.getSelection(); selection.removeAllRanges(); selection.addRange(range);
      button.textContent = 'Selected — copy manually'; $('copy-status').textContent = 'Clipboard unavailable. Citation selected; use your copy shortcut.';
    }
  });

  // Keep navigation useful while reading without changing the URL or stealing focus.
  const sections = [...document.querySelectorAll('section[id]')].filter(s => nav.querySelector(`a[href="#${s.id}"]`));
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          nav.querySelectorAll('a').forEach(a => a.removeAttribute('aria-current'));
          nav.querySelector(`a[href="#${entry.target.id}"]`)?.setAttribute('aria-current', 'location');
        }
      });
    }, { rootMargin: '-15% 0px -60% 0px' });
    sections.forEach(s => observer.observe(s));
  }
})();
