import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { companies, competitions } from '../data';
import type { CompetitionAppearance, CompetitionEvent, CompetitionMedal, CompetitionResult, DisciplineCategory, SourceRef } from '../data';
import { formatDateRange, formatResultMark } from '../data/competitions/format';
import Flag from './Flag';
import ScrollNav from './ScrollNav';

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

const CATEGORY_ORDER: DisciplineCategory[] = ['track', 'field', 'combat', 'football', 'performance', 'scenario', 'other'];

const CATEGORY_LABEL: Record<DisciplineCategory, string> = {
  track: 'Track',
  field: 'Field',
  combat: 'Combat',
  football: 'Football',
  performance: 'Performance',
  scenario: 'Scenario',
  other: 'Other',
};

function paragraphs(text: string): string[] {
  return text.split(/\n+/).map((line) => line.trim()).filter(Boolean);
}

function SourceLinks({ sources }: { sources: SourceRef[] }) {
  return (
    <span className="hpjm-detail__docs">
      {sources.map((source, index) => (
        <a key={`${source.url}-${index}`} href={source.url} target="_blank" rel="noopener noreferrer">
          {source.label}
        </a>
      ))}
    </span>
  );
}

function RobotName({ result }: { result: CompetitionResult }) {
  const linked = result.robotId
    ? companies.find((company) => company.id === result.robotId && company.type === 'oem')
    : undefined;
  if (linked && result.robotId) {
    return (
      <span className="hpjm-detail__docs">
        <Link to={`/oems?company=${result.robotId}`}>{result.robotName}</Link>
      </span>
    );
  }
  return (
    <span className="cap-matrix__text" title={result.unlistedRobot ? 'Not in the atlas' : undefined}>
      {result.robotName}
    </span>
  );
}

function isMatchup(rows: CompetitionResult[]): boolean {
  return rows.length > 0 && rows.length <= 3 && rows.every((row) => !row.medal);
}

function participant(row: CompetitionResult): string {
  return row.teamName || row.robotName;
}

function Matchup({ rows }: { rows: CompetitionResult[] }) {
  const ordered = [...rows].sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99) || a.id.localeCompare(b.id));
  if (ordered.length === 2) {
    const [first, second] = ordered;
    const method = first.displayMark || second.displayMark;
    return (
      <article className="oem-image-card">
        <div className="oem-image-card__info">
          <span className="oem-image-card__name">{participant(first)} vs {participant(second)}</span>
          <span className="oem-image-card__country">{first.rank === 1 ? 'Winner' : 'Result'}</span>
        </div>
        {method && (
          <div className="oem-image-card__info">
            <span className="oem-image-card__name">{method}</span>
          </div>
        )}
        {ordered.map((row) => (
          <div key={row.id} className="oem-image-card__info">
            <span className="oem-image-card__name">
              <RobotName result={row} />
              {row.teamName && row.teamName !== row.robotName ? ` · ${row.teamName}` : ''}
            </span>
            <span className="oem-image-card__country">{row.displayMark || (row.rank === 1 ? 'Winner' : '')}</span>
          </div>
        ))}
        {ordered.flatMap((row) => paragraphs(row.notes || '')).map((line, index) => (
          <p key={index} className="bom-note">{line}</p>
        ))}
        <div className="oem-image-card__info">
          <SourceLinks sources={ordered.flatMap((row) => row.sources)} />
        </div>
      </article>
    );
  }
  return (
    <div className="oem-image-grid">
      {ordered.map((row) => (
        <article key={row.id} className="oem-image-card">
          <div className="oem-image-card__info">
            <span className="oem-image-card__name">{participant(row)}</span>
            <span className="oem-image-card__country">{row.rank === 1 ? 'Winner' : row.displayMark || 'Result'}</span>
          </div>
          <div className="oem-image-card__info">
            <span className="oem-image-card__name"><RobotName result={row} /></span>
          </div>
          {row.displayMark && row.rank !== 1 && (
            <div className="oem-image-card__info">
              <span className="oem-image-card__name">{row.displayMark}</span>
            </div>
          )}
          {paragraphs(row.notes || '').map((line, index) => (
            <p key={index} className="bom-note">{line}</p>
          ))}
          <div className="oem-image-card__info">
            <SourceLinks sources={row.sources} />
          </div>
        </article>
      ))}
    </div>
  );
}

