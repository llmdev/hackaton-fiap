import { addDays, type CalendarDate, calendarDate } from '../../shared/calendar-date.ts';
import { type Achievement, achievementKey, earnedBadges, newBadges, type ProgressFacts } from './achievement.ts';

const noProgress: ProgressFacts = { completedDates: [], completedWithoutHelp: false, levels: {}, exchanged: false };

/** `count` dias em dias alternados (nenhum consecutivo), a partir de 01/09/2026. */
function alternateDays(count: number): CalendarDate[] {
  return Array.from({ length: count }, (_, index) => addDays(calendarDate('2026-09-01'), index * 2));
}

describe('Conquistas', () => {
  it('sem progresso, nenhuma Conquista', () => {
    expect(earnedBadges(noProgress)).toEqual([]);
  });

  it('CA-001-21: 30 dias não consecutivos com tarefas concluídas dão as Conquistas de 10 e de 30 dias, sem sequência', () => {
    const badges = earnedBadges({ ...noProgress, completedDates: alternateDays(30) });

    expect(badges).toEqual([
      { kind: 'first-task' },
      { kind: 'completed-days', days: 10 },
      { kind: 'completed-days', days: 30 },
    ]);
  });

  it('dias repetidos contam uma vez', () => {
    const sameDay = Array.from({ length: 12 }, () => calendarDate('2026-12-17'));

    expect(earnedBadges({ ...noProgress, completedDates: sameDay })).toEqual([{ kind: 'first-task' }]);
  });

  it('primeira tarefa sem ajuda, primeira troca e cada nível alcançado numa Habilidade', () => {
    const badges = earnedBadges({ ...noProgress, completedWithoutHelp: true, exchanged: true, levels: { home: 3 } });

    expect(badges.map(achievementKey)).toEqual(['first-task-without-help', 'first-exchange', 'level-up:home:2', 'level-up:home:3']);
  });

  it('só as Conquistas que a criança ainda não tem são novas', () => {
    const owned: Achievement[] = [{ familyId: 'f1', childId: 'ana', badge: { kind: 'level-up', skill: 'home', level: 2 }, earnedAt: new Date() }];

    expect(newBadges({ ...noProgress, levels: { home: 3 } }, owned)).toEqual([{ kind: 'level-up', skill: 'home', level: 3 }]);
  });
});
