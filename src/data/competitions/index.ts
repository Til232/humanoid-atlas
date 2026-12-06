import type { CompetitionEvent, CompetitionResult, Discipline } from '../types';
import beijing2025 from './beijing-humanoid-half-marathon-2025.json' with { type: 'json' };
import beijing2026 from './beijing-humanoid-half-marathon-2026.json' with { type: 'json' };
import robocupHumanoid2025 from './robocup-humanoid-2025.json' with { type: 'json' };
import robocupHsl2026 from './robocup-hsl-2026.json' with { type: 'json' };
import whrg2025 from './whrg-2025.json' with { type: 'json' };
import whrg2026 from './whrg-2026.json' with { type: 'json' };

function asEvent(data: unknown): CompetitionEvent {
  return data as CompetitionEvent;
}

/** Curated events, newest start date first. Result rows stay in source order. */
export const competitions: CompetitionEvent[] = [
  asEvent(whrg2026),
  asEvent(robocupHsl2026),
  asEvent(beijing2026),
  asEvent(whrg2025),
  asEvent(robocupHumanoid2025),
  asEvent(beijing2025),
].sort((a, b) => b.startDate.localeCompare(a.startDate) || a.name.localeCompare(b.name));

export interface CompetitionAppearance {
  event: CompetitionEvent;
  discipline: Discipline;
  result: CompetitionResult;
}

/** Results whose robotId is this Company.id. oemKey is not a match. */
export function competitionRecordForRobot(robotId: string): CompetitionAppearance[] {
  const rows: CompetitionAppearance[] = [];
  for (const event of competitions) {
    const disciplines = new Map(event.disciplines.map((discipline) => [discipline.id, discipline]));
    for (const result of event.results) {
      if (result.robotId !== robotId) continue;
      const discipline = disciplines.get(result.disciplineId);
      if (!discipline) continue;
      rows.push({ event, discipline, result });
    }
  }
  return rows;
}