function listMatchup(event: CompetitionEvent): string | null {
  if (event.disciplines.length !== 1) return null;
  const rows = event.results.filter((row) => row.disciplineId === event.disciplines[0].id);
  if (!isMatchup(rows)) return null;
  const ordered = [...rows].sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99) || a.id.localeCompare(b.id));
  if (ordered.length === 2) return `${participant(ordered[0])} vs ${participant(ordered[1])}`;
  if (ordered.length === 1) return ordered[0].displayMark || participant(ordered[0]);
  return ordered.map((row) => participant(row)).join(' · ');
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
    <div className="cap-matrix cap-matrix--standards">
      <table className="cap-matrix__table">
        <thead>
          <tr>
            {showEvent && <th className="cap-matrix__tool-header">Event</th>}
            {showDiscipline && <th className="cap-matrix__cap-header"><span>Discipline</span></th>}
            <th className={showEvent ? 'cap-matrix__cap-header' : 'cap-matrix__tool-header'}>
              {showEvent ? <span>Rank</span> : 'Rank'}
            </th>
            <th className="cap-matrix__cap-header"><span>Medal</span></th>
            <th className="cap-matrix__cap-header"><span>Mark</span></th>
            <th className="cap-matrix__cap-header"><span>Robot</span></th>
            <th className="cap-matrix__cap-header"><span>Team</span></th>
            <th className="cap-matrix__cap-header"><span>Autonomy</span></th>
            <th className="cap-matrix__cap-header"><span>Sources</span></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const { result } = row;
            return (
              <tr key={row.key} className="cap-matrix__row">
                {showEvent && row.event && (
                  <td className="cap-matrix__tool-name">
                    <span className="hpjm-detail__docs">
                      {row.onOpenEvent ? (
                        <a
                          href={`/competitions/${row.event.id}`}
                          onClick={(event) => {
                            event.preventDefault();
                            row.onOpenEvent?.(row.event!.id);
                          }}
                        >
                          {row.event.name}
                        </a>
                      ) : (
                        <Link to={`/competitions/${row.event.id}`}>{row.event.name}</Link>
                      )}
                    </span>
                  </td>
                )}
                {showDiscipline && (
                  <td className="cap-matrix__cell"><span className="cap-matrix__text">{row.disciplineName}</span></td>
                )}
                <td className={showEvent ? 'cap-matrix__cell' : 'cap-matrix__tool-name'}>
                  <span className="cap-matrix__text">{result.rank == null ? '--' : result.rank}</span>
                </td>
                <td className="cap-matrix__cell">
                  <span className="cap-matrix__text">{result.medal ? MEDAL_LABEL[result.medal] : '--'}</span>
                </td>
                <td className="cap-matrix__cell">
                  <span className="cap-matrix__text">{formatResultMark(result)}</span>
                </td>
                <td className="cap-matrix__cell">
                  <RobotName result={result} />
                  {paragraphs(result.notes || '').map((line, index) => (
                    <span key={index} className="cap-matrix__text">{line}</span>
                  ))}
                </td>
                <td className="cap-matrix__cell">
                  <span className="cap-matrix__text">{result.teamName || '--'}</span>
                </td>
                <td className="cap-matrix__cell">
                  <span className="cap-matrix__text">{result.autonomy ? AUTONOMY_LABEL[result.autonomy] : '--'}</span>
                </td>
                <td className="cap-matrix__cell">
                  <SourceLinks sources={result.sources} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function EventDetail({ event, disciplineId }: { event: CompetitionEvent; disciplineId: string | null }) {
  const [params, setParams] = useSearchParams();
  const categories = CATEGORY_ORDER.filter((category) => event.disciplines.some((discipline) => discipline.category === category));
  const requested = params.get('category');
  const category: DisciplineCategory | 'all' = requested && categories.includes(requested as DisciplineCategory)
    ? requested as DisciplineCategory
    : 'all';
  const visible = event.disciplines.filter((discipline) => category === 'all' || discipline.category === category);
  const place = [event.location.city, event.location.country].filter(Boolean).join(', ');
  const noteLines = paragraphs(event.notes || '');

  useEffect(() => {
    const targetId = disciplineId
      ?? (category === 'all' ? null : event.disciplines.find((discipline) => discipline.category === category)?.id);
    if (!targetId) return;
    document.getElementById(`discipline-${targetId}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [category, disciplineId, event.id, event.disciplines]);

  function selectCategory(next: DisciplineCategory | 'all') {
    const nextParams = new URLSearchParams(params);
    if (next === 'all') nextParams.delete('category');
    else nextParams.set('category', next);
    setParams(nextParams);
  }

  return (
    <>
      <nav className="component-nav">
        <Link className="component-btn component-btn--back" to="/competitions">‹ Competitions</Link>
      </nav>
      {categories.length > 1 && (
        <ScrollNav label="Category">
          <button type="button" className={`component-btn ${category === 'all' ? 'component-btn--active' : ''}`} onClick={() => selectCategory('all')}>All</button>
          {categories.map((item) => (
            <button
              key={item}
              type="button"
              className={`component-btn ${category === item ? 'component-btn--active' : ''}`}
              onClick={() => selectCategory(item)}
            >
              {CATEGORY_LABEL[item]}
            </button>
          ))}
        </ScrollNav>
      )}
      <div className="oems-view">
        <div className="bom-section">
          <h3 className="section-title">{event.name}</h3>
          <h4 className="cut-subtitle">
            {event.seriesName} · {formatDateRange(event.startDate, event.endDate)} · {place}{' '}
            <Flag code={event.location.country} />
            {' '}· {event.disciplines.length} disciplines · {event.results.length} results
          </h4>
          <div className="hpjm-detail__docs">
            {event.url && (
              <a href={event.url} target="_blank" rel="noopener noreferrer">Official site</a>
            )}
            {event.sources.map((source, index) => (
              <a key={`${source.url}-${index}`} href={source.url} target="_blank" rel="noopener noreferrer">
                {source.label}
              </a>
            ))}
          </div>
          {noteLines.length > 0 && (
            <details>
              <summary className="cut-subtitle">Event notes</summary>
              {noteLines.map((line, index) => (
                <p key={index} className="bom-note">{line}</p>
              ))}
              {event.officialDisciplineCount != null && event.officialDisciplineCount !== event.disciplines.length && (
                <p className="bom-note">
                  This dataset includes {event.disciplines.length} of {event.officialDisciplineCount} official disciplines.
                </p>
              )}
            </details>
          )}
        </div>

        {visible.map((discipline) => {
          const rows = event.results.filter((result) => result.disciplineId === discipline.id);
          const focused = disciplineId === discipline.id;
          return (
            <div key={discipline.id} id={`discipline-${discipline.id}`} className="bom-section">
              <h3 className={`section-title${focused ? ' cap-matrix__row--focused' : ''}`}>{discipline.name}</h3>
              <h4 className="cut-subtitle">{CATEGORY_LABEL[discipline.category]}</h4>
              {paragraphs(discipline.scoringNotes || '').map((line, index) => (
                <p key={index} className="bom-note">{line}</p>
              ))}
              {rows.length === 0 ? (
                <p className="bom-note">No results recorded for this discipline.</p>
              ) : isMatchup(rows) ? (
                <Matchup rows={rows} />
              ) : (
                <ResultsTable rows={rows.map((result) => ({ key: result.id, result }))} />
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

function EventList() {
  const [params, setParams] = useSearchParams();
  const seriesOptions = [...new Map(competitions.map((event) => [event.seriesId, event.seriesName])).entries()]
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const years = [...new Set(competitions.map((event) => event.year))].sort((a, b) => b - a);
  const countries = [...new Set(competitions.map((event) => event.location.country))].sort();
  const seriesParam = params.get('series') ?? 'all';
  const yearParam = params.get('year') ?? 'all';
  const countryParam = params.get('country') ?? 'all';
  const series = seriesOptions.some((option) => option.id === seriesParam) ? seriesParam : 'all';
  const year = years.some((value) => String(value) === yearParam) ? Number(yearParam) : 'all';
  const country = countries.includes(countryParam as typeof countries[number]) ? countryParam : 'all';
  const resultCount = competitions.reduce((sum, event) => sum + event.results.length, 0);

  function update(key: 'series' | 'year' | 'country', value: string) {
    const next = new URLSearchParams(params);
    if (value === 'all') next.delete(key);
    else next.set(key, value);
    setParams(next);
  }

  const filtered = competitions.filter((event) => {
    if (series !== 'all' && event.seriesId !== series) return false;
    if (year !== 'all' && event.year !== year) return false;
    if (country !== 'all' && event.location.country !== country) return false;
    return true;
  });

  const filtersActive = series !== 'all' || year !== 'all' || country !== 'all';

  return (
    <>
      <ScrollNav label="Series">
        <button type="button" className={`component-btn ${series === 'all' ? 'component-btn--active' : ''}`} onClick={() => update('series', 'all')}>All</button>
        {seriesOptions.map((option) => (
          <button
            key={option.id}
            type="button"
            className={`component-btn ${series === option.id ? 'component-btn--active' : ''}`}
            onClick={() => update('series', series === option.id ? 'all' : option.id)}
          >
            {option.name}
          </button>
        ))}
      </ScrollNav>
      <ScrollNav label="Year">
        <button type="button" className={`component-btn ${year === 'all' ? 'component-btn--active' : ''}`} onClick={() => update('year', 'all')}>All</button>
        {years.map((value) => (
          <button
            key={value}
            type="button"
            className={`component-btn ${year === value ? 'component-btn--active' : ''}`}
            onClick={() => update('year', year === value ? 'all' : String(value))}
          >
            {value}
          </button>
        ))}
        <span className="component-btn component-btn--back">Country</span>
        <button type="button" className={`component-btn ${country === 'all' ? 'component-btn--active' : ''}`} onClick={() => update('country', 'all')}>All</button>
        {countries.map((code) => (
          <button
            key={code}
            type="button"
            className={`component-btn ${country === code ? 'component-btn--active' : ''}`}
            onClick={() => update('country', country === code ? 'all' : code)}
          >
            {code} <Flag code={code} />
          </button>
        ))}
        {filtersActive && (
          <button type="button" className="component-btn" onClick={() => setParams(new URLSearchParams())}>
            Clear
          </button>
        )}
      </ScrollNav>
      <div className="oems-view">
        <h4 className="cut-subtitle">
          {competitions.length} events · {resultCount} results · times in seconds · every result keeps its source links
        </h4>
        {filtered.length === 0 ? (
          <p className="bom-note">No events match these filters.</p>
        ) : (
          <div className="oem-image-grid">
            {filtered.map((event) => (
              <Link key={event.id} className="oem-image-card" to={`/competitions/${event.id}`}>
                <div className="oem-image-card__info">
                  <span className="oem-image-card__name">{event.name}</span>
                  <span className="oem-image-card__country">{event.location.country} <Flag code={event.location.country} /></span>
                </div>
                <div className="oem-image-card__info">
                  <span className="oem-image-card__name">
                    {listMatchup(event) ?? `${event.seriesName} · ${formatDateRange(event.startDate, event.endDate)}`}
                  </span>
                  <span className="oem-image-card__country">{event.results.length} {event.results.length === 1 ? 'result' : 'results'}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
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
      <>
        <nav className="component-nav">
          <Link className="component-btn component-btn--back" to="/competitions">‹ Competitions</Link>
        </nav>
        <div className="oems-view">
          <h3 className="section-title">Competition not found</h3>
          <p className="bom-note">No event with id “{eventId}”.</p>
        </div>
      </>
    );
  }
  return <EventDetail key={`${event.id}:${disciplineId ?? ''}`} event={event} disciplineId={disciplineId} />;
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
