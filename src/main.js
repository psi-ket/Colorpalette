import chroma from 'https://esm.sh/chroma-js@3.2.0';
import { generatePalette, shufflePalette, MODES } from './color-engine.js';

// ─── State ──────────────────────────────────────────────────────
const state = {
  palette: [],
  mode: 'analogous',
  count: 5,
  favorites: [],
  drawerOpen: false,
  viewMode: 'cards',
  previewMode: 'figure',
  compareOpen: false,
  inkscapePath: '',
  inkscapeDirHandle: null,
  theme: 'light',
};

// ─── DOM References ─────────────────────────────────────────────
const $ = id => document.getElementById(id);
const paletteGrid = $('paletteGrid');
const generateBtn = $('generateBtn');
const shuffleBtn = $('shuffleBtn');
const harmonyMode = $('harmonyMode');
const colorCount = $('colorCount');
const countDisplay = $('countDisplay');
const themeToggle = $('themeToggle');
const sunIcon = document.querySelector('.sun-icon');
const moonIcon = document.querySelector('.moon-icon');
const toastEl = $('toast');
const favoritesToggle = $('favoritesToggle');
const favoritesDrawer = $('favoritesDrawer');
const drawerOverlay = $('drawerOverlay');
const closeDrawerBtn = $('closeDrawer');
const favoritesList = $('favoritesList');
const favoritesEmpty = $('favoritesEmpty');
const favCount = $('favCount');
const previewContent = $('previewContent');
const compareToggle = $('compareToggle');
const comparePanel = $('comparePanel');
const compareStrip = $('compareStrip');
const compareGrid = $('compareGrid');
const compareDetails = $('compareDetails');
const helpBtn = $('helpBtn');
const helpModal = $('helpModal');
const helpModalBody = $('helpModalBody');
const harmonyInfoModal = $('harmonyInfoModal');
const harmonyInfoBody = $('harmonyInfoBody');
const exportBtn = $('exportBtn');
const exportMenu = $('exportMenu');
const downloadGplBtn = $('downloadGpl');
const quickExportBtn = $('quickExportInkscape');
const configureInkscapeBtn = $('configureInkscape');
const inkscapeModal = $('inkscapeModal');
const inkscapePathInput = $('inkscapePath');
const inkscapePathSave = $('inkscapePathSave');
const inkscapePathReset = $('inkscapePathReset');
const inkscapePathStatus = $('inkscapePathStatus');

