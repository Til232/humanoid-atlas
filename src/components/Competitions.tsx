import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { companies, competitions } from '../data';
import type { CompetitionAppearance, CompetitionEvent, CompetitionMedal, CompetitionResult, SourceRef } from '../data';
import { formatDateRange, formatResultMark } from '../data/competitions/format';
import './Competitions.css';

const MEDAL_LABEL: Record<CompetitionMedal, string> = {
  gold: 'Gold',
  silver: 'Silver',
  bronze: 'Bronze',
};

const AUTONOMY_LABEL = {
  autonomous: 'Autonomous',
  remote: 'Remote',
  mixed: 'Mixed',
  unknown: 'Unknown',
} as const;

function SourceLinks({ sources }: { sources: SourceRef[] }) {
  return (
    <div className="comp-sources">
      {sources.map((source, index) => (
        <a key={`${source.url}-${index}`} href={source.url} target="_blank" rel="noopener noreferrer">
          {source.label}
        </a>
      ))}
    </div>
  );
}

function RobotName({ result }: { result: CompetitionResult }) {
  const linked = result.robotId
    ? companies.find((company) => company.id === result.robotId && company.type === 'oem')
    : undefined;
  if (linked && result.robotId) {
    return (
      <Link className="comp-robot-link" to={`/oems?company=${result.robotId}`}>
        {result.robotName}
      </Link>
    );
  }
  return (
    <span className="comp-robot" title={result.unlistedRobot ? 'Not in the atlas' : undefined}>
      {result.robotName}
    </span>
  );
}

function MarkCell({ result }: { result: CompetitionResult }) {
  return <span className="comp-mark">{formatResultMark(result)}</span>;
}

