/**
 * Modern GitHub portfolio — app logic.
 * Loads a locally maintained project list (public/data/projects.json).
 * No external API dependency. Supports dark / light theme switching.
 */

const DATA_URL = '/data/projects.json';
const THEME_KEY = 'theme';

// ---------- GitHub linguist language colors ----------
const LANG_COLORS = {
  JavaScript: '#f1e05a',
  TypeScript: '#3178c6',
  HTML: '#e34c26',
  CSS: '#663399',
  SCSS: '#c6538c',
  Vue: '#41b883',
  Go: '#00ADD8',
  Python: '#3572A5',
  PHP: '#4F5D95',
  Kotlin: '#A97BFF',
  Java: '#b07219',
  C: '#555555',
  'C#': '#178600',
  'C++': '#f34b7d',
  Rust: '#dea584',
  Swift: '#F05138',
  Ruby: '#701516',
  Shell: '#89e051',
  Dockerfile: '#384d54',
  Dart: '#00B4AB',
  Lua: '#000080',
  Zig: '#ec915c',
  Markdown: '#083fa1',
  'Jupyter Notebook': '#DA5B0B',
};

const DEFAULT_LANG_COLOR = '#8b949e';

// ---------- DOM helpers ----------
const $ = (sel) => document.querySelector(sel);
const tpl = $('#card-tpl');

const els = {
  cards: $('#cards'),
  empty: $('#empty'),
  search: $('#search'),
  sort: $('#sort'),
  langFilters: $('#lang-filters'),
  countPill: $('#count-pill'),
  statRepos: $('#stat-repos'),
  statStars: $('#stat-stars'),
  statFollowers: $('#stat-followers'),
  statFollowing: $('#stat-following'),
  avatar: $('#avatar'),
  bio: $('#bio'),
  generatedAt: $('#generated-at'),
  dataNote: $('#data-note'),
  resetBtn: $('#reset-btn'),
  themeToggle: $('#theme-toggle'),
};

// ---------- safe DOM helpers ----------
function setText(el, value) {
  if (el) el.textContent = value;
}

// ---------- state ----------
const state = {
  repos: [],
  profile: null,
  stats: null,
  query: '',
  lang: 'all',
  sort: 'updated',
  loaded: false,
};

// ---------- helpers ----------
function escapeHtml(str = '') {
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[c]);
}

function formatCount(n) {
  if (n >= 1000) return `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k`;
  return String(n);
}