// ─── Icons ──────────────────────────────────────────────────────
const ICONS = {
  lock: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>`,
  unlock: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 9.9-1"></path></svg>`,
  copy: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>`,
  bookmark: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>`,
  bookmarkFilled: `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>`,
  trash: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>`,
};

// ─── Init ───────────────────────────────────────────────────────
function init() {
  initTheme();
  loadFavorites();
  loadInkscapePath();
  generate();
  bindEvents();
  renderHelpContent();
  renderHarmonyInfo();
}

// ─── Events ─────────────────────────────────────────────────────
function bindEvents() {
  generateBtn.addEventListener('click', generate);
  shuffleBtn.addEventListener('click', shuffle);
  themeToggle.addEventListener('click', toggleTheme);

  harmonyMode.addEventListener('change', e => {
    state.mode = e.target.value;
    generate();
  });

  colorCount.addEventListener('input', e => {
    state.count = parseInt(e.target.value);
    countDisplay.textContent = state.count;
    generate();
  });

  document.addEventListener('keydown', e => {
    if (e.code === 'Space' && e.target === document.body) {
      e.preventDefault();
      generate();
    }
    if (e.code === 'Escape') {
      closeAllModals();
    }
  });

  favoritesToggle.addEventListener('click', toggleDrawer);
  closeDrawerBtn.addEventListener('click', toggleDrawer);
  drawerOverlay.addEventListener('click', toggleDrawer);

  // View modes
  document.querySelectorAll('.view-mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.viewMode = btn.dataset.view;
      document.querySelectorAll('.view-mode-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      paletteGrid.className = `palette-view view-${state.viewMode}`;
      renderPalette();
    });
  });

  // Preview tabs
  document.querySelectorAll('.preview-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      state.previewMode = tab.dataset.preview;
      document.querySelectorAll('.preview-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      renderPreview();
    });
  });

  // Compare toggle
  compareToggle.addEventListener('click', () => {
    state.compareOpen = !state.compareOpen;
    compareToggle.classList.toggle('active', state.compareOpen);
    comparePanel.style.display = state.compareOpen ? 'block' : 'none';
    if (state.compareOpen) renderCompare();
  });

  // Help modal
  helpBtn.addEventListener('click', () => {
    helpModal.style.display = 'flex';
  });
  helpModal.addEventListener('click', e => {
    if (e.target === helpModal) helpModal.style.display = 'none';
  });
  helpModal.querySelector('.modal-close').addEventListener('click', () => {
    helpModal.style.display = 'none';
  });

  // Harmony info modal
  document.querySelector('.info-btn[data-info="harmony"]').addEventListener('click', e => {
    e.preventDefault();
    e.stopPropagation();
    harmonyInfoModal.style.display = 'flex';
  });
  harmonyInfoModal.addEventListener('click', e => {
    if (e.target === harmonyInfoModal) harmonyInfoModal.style.display = 'none';
  });
  harmonyInfoModal.querySelector('.modal-close').addEventListener('click', () => {
    harmonyInfoModal.style.display = 'none';
  });

  // Export dropdown
  exportBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const dd = exportBtn.closest('.export-dropdown');
    dd.classList.toggle('open');
  });
  document.addEventListener('click', (e) => {
    const dd = document.querySelector('.export-dropdown');
    if (dd && !dd.contains(e.target)) dd.classList.remove('open');
  });
  downloadGplBtn.addEventListener('click', () => {
    downloadGplFile();
    document.querySelector('.export-dropdown').classList.remove('open');
  });
  quickExportBtn.addEventListener('click', () => {
    quickExportToInkscape();
    document.querySelector('.export-dropdown').classList.remove('open');
  });
  configureInkscapeBtn.addEventListener('click', () => {
    document.querySelector('.export-dropdown').classList.remove('open');
    pickInkscapeDirectory();
  });

  // Inkscape config modal
  inkscapeModal.addEventListener('click', e => {
    if (e.target === inkscapeModal) inkscapeModal.style.display = 'none';
  });
  inkscapeModal.querySelector('.modal-close').addEventListener('click', () => {
    inkscapeModal.style.display = 'none';
  });
  inkscapePathSave.addEventListener('click', async () => {
    // Pick directory via native folder picker
    await pickInkscapeDirectory();
  });
  inkscapePathReset.addEventListener('click', async () => {
    // Clear saved handle
    state.inkscapeDirHandle = null;
    state.inkscapePath = '';
    localStorage.removeItem('chromapalette_inkscape_path');
    await clearInkscapeDirHandle();
    inkscapePathInput.value = '';
    inkscapePathStatus.textContent = '✓ Cleared. Click "Pick Folder" to choose a new directory.';
    inkscapePathStatus.className = 'inkscape-path-status success';
  });
}

function closeAllModals() {
  helpModal.style.display = 'none';
  harmonyInfoModal.style.display = 'none';
  inkscapeModal.style.display = 'none';
  if (state.drawerOpen) toggleDrawer();
}

// ─── Theme Toggling ─────────────────────────────────────────────
function initTheme() {
  const saved = localStorage.getItem('chromapalette_theme');
  if (saved) {
    state.theme = saved;
  } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
    state.theme = 'dark';
  } else {
    state.theme = 'light';
  }
  applyTheme(state.theme);
}

function toggleTheme() {
  state.theme = state.theme === 'light' ? 'dark' : 'light';
  localStorage.setItem('chromapalette_theme', state.theme);
  applyTheme(state.theme);
}

function applyTheme(theme) {
  if (theme === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
    if (sunIcon) sunIcon.style.display = 'block';
    if (moonIcon) moonIcon.style.display = 'none';
  } else {
    document.documentElement.removeAttribute('data-theme');
    if (sunIcon) sunIcon.style.display = 'none';
    if (moonIcon) moonIcon.style.display = 'block';
  }
}

// ─── Generate / Shuffle ─────────────────────────────────────────
function generate() {
  const locked = [];
  for (let i = 0; i < state.count; i++) {
    const existing = state.palette[i];
    locked.push(existing && existing.locked ? existing.hex : null);
  }
  const hexes = generatePalette(state.mode, state.count, locked);
  state.palette = hexes.map((hex, i) => ({
    hex: hex.toUpperCase(),
    locked: (state.palette[i] && state.palette[i].locked) || false,
    saved: isSaved(hex),
  }));
  renderPalette();
  renderPreview();
  if (state.compareOpen) renderCompare();
}

function shuffle() {
  const locked = [];
  for (let i = 0; i < state.count; i++) {
    const existing = state.palette[i];
    locked.push(existing && existing.locked ? existing.hex : null);
  }
  const hexes = shufflePalette(state.count, locked);
  state.palette = hexes.map((hex, i) => ({
    hex: hex.toUpperCase(),
    locked: (state.palette[i] && state.palette[i].locked) || false,
    saved: isSaved(hex),
  }));
  renderPalette();
  renderPreview();
  if (state.compareOpen) renderCompare();
}

// ─── Render Palette ─────────────────────────────────────────────
function renderPalette() {
  paletteGrid.innerHTML = '';
  state.palette.forEach((color, index) => {
    const card = document.createElement('div');
    card.className = 'swatch-card';
    card.style.animationDelay = `${index * 60}ms`;

    const textColor = chroma(color.hex).luminance() > 0.4 ? '#101018' : '#ffffff';

    card.innerHTML = `
      <div class="swatch-color" style="background-color: ${color.hex}" data-index="${index}" title="Click to copy ${color.hex}">
        <div class="click-hint" style="color: ${textColor}"><span>Click to Copy</span></div>
      </div>
      <div class="swatch-info">
        <div class="swatch-hex-row">
          <span class="swatch-hex" data-hex="${color.hex}" title="Click to copy">${color.hex}</span>
          <div class="swatch-actions">
            <button class="swatch-action lock-btn ${color.locked ? 'locked' : ''}" data-index="${index}" title="${color.locked ? 'Unlock' : 'Lock'}" aria-label="${color.locked ? 'Unlock' : 'Lock'} color">
              ${color.locked ? ICONS.lock : ICONS.unlock}
            </button>
            <button class="swatch-action copy-btn" data-hex="${color.hex}" title="Copy hex" aria-label="Copy hex">
              ${ICONS.copy}
            </button>
            <button class="swatch-action save-btn ${color.saved ? 'saved' : ''}" data-index="${index}" title="${color.saved ? 'Unsave' : 'Save'}" aria-label="${color.saved ? 'Remove' : 'Save'}">
              ${color.saved ? ICONS.bookmarkFilled : ICONS.bookmark}
            </button>
          </div>
        </div>
      </div>
    `;

    card.querySelector('.swatch-color').addEventListener('click', () => copyToClipboard(color.hex));
    card.querySelector('.swatch-hex').addEventListener('click', () => copyToClipboard(color.hex));
    card.querySelector('.lock-btn').addEventListener('click', () => toggleLock(index));
    card.querySelector('.copy-btn').addEventListener('click', () => copyToClipboard(color.hex));
    card.querySelector('.save-btn').addEventListener('click', () => toggleSave(index));
    paletteGrid.appendChild(card);
  });
}

function toggleLock(i) {
  state.palette[i].locked = !state.palette[i].locked;
  renderPalette();
}

async function copyToClipboard(hex) {
  try {
    await navigator.clipboard.writeText(hex);
    showToast(`Copied ${hex}`, hex);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = hex;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    showToast(`Copied ${hex}`, hex);
  }
}

let toastTimer = null;
function showToast(msg, hex = null) {
  clearTimeout(toastTimer);
  toastEl.innerHTML = `${hex ? `<span class="toast-color" style="background:${hex}"></span>` : ''}${msg}`;
  toastEl.classList.add('show');
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2000);
}

// ─── Favorites ──────────────────────────────────────────────────
function isSaved(hex) {
  return state.favorites.some(f => f.hex.toUpperCase() === hex.toUpperCase());
}

function toggleSave(index) {
  const color = state.palette[index];
  const ei = state.favorites.findIndex(f => f.hex.toUpperCase() === color.hex.toUpperCase());
  if (ei >= 0) {
    state.favorites.splice(ei, 1);
    color.saved = false;
    showToast('Removed from favorites');
  } else {
    state.favorites.push({ hex: color.hex, timestamp: Date.now() });
    color.saved = true;
    showToast('Saved to favorites', color.hex);
  }
  saveFavorites(); renderPalette(); renderFavorites();
}

function removeFavorite(i) {
  const removed = state.favorites.splice(i, 1)[0];
  state.palette.forEach(c => {
    if (c.hex.toUpperCase() === removed.hex.toUpperCase()) c.saved = false;
  });
  saveFavorites(); renderPalette(); renderFavorites();
  showToast('Removed from favorites');
}

function saveFavorites() {
  localStorage.setItem('chromapalette_favorites', JSON.stringify(state.favorites));
  updateFavBadge();
}

function loadFavorites() {
  try {
    const d = localStorage.getItem('chromapalette_favorites');
    if (d) state.favorites = JSON.parse(d);
  } catch { state.favorites = []; }
  updateFavBadge();
}

function updateFavBadge() {
  if (state.favorites.length > 0) {
    favCount.textContent = state.favorites.length;
    favCount.style.display = 'inline-flex';
  } else {
    favCount.style.display = 'none';
  }
}

function toggleDrawer() {
  state.drawerOpen = !state.drawerOpen;
  favoritesDrawer.classList.toggle('open', state.drawerOpen);
  drawerOverlay.classList.toggle('show', state.drawerOpen);
  if (state.drawerOpen) renderFavorites();
}

function renderFavorites() {
  if (!state.favorites.length) {
    favoritesList.style.display = 'none';
    favoritesEmpty.style.display = 'flex';
    return;
  }
  favoritesList.style.display = 'block';
  favoritesEmpty.style.display = 'none';
  favoritesList.innerHTML = '';
  state.favorites.forEach((fav, i) => {
    const item = document.createElement('div');
    item.className = 'fav-item';
    item.style.animationDelay = `${i * 40}ms`;
    item.innerHTML = `
      <div class="fav-color" style="background:${fav.hex}"></div>
      <div class="fav-details"><div class="fav-hex">${fav.hex}</div></div>
      <div class="fav-actions">
        <button class="fav-action copy-fav" title="Copy">${ICONS.copy}</button>
        <button class="fav-action remove-fav" title="Remove">${ICONS.trash}</button>
      </div>`;
    item.querySelector('.copy-fav').addEventListener('click', () => copyToClipboard(fav.hex));
    item.querySelector('.remove-fav').addEventListener('click', () => removeFavorite(i));
    favoritesList.appendChild(item);
  });
}

// ═══ COMPARE VIEW ═══════════════════════════════════════════════
function renderCompare() {
  const colors = state.palette.map(c => c.hex);

  // Strip — all colors side by side
  compareStrip.innerHTML = colors.map(c =>
    `<div style="background:${c}" title="${c}"></div>`
  ).join('');

  // Color detail cards
  compareGrid.innerHTML = colors.map(c => {
    const col = chroma(c);
    const [h, s, l] = col.hsl();
    const [r, g, b] = col.rgb();
    const lum = col.luminance().toFixed(3);
    return `
      <div class="compare-card">
        <div class="compare-swatch" style="background:${c}"></div>
        <div class="compare-label">${c}</div>
        <div class="compare-meta">
          <span>RGB: ${r}, ${g}, ${b}</span>
          <span>HSL: ${isNaN(h) ? 0 : Math.round(h)}°, ${Math.round((s || 0) * 100)}%, ${Math.round((l || 0) * 100)}%</span>
          <span>Luminance: ${lum}</span>
        </div>
      </div>`;
  }).join('');

  // Contrast ratios between adjacent pairs
  const details = [];
  for (let i = 0; i < colors.length - 1; i++) {
    const ratio = chroma.contrast(colors[i], colors[i + 1]).toFixed(2);
    const pass = ratio >= 4.5;
    details.push(`
      <span class="contrast-badge ${pass ? 'contrast-pass' : 'contrast-fail'}">
        ${colors[i].slice(0, 4)}…/${colors[i + 1].slice(0, 4)}… ${ratio}:1 ${pass ? '✓ AA' : '✗'}
      </span>`);
  }
  // Contrast of first color vs white and black
  const vsWhite = chroma.contrast(colors[0], '#fff').toFixed(2);
  const vsBlack = chroma.contrast(colors[0], '#000').toFixed(2);
  details.push(`<span class="contrast-badge contrast-pass">vs White ${vsWhite}:1</span>`);
  details.push(`<span class="contrast-badge contrast-pass">vs Black ${vsBlack}:1</span>`);
  compareDetails.innerHTML = details.join('');
}

// ═══ PREVIEW RENDERERS ══════════════════════════════════════════
function renderPreview() {
  const colors = state.palette.map(c => c.hex);
  switch (state.previewMode) {
    case 'figure': renderFigurePreview(colors); break;
    case 'poster': renderAcademicPoster(colors); break;
    case 'slides': renderSlidesPreview(colors); break;
  }
}

// ─── Scientific Figure ──────────────────────────────────────────
function renderFigurePreview(colors) {
  const barH = colors.map(() => 20 + Math.random() * 75);
  const labels = ['Control', 'Exp. A', 'Exp. B', 'Exp. C', 'Exp. D', 'Exp. E', 'Exp. F', 'Exp. G', 'Exp. H', 'Exp. I'];

  // Scatter plot points
  let scatterPts = '';
  colors.forEach((c, ci) => {
    for (let j = 0; j < 8; j++) {
      const x = 25 + Math.random() * 250;
      const y = 10 + Math.random() * 155;
      scatterPts += `<circle cx="${x}" cy="${y}" r="4" fill="${c}" opacity="0.7"/>`;
    }
  });

  // Axis lines for scatter
  let scatterAxes = `
    <line x1="20" y1="170" x2="280" y2="170" stroke="rgba(255,255,255,0.1)" stroke-width="1"/>
    <line x1="20" y1="0" x2="20" y2="170" stroke="rgba(255,255,255,0.1)" stroke-width="1"/>
    <text x="150" y="187" class="fig-axis-label" text-anchor="middle">Variable X</text>
    <text x="8" y="90" class="fig-axis-label" text-anchor="middle" transform="rotate(-90, 8, 90)">Variable Y</text>
  `;

  // Line chart: multiple series
  let linePaths = '';
  colors.forEach((c, ci) => {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const x = 25 + (i / 9) * 255;
      const y = 30 + Math.random() * 130 + ci * 2;
      pts.push(`${x},${y}`);
    }
    linePaths += `<polyline points="${pts.join(' ')}" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" opacity="0.8"/>`;
  });

  const legend = colors.map((c, i) =>
    `<span class="fig-legend-item"><span class="fig-legend-dot" style="background:${c}"></span>Series ${i + 1}</span>`
  ).join('');

  previewContent.innerHTML = `
    <div class="preview-figure">
      <div class="fig-title">Figure 1: Comparison of experimental conditions</div>
      <div class="fig-container">
        <div class="fig-chart-box">
          <h3>(a) Mean values by condition</h3>
          <div class="fig-bar-chart">
            ${colors.map((c, i) => `
              <div class="fig-bar-col">
                <div class="fig-bar" style="background:${c}; height:${barH[i]}%; opacity:0.85;"></div>
                <span class="fig-bar-label">${labels[i] || `E${i}`}</span>
              </div>`).join('')}
          </div>
        </div>
        <div class="fig-chart-box">
          <h3>(b) Distribution scatter plot</h3>
          <svg class="fig-scatter-svg" viewBox="0 0 300 195">
            ${scatterAxes}${scatterPts}
          </svg>
        </div>
      </div>
      <div class="fig-chart-box" style="width:100%">
        <h3>(c) Time series analysis</h3>
        <svg class="fig-line-svg" viewBox="0 0 300 170">
          <line x1="25" y1="165" x2="280" y2="165" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>
          <line x1="25" y1="0" x2="25" y2="165" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>
          ${[0, 1, 2, 3, 4].map(i => `<line x1="25" y1="${i * 40}" x2="280" y2="${i * 40}" stroke="rgba(255,255,255,0.03)" stroke-width="1"/>`).join('')}
          ${linePaths}
        </svg>
        <div class="fig-legend">${legend}</div>
      </div>
      <div class="fig-caption">Figure 1. Multi-panel visualization showing (a) mean response values across ${colors.length} experimental conditions, (b) bivariate scatter distribution, and (c) temporal trends. Error bars omitted for clarity. Colors represent distinct experimental groups (n = 30 per group).</div>
    </div>
  `;
}

