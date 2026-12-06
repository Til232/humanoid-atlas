import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { companies, newsItems } from '../data';
import type { NewsCategory, NewsItem } from '../data';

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
    <>
      <nav className="component-nav">
        <span className="component-btn component-btn--back">Category</span>
        {CATEGORIES.map((option) => (
          <button
            key={option.id}
            type="button"
            className={`component-btn ${category === option.id ? 'component-btn--active' : ''}`}
            onClick={() => setCategory(option.id)}
          >
            {option.label}
          </button>
        ))}
      </nav>
      <nav className="component-nav">
        <span className="component-btn component-btn--back">Source</span>
        <button type="button" className={`component-btn ${source === 'all' ? 'component-btn--active' : ''}`} onClick={() => setSource('all')}>All</button>
        {sources.map((name) => (
          <button
            key={name}
            type="button"
            className={`component-btn ${source === name ? 'component-btn--active' : ''}`}
            onClick={() => setSource(source === name ? 'all' : name)}
          >
            {name}
          </button>
        ))}
      </nav>
      <nav className="component-nav">
        <span className="component-btn component-btn--back">Tag</span>
        <button type="button" className={`component-btn ${tag === 'all' ? 'component-btn--active' : ''}`} onClick={() => setTag('all')}>All</button>
        {tags.map((name) => (
          <button
            key={name}
            type="button"
            className={`component-btn ${tag === name ? 'component-btn--active' : ''}`}
            onClick={() => setTag(tag === name ? 'all' : name)}
          >
            {name}
          </button>
        ))}
        {filtersActive && (
          <button type="button" className="component-btn" onClick={clearFilters}>Clear</button>
        )}
      </nav>
      <div className="oems-view">
        <div className="search-wrapper">
          <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            className="search-input"
            type="search"
            placeholder="Title, summary, source, tag"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <h4 className="cut-subtitle">
          {newsItems.length} stories, newest first. Each card is a summary and a link to the original publisher.
          {' '}{filtered.length === 1 ? '1 story' : `${filtered.length} stories`} showing.
        </h4>
        {filtered.length === 0 ? (
          <p className="bom-note">No stories match these filters.</p>
        ) : (
          <div className="oem-image-grid">
            {filtered.map((item) => {
              const linked = linkedCompanies(item);
              return (
                <article key={item.id} className="oem-image-card">
                  <a className="oem-image-card__info" href={item.url} target="_blank" rel="noopener noreferrer">
                    <span className="oem-image-card__name">{item.title}</span>
                    <time className="oem-image-card__country" dateTime={item.publishedAt}>{formatPublished(item.publishedAt)}</time>
                  </a>
                  <div className="oem-image-card__info">
                    <span className="oem-image-card__name">{item.summary}</span>
                  </div>
                  <div className="oem-image-card__info">
                    <span className="oem-image-card__country">{item.category}</span>
                    <a className="oem-image-card__country" href={item.url} target="_blank" rel="noopener noreferrer">{item.source}</a>
                    {linked.map((company) => (
                      <Link key={company.id} className="oem-image-card__country" to={`/oems?company=${company.id}`}>
                        {company.name}
                      </Link>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