function ResultsTable({
  rows,
}: {
  rows: {
    key: string;
    result: CompetitionResult;
    event?: CompetitionEvent;
    disciplineName?: string;
    onOpenEvent?: (eventId: string) => void;
  }[];
}) {
  const showEvent = rows.some((row) => row.event);
  const showDiscipline = rows.some((row) => row.disciplineName);
  return (
    <div className="comp-table-wrap">
      <table className="comp-table">
        <thead>
          <tr>
            {showEvent && <th scope="col">Event</th>}
            {showDiscipline && <th scope="col">Discipline</th>}
            <th scope="col">Rank</th>
            <th scope="col">Medal</th>
            <th scope="col">Mark</th>
            <th scope="col">Robot</th>
            <th scope="col">Team</th>
            <th scope="col">Autonomy</th>
            <th scope="col">Sources</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const { result } = row;
            return (
              <tr key={row.key}>
                {showEvent && row.event && (
                  <td>
                    {row.onOpenEvent ? (
                      <a
                        className="comp-event-link"
                        href={`/competitions/${row.event.id}`}
                        onClick={(event) => {
                          event.preventDefault();
                          row.onOpenEvent?.(row.event!.id);
                        }}
                      >
                        {row.event.name}
                      </a>
                    ) : (
                      <Link className="comp-event-link" to={`/competitions/${row.event.id}`}>
                        {row.event.name}
                      </Link>
                    )}
                  </td>
                )}
                {showDiscipline && <td>{row.disciplineName}</td>}
                <td className="comp-num">{result.rank == null ? '—' : result.rank}</td>
                <td>
                  {result.medal ? (
                    <span className={`comp-medal comp-medal--${result.medal}`}>{MEDAL_LABEL[result.medal]}</span>
                  ) : (
                    '—'
                  )}
                </td>
                <td><MarkCell result={result} /></td>
                <td>
                  <RobotName result={result} />
                  {result.notes && (
                    <details className="comp-notes">
                      <summary>Notes</summary>
                      <p>{result.notes}</p>
                    </details>
                  )}
                </td>
                <td>{result.teamName || '—'}</td>
                <td>{result.autonomy ? AUTONOMY_LABEL[result.autonomy] : '—'}</td>
                <td><SourceLinks sources={result.sources} /></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function EventDetail({ event, disciplineId }: { event: CompetitionEvent; disciplineId: string | null }) {
  useEffect(() => {
    if (!disciplineId) return;
    document.getElementById(`discipline-${disciplineId}`)?.scrollIntoView({ block: 'start' });
  }, [disciplineId, event.id]);

  const place = [event.location.venue, event.location.city, event.location.country].filter(Boolean).join(' · ');

  return (
    <div className="geo-content comp-detail">
      <Link className="comp-back" to="/competitions">All competitions</Link>
      <p className="comp-kicker">{event.seriesName} · {event.year}</p>
      <h2 className="comp-title">{event.name}</h2>
      <ul className="comp-meta">
        <li>{formatDateRange(event.startDate, event.endDate)}</li>
        <li>{place}</li>
        {event.edition && <li>Edition {event.edition}</li>}
        {event.timezone && <li>{event.timezone}</li>}
        {event.teamCount != null && <li>{event.teamCount} teams</li>}
        {event.countryCount != null && <li>{event.countryCount} countries</li>}
        <li>{event.disciplines.length} disciplines · {event.results.length} results</li>
      </ul>
      {event.officialDisciplineCount != null && event.officialDisciplineCount !== event.disciplines.length && (
        <p className="comp-caveat">
          This dataset includes {event.disciplines.length} of {event.officialDisciplineCount} official disciplines.
        </p>
      )}
      {event.organizers.length > 0 && (
        <p className="comp-organizers"><span>Organizers</span> {event.organizers.join('; ')}</p>
      )}
      {event.url && (
        <p className="comp-official">
          <a href={event.url} target="_blank" rel="noopener noreferrer">Official site</a>
        </p>
      )}
      <div className="comp-event-sources">
        <h3 className="section-title">Sources</h3>
        <SourceLinks sources={event.sources} />
      </div>
      {event.notes && (
        <details className="comp-event-notes">
          <summary>Event notes</summary>
          <p>{event.notes}</p>
        </details>
      )}

      {event.disciplines.map((discipline) => {
        const rows = event.results.filter((result) => result.disciplineId === discipline.id);
        return (
          <section
            key={discipline.id}
            id={`discipline-${discipline.id}`}
            className={`comp-discipline${disciplineId === discipline.id ? ' comp-discipline--focus' : ''}`}
          >
            <header className="comp-discipline__head">
              <h3 className="comp-discipline__name">{discipline.name}</h3>
              <span className="comp-discipline__cat">{discipline.category}</span>
            </header>
            {discipline.scoringNotes && (
              <details className="comp-scoring">
                <summary>Scoring notes</summary>
                <p>{discipline.scoringNotes}</p>
              </details>
            )}
            {rows.length > 0 ? (
              <ResultsTable rows={rows.map((result) => ({ key: result.id, result }))} />
            ) : (
              <p className="comp-empty">No results recorded for this discipline.</p>
            )}
          </section>
        );
      })}
    </div>
  );
}

function EventList() {
  const [series, setSeries] = useState('all');
  const [year, setYear] = useState<'all' | number>('all');
  const [country, setCountry] = useState('all');

  const seriesOptions = [...new Map(competitions.map((event) => [event.seriesId, event.seriesName])).entries()]
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const years = [...new Set(competitions.map((event) => event.year))].sort((a, b) => b - a);
  const countries = [...new Set(competitions.map((event) => event.location.country))].sort();

  const filtered = competitions.filter((event) => {
    if (series !== 'all' && event.seriesId !== series) return false;
    if (year !== 'all' && event.year !== year) return false;
    if (country !== 'all' && event.location.country !== country) return false;
    return true;
  });

  return (
    <div className="geo-content">
      <section className="geo-section">
        <h3 className="section-title">Competitions</h3>
        <p className="comp-lede">
          {competitions.length} events, {competitions.reduce((sum, event) => sum + event.results.length, 0)} results. Times are stored in seconds and formatted here. Every result keeps its source links.
        </p>
        <div className="comp-filters">
          <div className="comp-filter-row">
            <span className="comp-filter-label">Series</span>
            <button type="button" className={`country-pill ${series === 'all' ? 'country-pill--active' : ''}`} onClick={() => setSeries('all')}>All</button>
            {seriesOptions.map((option) => (
              <button
                key={option.id}
                type="button"
                className={`country-pill ${series === option.id ? 'country-pill--active' : ''}`}
                onClick={() => setSeries(series === option.id ? 'all' : option.id)}
              >
                {option.name}
              </button>
            ))}
          </div>
          <div className="comp-filter-row">
            <span className="comp-filter-label">Year</span>
            <button type="button" className={`country-pill ${year === 'all' ? 'country-pill--active' : ''}`} onClick={() => setYear('all')}>All</button>
            {years.map((value) => (
              <button
                key={value}
                type="button"
                className={`country-pill ${year === value ? 'country-pill--active' : ''}`}
                onClick={() => setYear(year === value ? 'all' : value)}
              >
                {value}
              </button>
            ))}
          </div>
          <div className="comp-filter-row">
            <span className="comp-filter-label">Country</span>
            <button type="button" className={`country-pill ${country === 'all' ? 'country-pill--active' : ''}`} onClick={() => setCountry('all')}>All</button>
            {countries.map((code) => (
              <button
                key={code}
                type="button"
                className={`country-pill ${country === code ? 'country-pill--active' : ''}`}
                onClick={() => setCountry(country === code ? 'all' : code)}
              >
                {code}
              </button>
            ))}
          </div>
        </div>
        {filtered.length === 0 ? (
          <div className="comp-empty-block">
            <p className="comp-empty">No events match these filters.</p>
            <button
              type="button"
              className="country-pill"
              onClick={() => { setSeries('all'); setYear('all'); setCountry('all'); }}
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="comp-list">
            {filtered.map((event) => (
              <Link key={event.id} className="comp-card" to={`/competitions/${event.id}`}>
                <span className="comp-card__name">{event.name}</span>
                <span className="comp-card__count">{event.results.length} results</span>
                <span className="comp-card__meta">
                  {event.seriesName} · {formatDateRange(event.startDate, event.endDate)} · {event.location.city}, {event.location.country}
                </span>
                <span className="comp-card__meta">{event.disciplines.length} disciplines</span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default function Competitions({
  eventId,
  disciplineId,
}: {
  eventId: string | null;
  disciplineId: string | null;
}) {
  if (!eventId) return <EventList />;
  const event = competitions.find((item) => item.id === eventId);
  if (!event) {
    return (
      <div className="geo-content">
        <h3 className="section-title">Competition not found</h3>
        <p className="comp-empty">No event with id “{eventId}”.</p>
        <Link className="comp-back" to="/competitions">All competitions</Link>
      </div>
    );
  }
  return <EventDetail event={event} disciplineId={disciplineId} />;
}

export function CompetitionRecord({
  rows,
  onOpenEvent,
}: {
  rows: CompetitionAppearance[];
  onOpenEvent: (eventId: string) => void;
}) {
  if (rows.length === 0) return null;
  return (
    <div className="company-section">
      <h3 className="section-title">Competition record ({rows.length})</h3>
      <ResultsTable
        rows={rows.map((row) => ({
          key: row.result.id,
          result: row.result,
          event: row.event,
          disciplineName: row.discipline.name,
          onOpenEvent,
        }))}
      />
    </div>
  );
}