// ─── Academic Poster ────────────────────────────────────────────
function renderAcademicPoster(colors) {
  const primary = colors[0];
  const secondary = colors[1] || colors[0];
  const tertiary = colors[2] || colors[0];

  // Mini bar chart for results section
  const miniBarH = colors.map(() => 20 + Math.random() * 70);
  const miniBars = colors.slice(0, Math.min(5, colors.length)).map((c, i) =>
    `<div style="flex:1; display:flex; flex-direction:column; align-items:center; height:100%; justify-content:flex-end;">
      <div style="width:100%; background:${c}; height:${miniBarH[i]}%; border-radius:2px 2px 0 0; opacity:0.85;"></div>
    </div>`
  ).join('');

  const strip = colors.map(c => `<div style="flex:1; background:${c}; height:4px;"></div>`).join('');

  previewContent.innerHTML = `
    <div class="preview-poster">
      <div class="acad-poster">
        <div style="display:flex; height:4px;">${strip}</div>
        <div class="acad-poster-header">
          <h2 style="color:${primary};">A Comparative Study of Color Harmony Models in Data Visualization for Scientific Communication</h2>
          <div class="authors">J. Smith¹, A. Chen², M. Patel¹, K. Nakamura³</div>
          <div class="affiliation">¹ Dept. of Computer Science, University of Cambridge &nbsp;·&nbsp; ² MIT Media Lab &nbsp;·&nbsp; ³ Kyoto University</div>
        </div>
        <div class="acad-poster-body">
          <div class="acad-section">
            <h3 style="border-color:${primary}; color:${primary};">Introduction</h3>
            <p>Effective color selection in scientific figures directly impacts readability and interpretation accuracy. This study evaluates ${colors.length} harmony-based color models for multi-series data visualization.</p>
            <p>We compare analogous, complementary, and triadic color schemes across perceptual distinctiveness, colorblind accessibility, and aesthetic preference metrics.</p>
          </div>
          <div class="acad-section">
            <h3 style="border-color:${secondary}; color:${secondary};">Methods & Results</h3>
            <p>Participants (N=120) evaluated visualizations across ${colors.length} conditions. Mean distinctiveness scores by condition:</p>
            <div class="mini-chart" style="display:flex; gap:4px; align-items:flex-end; height:80px; border-bottom:1px solid rgba(255,255,255,0.06); padding-bottom:4px;">
              ${miniBars}
            </div>
            <p style="margin-top:8px; font-size:0.55rem;">p < 0.001 across all pairwise comparisons (Bonferroni corrected).</p>
          </div>
          <div class="acad-section">
            <h3 style="border-color:${tertiary}; color:${tertiary};">Conclusions</h3>
            <p>Harmony-based selection significantly improved perceptual distinctiveness (F(${colors.length - 1},${119})=14.3, p<.001, η²=.42).</p>
            <p>We recommend palette sizes of 5–7 colors for optimal discriminability in multi-series scientific figures.</p>
            <p style="margin-top:8px;"><strong style="color:${primary};">Key finding:</strong> Triadic harmonies outperformed complementary schemes by 23% in accurate data interpretation tasks.</p>
          </div>
        </div>
        <div style="display:flex; height:4px;">${strip}</div>
      </div>
    </div>
  `;
}

