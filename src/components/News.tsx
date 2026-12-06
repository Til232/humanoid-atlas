import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { companies, newsItems } from '../data';
import type { NewsCategory, NewsItem } from '../data';
import './Competitions.css';
import './News.css';

const CATEGORIES: { id: 'all' | NewsCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'news', label: 'News' },
  { id: 'competition', label: 'Competition' },
  { id: 'product', label: 'Product' },
  { id: 'research', label: 'Research' },
];

function formatPublished(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) return iso;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const month = months[Number(match[2]) - 1];
  if (!month) return iso;
  return `${Number(match[3])} ${month} ${match[1]}`;
}

function linkedCompanies(item: NewsItem) {
  const ids = [...new Set([...(item.robotIds ?? []), ...(item.oemIds ?? [])])];
  return ids.flatMap((id) => {
    const company = companies.find((entry) => entry.id === id);
    return company ? [company] : [];
  });
}

export default function News() {
  const [category, setCategory] = useState<'all' | NewsCategory>('all');
  const [source, setSource] = useState('all');
  const [tag, setTag] = useState('all');
  const [query, setQuery] = useState('');

  const sources = useMemo(
    () => [...new Set(newsItems.map((item) => item.source))].sort((a, b) => a.localeCompare(b)),
    [],
  );
  const tags = useMemo(
    () => [...new Set(newsItems.flatMap((item) => item.tags))].sort((a, b) => a.localeCompare(b)),
    [],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return newsItems.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (source !== 'all' && item.source !== source) return false;
      if (tag !== 'all' && !item.tags.includes(tag)) return false;
      if (!q) return true;
      const haystack = [item.title, item.summary, item.source, ...item.tags].join(' ').toLowerCase();
      return haystack.includes(q);
    });
  }, [category, source, tag, query]);

  const filtersActive = category !== 'all' || source !== 'all' || tag !== 'all' || query.trim() !== '';

  function clearFilters() {
    setCategory('all');
    setSource('all');
    setTag('all');
    setQuery('');
  }

  return (
    <div className="geo-content">
      <section className="geo-section">
        <h3 className="section-title">News</h3>
        <p className="news-lede">
          {newsItems.length} stories, newest first. Each card is a summary and a link to the original publisher.
        </p>
        <div className="news-filters">
          <div className="comp-filter-row">
            <span className="comp-filter-label">Category</span>
            {CATEGORIES.map((option) => (
              <button
                key={option.id}
                type="button"
                className={`country-pill ${category === option.id ? 'country-pill--active' : ''}`}
                onClick={() => setCategory(option.id)}
              >
                {option.label}
              </button>
            ))}
          </div>
          <div className="news-filter-controls">
            <label className="news-field">
              <span className="comp-filter-label">Source</span>
              <select value={source} onChange={(event) => setSource(event.target.value)}>
                <option value="all">All sources</option>
                {sources.map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            </label>
            <label className="news-field">
              <span className="comp-filter-label">Tag</span>
              <select value={tag} onChange={(event) => setTag(event.target.value)}>
                <option value="all">All tags</option>
                {tags.map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            </label>
            <label className="news-field news-field--search">
              <span className="comp-filter-label">Search</span>
              <input
                type="search"
                value={query}
                placeholder="Title, summary, source, tag"
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>
          </div>
        </div>
        <p className="news-count">{filtered.length} {filtered.length === 1 ? 'story' : 'stories'}</p>
        {filtered.length === 0 ? (
          <div className="comp-empty-block">
            <p className="comp-empty">No stories match these filters.</p>
            {filtersActive && (
              <button type="button" className="country-pill" onClick={clearFilters}>Clear filters</button>
            )}
          </div>
        ) : (
          <div className="news-list">
            {filtered.map((item) => {
              const linked = linkedCompanies(item);
              return (
                <article key={item.id} className="news-card">
                  <div className="news-card__top">
                    <span className="news-card__cat">{item.category}</span>
                    <time dateTime={item.publishedAt}>{formatPublished(item.publishedAt)}</time>
                  </div>
                  <h2 className="news-card__title">
                    <a href={item.url} target="_blank" rel="noopener noreferrer">{item.title}</a>
                  </h2>
                  <p className="news-card__summary">{item.summary}</p>
                  <p className="news-card__source">
                    <a href={item.url} target="_blank" rel="noopener noreferrer">{item.source}</a>
                  </p>
                  {linked.length > 0 && (
                    <div className="news-card__robots">
                      {linked.map((company) => (
                        <Link key={company.id} to={`/oems?company=${company.id}`}>{company.name}</Link>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
