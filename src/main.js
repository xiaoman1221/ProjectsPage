/**
 * Modern GitHub portfolio — app logic.
 * Loads the cached snapshot instantly, then refreshes live from the
 * GitHub API in the background (silently falls back on failure).
 */

const USERNAME = 'xiaoman1221';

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
  JupyterNotebook: '#DA5B0B',
  Dart: '#00B4AB',
  Lua: '#000080',
  Zig: '#ec915c',
  Markdown: '#083fa1',
  Solid: '#384d54',
  'Objective-C': '#438eff',
  Elixir: '#6e4a7e',
  Haskell: '#5e5086',
  Clojure: '#db5855',
  Nix: '#7e7eff',
  R: '#198CE7',
  Julia: '#a270ba',
  Assembly: '#6E4C13',
  VimScript: '#199f4b',
  PowerShell: '#012456',
  QML: '#44a51c',
  'Jupyter Notebook': '#DA5B0B',
  'PLpgSQL': '#336790',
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
  hideForks: $('#hide-forks'),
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
  liveBadge: $('#live-badge'),
  resetBtn: $('#reset-btn'),
};

// ---------- state ----------
const state = {
  repos: [],
  profile: null,
  stats: null,
  query: '',
  lang: 'all',
  sort: 'updated',
  hideForks: false,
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
    hour: '2-digit',
    minute: '2-digit',
  });
}

// ---------- data loading ----------
async function loadData() {
  showSkeletons();

  let data = null;
  let live = false;

  // 1) fast cached snapshot
  try {
    const res = await fetch('/data/repos.json', { cache: 'no-cache' });
    if (res.ok) data = await res.json();
  } catch {
    /* ignore */
  }

  // 2) background live refresh from GitHub API
  try {
    const liveData = await fetchLive();
    if (liveData) {
      data = liveData;
      live = true;
    }
  } catch {
    /* ignore, keep cached data */
  }

  if (!data) {
    renderError();
    return;
  }

  applyData(data, live);
}

async function fetchLive() {
  const headers = { Accept: 'application/vnd.github+json' };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  const signal = controller.signal;
  const [userRes, reposRes] = await Promise.all([
    fetch(`https://api.github.com/users/${USERNAME}`, { headers, signal }),
    fetch(`https://api.github.com/users/${USERNAME}/repos?per_page=100&page=1&sort=updated`, { headers, signal }),
  ]);
  if (!userRes.ok || !reposRes.ok) {
    clearTimeout(timer);
    throw new Error('GitHub API unavailable');
  }

  const [user, repos] = await Promise.all([userRes.json(), reposRes.json()]);
  clearTimeout(timer);

  const profile = {
    login: user.login,
    name: user.name,
    bio: user.bio,
    blog: user.blog,
    location: user.location,
    public_repos: user.public_repos,
    followers: user.followers,
    following: user.following,
    avatar_url: user.avatar_url,
    html_url: user.html_url,
  };

  const pick = (r) => ({
    id: r.id,
    name: r.name,
    full_name: r.full_name,
    html_url: r.html_url,
    description: r.description,
    language: r.language,
    stargazers_count: r.stargazers_count,
    forks_count: r.forks_count,
    watchers_count: r.watchers_count,
    topics: r.topics || [],
    homepage: r.homepage,
    fork: r.fork,
    archived: r.archived,
    updated_at: r.updated_at,
    pushed_at: r.pushed_at,
    created_at: r.created_at,
  });

  const cleanRepos = repos.map(pick);
  const stats = {
    total_stars: cleanRepos.reduce((s, r) => s + r.stargazers_count, 0),
    total_forks: cleanRepos.reduce((s, r) => s + r.forks_count, 0),
    original_repos: cleanRepos.filter((r) => !r.fork).length,
  };

  return {
    profile,
    stats,
    repos: cleanRepos,
    generated_at: new Date().toISOString(),
    source: 'live',
  };
}

function applyData(data, live) {
  state.repos = data.repos || [];
  state.profile = data.profile;
  state.stats = data.stats || {};

  renderProfile();
  renderStats();
  renderLangFilters();
  render();

  els.generatedAt.textContent = formatDate(data.generated_at);
  els.dataNote.textContent = live ? '数据实时来自 GitHub API' : '数据来自构建时缓存';
  if (live) {
    els.liveBadge.classList.remove('offline');
    els.liveBadge.textContent = '实时同步';
  } else {
    els.liveBadge.classList.add('offline');
    els.liveBadge.textContent = '缓存数据';
  }
}

function renderProfile() {
  const p = state.profile;
  if (!p) return;
  document.title = `${p.name || p.login} · 项目主页`;
  els.avatar.src = p.avatar_url;
  els.avatar.alt = `${p.login} 的头像`;
  if (p.bio) els.bio.textContent = p.bio;
}

function renderStats() {
  const p = state.profile;
  const s = state.stats;
  els.statRepos.textContent = p?.public_repos ?? state.repos.length;
  els.statStars.textContent = formatCount(s?.total_stars ?? 0);
  els.statFollowers.textContent = formatCount(p?.followers ?? 0);
  els.statFollowing.textContent = formatCount(p?.following ?? 0);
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

  // keep only languages that actually exist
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
    if (state.hideForks && r.fork) return false;
    if (state.lang !== 'all' && r.language !== state.lang) return false;
    if (!q) return true;
    const haystack = [
      r.name,
      r.full_name,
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
    forks: (a, b) => b.forks_count - a.forks_count || sorters.updated(a, b),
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
  els.countPill.textContent = `${list.length} / ${state.repos.length} 个项目`;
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
  if (repo.stargazers_count >= 1) {
    const b = document.createElement('span');
    b.className = 'badge top';
    b.textContent = '★ 热门';
    badges.appendChild(b);
  }

  card.querySelector('.project-desc').textContent =
    repo.description || '暂无描述';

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

  card.querySelector('.star-count').textContent = formatCount(repo.stargazers_count);
  card.querySelector('.fork-count').textContent = formatCount(repo.forks_count);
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
  for (let i = 0; i < 8; i++) {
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
  els.empty.querySelector('p').textContent =
    '无法加载 GitHub 数据，请检查网络后重试';
  els.resetBtn.textContent = '重新加载';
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

els.hideForks.addEventListener('change', (e) => {
  state.hideForks = e.target.checked;
  renderLangFilters();
  render();
});

els.resetBtn.addEventListener('click', () => {
  state.query = '';
  state.lang = 'all';
  state.hideForks = false;
  els.search.value = '';
  els.hideForks.checked = false;
  renderLangFilters();
  render();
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
document.querySelector('#year').textContent = String(new Date().getFullYear());

initReveal();
loadData();