// ─── Presentation Slides ────────────────────────────────────────
function renderSlidesPreview(colors) {
  const primary = colors[0];
  const secondary = colors[1] || colors[0];
  const bgDark = chroma(primary).darken(3).desaturate(1).hex();
  const textOnBg = chroma(bgDark).luminance() > 0.3 ? '#101018' : '#e8e8f0';
  const titleColor = primary;

  const strip = colors.map(c => `<div style="background:${c}"></div>`).join('');

  const bullets = [
    'Enhanced perceptual distinctiveness across all participant groups',
    `Statistically significant improvement (p < 0.001, n = ${colors.length * 30})`,
    'Colorblind-safe combinations identified for 94% of palette configurations',
    'Mean task completion time reduced by 18% with harmonic palettes',
  ];

  // Mini pie
  let pieSegs = '';
  const vals = colors.map(() => 1 + Math.random() * 3);
  const total = vals.reduce((a, b) => a + b, 0);
  let cum = 0;
  vals.forEach((v, i) => {
    const angle = (v / total) * 360;
    const startA = cum - 90;
    const endA = cum + angle - 90;
    const sr = startA * Math.PI / 180;
    const er = endA * Math.PI / 180;
    const x1 = 70 + 55 * Math.cos(sr);
    const y1 = 70 + 55 * Math.sin(sr);
    const x2 = 70 + 55 * Math.cos(er);
    const y2 = 70 + 55 * Math.sin(er);
    const la = angle > 180 ? 1 : 0;
    pieSegs += `<path d="M 70 70 L ${x1} ${y1} A 55 55 0 ${la} 1 ${x2} ${y2} Z" fill="${colors[i]}" opacity="0.85" stroke="rgba(0,0,0,0.3)" stroke-width="0.5"/>`;
    cum += angle;
  });

  previewContent.innerHTML = `
    <div class="preview-slides">
      <div class="slide-frame" style="background: ${bgDark}; color: ${textOnBg};">
        <div class="slide-top-bar">${strip}</div>
        <div class="slide-header">
          <h2 style="color:${titleColor};">Results & Discussion</h2>
          <p>Color Harmony in Scientific Visualization — Study Findings</p>
        </div>
        <div class="slide-body">
          <div class="slide-data-col">
            ${bullets.map((b, i) =>
    `<div class="slide-bullet">
                <span class="slide-bullet-dot" style="background:${colors[i % colors.length]}"></span>
                <span>${b}</span>
              </div>`
  ).join('')}
          </div>
          <div class="slide-chart-col">
            <svg class="slide-mini-chart" viewBox="0 0 140 140">
              ${pieSegs}
              <circle cx="70" cy="70" r="25" fill="${bgDark}"/>
              <text x="70" y="68" text-anchor="middle" fill="${textOnBg}" font-size="8" font-weight="600" font-family="Inter">N=${colors.length * 30}</text>
              <text x="70" y="80" text-anchor="middle" fill="${textOnBg}" font-size="5" opacity="0.6" font-family="Inter">participants</text>
            </svg>
          </div>
        </div>
        <div class="slide-footer">
          <span>Smith et al. (2026) — International Conference on Visualization</span>
          <span>Slide 8/14</span>
        </div>
      </div>
    </div>
  `;
}