function timeAgo(iso) {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return '';
  const diff = Date.now() - then;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return '刚刚';
  if (mins < 60) return `${mins} 分钟前`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} 小时前`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} 天前`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} 个月前`;
  return `${Math.floor(months / 12)} 年前`;
}

function langColor(lang) {
  return LANG_COLORS[lang] || DEFAULT_LANG_COLOR;
}

function formatDate(iso) {
  if (!iso) return '–';
  return new Date(iso).toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
}

// ---------- data loading ----------
async function loadData() {
  showSkeletons();

  let data = null;
  try {
    const res = await fetch(DATA_URL, { cache: 'no-cache' });
    if (res.ok) data = await res.json();
  } catch {
    /* ignore */
  }

  if (!data || !Array.isArray(data.repos)) {
    renderError();
    return;
  }

  applyData(data);
}

function applyData(data) {
  state.repos = data.repos || [];
  state.profile = data.profile;
  state.stats = data.stats || {};

  renderProfile();
  renderStats();
  renderLangFilters();
  render();

  setText(els.generatedAt, formatDate(data.generated_at));
  setText(els.dataNote, '数据来自本地配置');
}

function renderProfile() {
  const p = state.profile;
  if (!p) return;
  document.title = `${p.name || p.login} · 项目主页`;
  if (p.avatar_url && els.avatar) {
    els.avatar.src = p.avatar_url;
    els.avatar.alt = `${p.login} 的头像`;
  }
}

function renderStats() {
  const p = state.profile;
  const s = state.stats;
  setText(els.statRepos, p?.public_repos ?? state.repos.length);
  setText(els.statStars, formatCount(s?.total_stars ?? 0));
  setText(els.statFollowers, formatCount(p?.followers ?? 0));
  setText(els.statFollowing, formatCount(p?.following ?? 0));
}

// ---------- language filters ----------
function renderLangFilters() {
  const counts = new Map();
  for (const repo of state.repos) {
    const lang = repo.language;
    if (!lang) continue;
    counts.set(lang, (counts.get(lang) || 0) + 1);
  }
  const langs = [...counts.entries()].sort((a, b) => b[1] - a[1]);

  if (state.lang !== 'all' && !counts.has(state.lang)) state.lang = 'all';

  const frag = document.createDocumentFragment();
  const allBtn = document.createElement('button');
  allBtn.className = `pill${state.lang === 'all' ? ' active' : ''}`;
  allBtn.dataset.lang = 'all';
  allBtn.textContent = `全部 ${state.repos.length}`;
  allBtn.addEventListener('click', () => {
    state.lang = 'all';
    renderLangFilters();
    render();
  });
  frag.appendChild(allBtn);

  for (const [lang, count] of langs) {
    const btn = document.createElement('button');
    btn.className = `pill${state.lang === lang ? ' active' : ''}`;
    btn.dataset.lang = lang;
    btn.innerHTML = `${escapeHtml(lang)} ${count}`;
    btn.addEventListener('click', () => {
      state.lang = lang;
      renderLangFilters();
      render();
    });
    frag.appendChild(btn);
  }

  els.langFilters.replaceChildren(frag);
}

// ---------- filtering & sorting ----------
function visibleRepos() {
  const q = state.query.trim().toLowerCase();
  let list = state.repos.filter((r) => {
    if (state.lang !== 'all' && r.language !== state.lang) return false;
    if (!q) return true;
    const haystack = [
      r.name,
      r.description,
      r.language,
      ...(r.topics || []),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });

  const sorters = {
    updated: (a, b) => new Date(b.pushed_at || b.updated_at) - new Date(a.pushed_at || a.updated_at),
    stars: (a, b) => b.stargazers_count - a.stargazers_count || sorters.updated(a, b),
    name: (a, b) => a.name.localeCompare(b.name),
  };
  list = [...list].sort(sorters[state.sort] || sorters.updated);
  return list;
}

// ---------- rendering ----------
function render() {
  const list = visibleRepos();
  const frag = document.createDocumentFragment();

  for (const repo of list) {
    const node = tpl.content.firstElementChild.cloneNode(true);
    fillCard(node, repo);
    frag.appendChild(node);
  }

  els.cards.replaceChildren(frag);
  setText(els.countPill, `${list.length} / ${state.repos.length} 个项目`);
  els.empty.classList.toggle('hidden', list.length > 0);
  state.loaded = true;
}

function fillCard(card, repo) {
  const link = card.querySelector('.project-link');
  link.href = repo.html_url;
  link.textContent = repo.name;

  const badges = card.querySelector('.project-badges');
  if (repo.fork) {
    const b = document.createElement('span');
    b.className = 'badge fork';
    b.textContent = 'fork';
    badges.appendChild(b);
  }
  if (repo.archived) {
    const b = document.createElement('span');
    b.className = 'badge archived';
    b.textContent = 'archived';
    badges.appendChild(b);
  }

  card.querySelector('.project-desc').textContent = repo.description || '暂无描述';

  const topics = card.querySelector('.project-topics');
  const shownTopics = (repo.topics || []).slice(0, 4);
  for (const topic of shownTopics) {
    const span = document.createElement('span');
    span.className = 'topic';
    span.textContent = topic;
    topics.appendChild(span);
  }

  const langName = card.querySelector('.lang-name');
  if (repo.language) {
    card.querySelector('.lang-dot').style.background = langColor(repo.language);
    langName.textContent = repo.language;
  } else {
    langName.textContent = '—';
  }

  card.querySelector('.star-count').textContent = formatCount(repo.stargazers_count || 0);
  card.querySelector('.fork-count').textContent = formatCount(repo.forks_count || 0);
  card.querySelector('.updated-text').textContent = timeAgo(repo.pushed_at || repo.updated_at);

  const external = card.querySelector('.meta.external');
  if (repo.homepage && repo.homepage !== repo.html_url) {
    external.href = repo.homepage;
  } else {
    external.remove();
  }
}

// ---------- skeleton ----------
function showSkeletons() {
  const frag = document.createDocumentFragment();
  for (let i = 0; i < 6; i++) {
    const card = document.createElement('div');
    card.className = 'project skeleton';
    card.innerHTML = `
      <div class="skeleton-line w-60"></div>
      <div class="skeleton-line w-80"></div>
      <div class="skeleton-line w-40"></div>
    `;
    frag.appendChild(card);
  }
  els.cards.replaceChildren(frag);
}

function renderError() {
  els.cards.replaceChildren();
  els.empty.classList.remove('hidden');
  els.empty.querySelector('p').textContent = '无法加载项目数据，请检查配置后重试';
  setText(els.resetBtn, '重新加载');
  els.resetBtn.onclick = () => location.reload();
  state.loaded = true;
}

// ---------- events ----------
let searchTimer;
els.search.addEventListener('input', (e) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.query = e.target.value;
    render();
  }, 150);
});

els.sort.addEventListener('change', (e) => {
  state.sort = e.target.value;
  render();
});

els.resetBtn.addEventListener('click', () => {
  state.query = '';
  state.lang = 'all';
  els.search.value = '';
  renderLangFilters();
  render();
});

// ---------- theme switching ----------
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* ignore */
  }
}

els.themeToggle.addEventListener('click', () => {
  const current = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  applyTheme(current === 'dark' ? 'light' : 'dark');
});

// ---------- scroll reveal ----------
function initReveal() {
  const items = document.querySelectorAll('.reveal');
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          io.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.12 }
  );
  items.forEach((el) => io.observe(el));
}

// ---------- boot ----------
setText(document.querySelector('#year'), String(new Date().getFullYear()));

initReveal();
loadData();
