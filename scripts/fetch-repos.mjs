#!/usr/bin/env node
/**
 * Build-time GitHub data fetcher.
 * Fetches the user profile and all public repos from the GitHub API,
 * then writes a static JSON snapshot to public/data/repos.json so the
 * page works even without live API access (and as a fast-load fallback).
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const USERNAME = process.env.GITHUB_USERNAME || 'xiaoman1221';
const TOKEN = process.env.GITHUB_TOKEN || '';
const OUTPUT = resolve(__dirname, '../public/data/repos.json');

const headers = {
  'User-Agent': 'codex-portfolio-page',
  Accept: 'application/vnd.github+json',
};
if (TOKEN) headers.Authorization = `Bearer ${TOKEN}`;

async function fetchJson(url) {
  const res = await fetch(url, { headers });
  if (!res.ok) {
    throw new Error(`GitHub API ${res.status} for ${url}: ${res.statusText}`);
  }
  return res.json();
}

async function fetchAllRepos() {
  const repos = [];
  let page = 1;
  let hasNext = true;
  while (hasNext && page <= 20) {
    const url = `https://api.github.com/users/${USERNAME}/repos?per_page=100&page=${page}&sort=updated`;
    const batch = await fetchJson(url);
    repos.push(...batch);
    hasNext = batch.length === 100;
    page += 1;
  }
  return repos;
}

function pickRepo(repo) {
  return {
    id: repo.id,
    name: repo.name,
    full_name: repo.full_name,
    html_url: repo.html_url,
    description: repo.description,
    language: repo.language,
    stargazers_count: repo.stargazers_count,
    forks_count: repo.forks_count,
    watchers_count: repo.watchers_count,
    open_issues_count: repo.open_issues_count,
    topics: repo.topics || [],
    homepage: repo.homepage,
    fork: repo.fork,
    archived: repo.archived,
    created_at: repo.created_at,
    updated_at: repo.updated_at,
    pushed_at: repo.pushed_at,
    size: repo.size,
    default_branch: repo.default_branch,
    license: repo.license?.spdx_id ?? null,
  };
}

async function main() {
  console.log(`Fetching GitHub data for @${USERNAME} ...`);
  const [user, rawRepos] = await Promise.all([fetchJson(`https://api.github.com/users/${USERNAME}`), fetchAllRepos()]);

  const profile = {
    login: user.login,
    name: user.name,
    bio: user.bio,
    company: user.company,
    blog: user.blog,
    location: user.location,
    email: user.email,
    twitter_username: user.twitter_username,
    public_repos: user.public_repos,
    followers: user.followers,
    following: user.following,
    avatar_url: user.avatar_url,
    html_url: user.html_url,
    created_at: user.created_at,
  };

  const repos = rawRepos.map(pickRepo);
  const stats = {
    total_stars: repos.reduce((s, r) => s + r.stargazers_count, 0),
    total_forks: repos.reduce((s, r) => s + r.forks_count, 0),
    total_watchers: repos.reduce((s, r) => s + r.watchers_count, 0),
    original_repos: repos.filter((r) => !r.fork).length,
  };

  const payload = { profile, stats, repos, generated_at: new Date().toISOString(), source: 'github-api' };
  mkdirSync(dirname(OUTPUT), { recursive: true });
  writeFileSync(OUTPUT, JSON.stringify(payload, null, 2), 'utf-8');
  console.log(`Saved ${repos.length} repos + profile to ${OUTPUT}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