// ═══ HELP CONTENT ═══════════════════════════════════════════════
function renderHelpContent() {
  helpModalBody.innerHTML = `
    <p>ChromaPalette generates harmonious color palettes using color theory. Here's how to use it:</p>

    <div class="feature-grid">
      <div class="feature-item">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.2"/></svg>
        <span><strong>Generate</strong> — New palette using selected harmony</span>
      </div>
      <div class="feature-item">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/></svg>
        <span><strong>Shuffle</strong> — Random colors, ignoring harmony</span>
      </div>
      <div class="feature-item">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
        <span><strong>Lock</strong> — Keep a color fixed during generation</span>
      </div>
      <div class="feature-item">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
        <span><strong>Copy</strong> — Click hex code or swatch to copy</span>
      </div>
      <div class="feature-item">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
        <span><strong>Save</strong> — Bookmark colors to favorites</span>
      </div>
      <div class="feature-item">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="12" y1="3" x2="12" y2="21"/></svg>
        <span><strong>Compare</strong> — Side-by-side with RGB/HSL data</span>
      </div>
    </div>

    <h3>Keyboard Shortcuts</h3>
    <p><kbd>Space</kbd> — Generate new palette &nbsp;·&nbsp; <kbd>Esc</kbd> — Close modals</p>

    <h3>Academic Previews</h3>
    <p><strong>Figure</strong> — See your colors in bar charts, scatter plots, and line graphs styled like journal figures.<br/>
    <strong>Poster</strong> — Academic research poster layout with title, methods, and results sections.<br/>
    <strong>Slides</strong> — Conference presentation slide with bullet points and data visualization.</p>

    <h3>Compare View</h3>
    <p>Shows all colors flush side-by-side in a strip, plus detailed cards with RGB, HSL, luminance values, and WCAG contrast ratios between adjacent pairs.</p>

    <h3>View Modes</h3>
    <p><strong>Cards</strong> — Grid layout &nbsp;·&nbsp; <strong>Strips</strong> — Horizontal bars &nbsp;·&nbsp; <strong>Dots</strong> — Circular swatches &nbsp;·&nbsp; <strong>List</strong> — Compact rows</p>
  `;
}

