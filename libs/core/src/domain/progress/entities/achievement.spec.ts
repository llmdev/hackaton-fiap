import { addDays, type CalendarDate, calendarDate } from '../../shared/calendar-date.ts';
import { type Achievement, type AchievementBadge, achievementKey, earnedBadges, newBadges, type ProgressFacts, upcomingBadges } from './achievement.ts';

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

  describe('as que faltam', () => {
    const owned = (...badges: AchievementBadge[]): Achievement[] =>
      badges.map((badge) => ({ familyId: 'f1', childId: 'ana', badge, earnedAt: new Date() }));

    it('sem nenhuma Conquista, faltam os marcos únicos, os de dias e a subida para Muda em cada Habilidade', () => {
      const keys = upcomingBadges([], {}).map(achievementKey);

      expect(keys).toEqual([
        'first-task',
        'first-task-without-help',
        'first-exchange',
        'completed-days:10',
        'completed-days:30',
        'completed-days:100',
        'level-up:self-care:2',
        'level-up:organization:2',
        'level-up:studies:2',
        'level-up:home:2',
        'level-up:social:2',
        'level-up:movement:2',
      ]);
    });

    it('tira as que a criança tem e, por Habilidade, mostra só o próximo nível; Floresta não tem próximo', () => {
      const badges = upcomingBadges(owned({ kind: 'first-task' }, { kind: 'completed-days', days: 10 }, { kind: 'level-up', skill: 'home', level: 3 }), {
        home: 3,
        studies: 5,
      });
      const keys = badges.map(achievementKey);

      expect(keys).not.toContain('first-task');
      expect(keys).not.toContain('completed-days:10');
      expect(keys).toContain('level-up:home:4');
      expect(keys.filter((key) => key.startsWith('level-up:home'))).toEqual(['level-up:home:4']);
      expect(keys.some((key) => key.startsWith('level-up:studies'))).toBe(false);
    });
  });
});
