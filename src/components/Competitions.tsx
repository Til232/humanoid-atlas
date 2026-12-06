import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { companies, competitions } from '../data';
import type { CompetitionAppearance, CompetitionEvent, CompetitionMedal, CompetitionResult, DisciplineCategory, SourceRef } from '../data';
import { formatDateRange, formatResultMark } from '../data/competitions/format';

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

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="metric-row">
      <span className="metric-label">{label}</span>
      <span className="metric-value">{value}</span>
    </div>
  );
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
  const categories = CATEGORY_ORDER.filter((category) => event.disciplines.some((discipline) => discipline.category === category));
  const focusCategory = event.disciplines.find((discipline) => discipline.id === disciplineId)?.category ?? 'all';
  const [category, setCategory] = useState<DisciplineCategory | 'all'>(focusCategory);
  const visible = event.disciplines.filter((discipline) => category === 'all' || discipline.category === category);

  useEffect(() => {
    if (!disciplineId) return;
    document.getElementById(`discipline-${disciplineId}`)?.scrollIntoView({ block: 'start' });
  }, [disciplineId, event.id, category]);

  const place = [event.location.venue, event.location.city, event.location.country].filter(Boolean).join(' · ');
  const noteLines = paragraphs(event.notes || '');

  return (
    <>
      <nav className="component-nav">
        <Link className="component-btn" to="/competitions">All competitions</Link>
      </nav>
      {categories.length > 1 && (
        <nav className="component-nav">
          <span className="component-btn component-btn--back">Category</span>
          <button type="button" className={`component-btn ${category === 'all' ? 'component-btn--active' : ''}`} onClick={() => setCategory('all')}>All</button>
          {categories.map((item) => (
            <button
              key={item}
              type="button"
              className={`component-btn ${category === item ? 'component-btn--active' : ''}`}
              onClick={() => setCategory(item)}
            >
              {CATEGORY_LABEL[item]}
            </button>
          ))}
        </nav>
      )}
      <div className="oems-view">
        <div className="bom-section">
          <h3 className="section-title">{event.name}</h3>
          <h4 className="cut-subtitle">{event.seriesName} · {event.year}</h4>
          {noteLines.map((line, index) => (
            <p key={index} className="bom-note">{line}</p>
          ))}
          <div className="metrics">
            <Metric label="Dates" value={formatDateRange(event.startDate, event.endDate)} />
            <Metric label="Venue" value={place} />
            {event.edition && <Metric label="Edition" value={event.edition} />}
            {event.timezone && <Metric label="Timezone" value={event.timezone} />}
            {event.organizers.length > 0 && <Metric label="Organizers" value={event.organizers.join('; ')} />}
            {event.teamCount != null && <Metric label="Teams" value={String(event.teamCount)} />}
            {event.countryCount != null && <Metric label="Countries" value={String(event.countryCount)} />}
            <Metric label="Disciplines" value={String(event.disciplines.length)} />
            <Metric label="Results" value={String(event.results.length)} />
          </div>
          {event.officialDisciplineCount != null && event.officialDisciplineCount !== event.disciplines.length && (
            <p className="bom-note">
              This dataset includes {event.disciplines.length} of {event.officialDisciplineCount} official disciplines.
            </p>
          )}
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
        </div>

        {visible.map((discipline) => {
          const rows = event.results.filter((result) => result.disciplineId === discipline.id);
          const focused = disciplineId === discipline.id;
          return (
            <div key={discipline.id} id={`discipline-${discipline.id}`} className="bom-section">
              <h3 className={`section-title${focused ? ' cap-matrix__row--focused' : ''}`}>{discipline.name}</h3>
              <h4 className="cut-subtitle">{discipline.category}</h4>
              {paragraphs(discipline.scoringNotes || '').map((line, index) => (
                <p key={index} className="bom-note">{line}</p>
              ))}
              {rows.length > 0 ? (
                <ResultsTable rows={rows.map((result) => ({ key: result.id, result }))} />
              ) : (
                <p className="bom-note">No results recorded for this discipline.</p>
              )}
            </div>
          );
        })}
      </div>
    </>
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
  const resultCount = competitions.reduce((sum, event) => sum + event.results.length, 0);

  const filtered = competitions.filter((event) => {
    if (series !== 'all' && event.seriesId !== series) return false;
    if (year !== 'all' && event.year !== year) return false;
    if (country !== 'all' && event.location.country !== country) return false;
    return true;
  });

  const filtersActive = series !== 'all' || year !== 'all' || country !== 'all';

  return (
    <>
      <nav className="component-nav">
        <span className="component-btn component-btn--back">Series</span>
        <button type="button" className={`component-btn ${series === 'all' ? 'component-btn--active' : ''}`} onClick={() => setSeries('all')}>All</button>
        {seriesOptions.map((option) => (
          <button
            key={option.id}
            type="button"
            className={`component-btn ${series === option.id ? 'component-btn--active' : ''}`}
            onClick={() => setSeries(series === option.id ? 'all' : option.id)}
          >
            {option.name}
          </button>
        ))}
      </nav>
      <nav className="component-nav">
        <span className="component-btn component-btn--back">Year</span>
        <button type="button" className={`component-btn ${year === 'all' ? 'component-btn--active' : ''}`} onClick={() => setYear('all')}>All</button>
        {years.map((value) => (
          <button
            key={value}
            type="button"
            className={`component-btn ${year === value ? 'component-btn--active' : ''}`}
            onClick={() => setYear(year === value ? 'all' : value)}
          >
            {value}
          </button>
        ))}
        <span className="component-btn component-btn--back">Country</span>
        <button type="button" className={`component-btn ${country === 'all' ? 'component-btn--active' : ''}`} onClick={() => setCountry('all')}>All</button>
        {countries.map((code) => (
          <button
            key={code}
            type="button"
            className={`component-btn ${country === code ? 'component-btn--active' : ''}`}
            onClick={() => setCountry(country === code ? 'all' : code)}
          >
            {code}
          </button>
        ))}
        {filtersActive && (
          <button type="button" className="component-btn" onClick={() => { setSeries('all'); setYear('all'); setCountry('all'); }}>
            Clear
          </button>
        )}
      </nav>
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
                  <span className="oem-image-card__country">{event.location.country}</span>
                </div>
                <div className="oem-image-card__info">
                  <span className="oem-image-card__name">
                    {event.seriesName} · {formatDateRange(event.startDate, event.endDate)}
                  </span>
                  <span className="oem-image-card__country">{event.results.length} results</span>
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
          <Link className="component-btn" to="/competitions">All competitions</Link>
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