function renderHarmonyInfo() {
  harmonyInfoBody.innerHTML = `
    <h3>Analogous</h3>
    <p>Colors adjacent on the color wheel (e.g., ±30° from base hue). Creates smooth, natural palettes ideal for sequential data. Low contrast between colors — best for showing gradients or related categories.</p>

    <h3>Complementary</h3>
    <p>Base color + its opposite (hue + 180°). Maximum contrast between two hues. Extra colors are tints and shades of both. Excellent for highlighting differences between two groups.</p>

    <h3>Triadic</h3>
    <p>Three colors equally spaced at 120° intervals. Provides strong visual contrast while maintaining balance. Great for categorical data with 3 distinct groups.</p>

    <h3>Split Complementary</h3>
    <p>Base color + two colors adjacent to its complement (hue ± 150°). Similar contrast to complementary but more nuanced. Less tension, more versatile for complex layouts.</p>

    <h3>Tetradic (Square)</h3>
    <p>Four colors at 90° intervals forming a square on the color wheel. Richest variety, works well when you need 4+ distinct categories. Can feel busy — use one dominant color.</p>

    <h3>Monochromatic</h3>
    <p>Single hue, varying saturation and lightness. Most cohesive palette. Perfect for sequential/ordered data or when you want elegant, understated visualizations.</p>
  `;
}

// === GPL EXPORT AND INKSCAPE =========================================

const DB_NAME = 'ChromaPaletteDB';
const DB_STORE = 'handles';

function openHandleDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(DB_STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveInkscapeDirHandle(handle) {
  const db = await openHandleDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DB_STORE, 'readwrite');
    tx.objectStore(DB_STORE).put(handle, 'inkscapeDir');
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function loadInkscapeDirHandle() {
  try {
    const db = await openHandleDB();
    return new Promise((resolve) => {
      const tx = db.transaction(DB_STORE, 'readonly');
      const req = tx.objectStore(DB_STORE).get('inkscapeDir');
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch { return null; }
}

async function clearInkscapeDirHandle() {
  try {
    const db = await openHandleDB();
    return new Promise((resolve) => {
      const tx = db.transaction(DB_STORE, 'readwrite');
      tx.objectStore(DB_STORE).delete('inkscapeDir');
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch { /* ignore */ }
}

function getDefaultInkscapePath() {
  return 'C:\\Users\\YourName\\AppData\\Roaming\\inkscape\\palettes';
}

function loadInkscapePath() {
  const saved = localStorage.getItem('chromapalette_inkscape_path');
  state.inkscapePath = saved || '';
  loadInkscapeDirHandle().then(handle => {
    state.inkscapeDirHandle = handle;
  });
}

function generateGplContent() {
  const colors = state.palette.map(c => c.hex);
  const modeName = harmonyMode.options[harmonyMode.selectedIndex].text;
  const timestamp = new Date().toISOString().slice(0, 19).replace('T', ' ');

  let gpl = 'GIMP Palette\n';
  gpl += 'Name: ChromaPalette - ' + modeName + '\n';
  gpl += 'Columns: ' + colors.length + '\n';
  gpl += '# Generated by ChromaPalette\n';
  gpl += '# Harmony: ' + modeName + ' | Colors: ' + colors.length + '\n';
  gpl += '#\n';

  colors.forEach((hex) => {
    const [r, g, b] = chroma(hex).rgb();
    const rPad = String(r).padStart(3, ' ');
    const gPad = String(g).padStart(3, ' ');
    const bPad = String(b).padStart(3, ' ');
    gpl += rPad + ' ' + gPad + ' ' + bPad + '\t' + hex + '\n';
  });

  return gpl;
}

function getGplFilename() {
  const modeName = harmonyMode.options[harmonyMode.selectedIndex].text.replace(/\s+/g, '-');
  return 'ChromaPalette-' + modeName + '-' + state.count + 'colors.gpl';
}

function downloadGplFile() {
  const content = generateGplContent();
  const filename = getGplFilename();
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast('Downloaded ' + filename);
}

async function pickInkscapeDirectory() {
  if (!('showDirectoryPicker' in window)) {
    inkscapePathInput.value = state.inkscapePath || getDefaultInkscapePath();
    inkscapePathStatus.textContent = 'Browser does not support folder picking. Enter path manually and use Download .gpl instead.';
    inkscapePathStatus.className = 'inkscape-path-status error';
    inkscapeModal.style.display = 'flex';
    return;
  }

  try {
    const dirHandle = await window.showDirectoryPicker({
      id: 'inkscape-palettes',
      mode: 'readwrite',
    });

    await saveInkscapeDirHandle(dirHandle);
    state.inkscapeDirHandle = dirHandle;
    state.inkscapePath = dirHandle.name;
    localStorage.setItem('chromapalette_inkscape_path', dirHandle.name);

    inkscapePathInput.value = dirHandle.name + '  (folder linked)';
    inkscapePathStatus.textContent = 'Folder linked! Quick Export will save .gpl files directly here.';
    inkscapePathStatus.className = 'inkscape-path-status success';
    inkscapeModal.style.display = 'flex';

    showToast('Inkscape folder linked: ' + dirHandle.name);
  } catch (err) {
    if (err.name === 'AbortError') return;
    showToast('Could not select folder');
  }
}

async function quickExportToInkscape() {
  const content = generateGplContent();
  const filename = getGplFilename();

  // 1) Try direct write if we have a saved directory handle
  if (state.inkscapeDirHandle) {
    try {
      const perm = await state.inkscapeDirHandle.requestPermission({ mode: 'readwrite' });
      if (perm === 'granted') {
        const fileHandle = await state.inkscapeDirHandle.getFileHandle(filename, { create: true });
        const writable = await fileHandle.createWritable();
        await writable.write(content);
        await writable.close();
        showToast('Saved ' + filename + ' to Inkscape palettes!');
        return;
      }
    } catch (err) {
      console.warn('Direct write failed:', err);
      state.inkscapeDirHandle = null;
      await clearInkscapeDirHandle();
    }
  }

  // 2) No saved handle - use Save As dialog with .gpl filter
  if ('showSaveFilePicker' in window) {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: filename,
        types: [{
          description: 'GIMP Palette (.gpl)',
          accept: { 'application/x-gimp-palette': ['.gpl'] },
        }],
      });
      const writable = await handle.createWritable();
      await writable.write(content);
      await writable.close();
      showToast('Saved ' + filename);
      return;
    } catch (err) {
      if (err.name === 'AbortError') return;
    }
  }

  // 3) Final fallback: regular download
  downloadGplFile();
}

// --- Start -----------------------------------------------------------
init();
