import { calendarDate } from '../../shared/calendar-date.ts';
import {
  completionPoints,
  dailyMasteryPoints,
  levelForPoints,
  masteryPointsOf,
  nextLevelThreshold,
  recordSkillCompletion,
  type SkillDay,
  skillLevelsOf,
} from './skill-mastery.ts';

const day = calendarDate('2026-12-17');
const autonomous = { skill: 'home', withoutConfirmation: true, askedForHelp: false } as const;

describe('domínio de habilidade', () => {
  it('os níveis seguem os limites: Muda com 7, Arbusto com 21, Árvore com 45 e Floresta com 80', () => {
    expect([0, 6, 7, 20, 21, 44, 45, 79, 80, 500].map(levelForPoints)).toEqual([1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
    expect([1, 2, 3, 4, 5].map((level) => nextLevelThreshold(level as 1 | 2 | 3 | 4 | 5))).toEqual([7, 21, 45, 80, null]);
  });

  it('2 pontos sem confirmação e sem ajuda; 1 ponto com confirmação ou com ajuda', () => {
    expect(completionPoints(autonomous)).toBe(2);
    expect(completionPoints({ ...autonomous, withoutConfirmation: false })).toBe(1);
    expect(completionPoints({ ...autonomous, askedForHelp: true })).toBe(1);
  });

  it('CA-001-10: 5 Ocorrências de Casa no dia, sem confirmação e sem ajuda, rendem 2 pontos, não 10', () => {
    const points = dailyMasteryPoints(Array.from({ length: 5 }, () => autonomous));

    expect([...points]).toEqual([['home', 2]]);
  });

  it('o dia vale a melhor conclusão de cada Habilidade, e Habilidade sem conclusão não pontua', () => {
    const points = dailyMasteryPoints([
      { skill: 'studies', withoutConfirmation: false, askedForHelp: false },
      { skill: 'studies', withoutConfirmation: true, askedForHelp: false },
      { skill: 'home', withoutConfirmation: true, askedForHelp: true },
    ]);

    expect(Object.fromEntries(points)).toEqual({ studies: 2, home: 1 });
  });

  it('registrar uma conclusão no dia fica com a melhor pontuação e não soma de novo', () => {
    const base = { familyId: 'f1', childId: 'ana', date: day };
    const first = recordSkillCompletion(null, { ...base, ...autonomous, askedForHelp: true });
    expect(first.points).toBe(1);
    const better = recordSkillCompletion(first, { ...base, ...autonomous });
    expect(better.points).toBe(2);
    expect(recordSkillCompletion(better, { ...base, ...autonomous })).toBe(better);
    expect(recordSkillCompletion(better, { ...base, ...autonomous, withoutConfirmation: false })).toBe(better);
  });

  it('o total e o nível por Habilidade somam os dias', () => {
    const days: SkillDay[] = [
      { familyId: 'f1', childId: 'ana', skill: 'home', date: day, points: 2 },
      { familyId: 'f1', childId: 'ana', skill: 'home', date: calendarDate('2026-12-16'), points: 1 },
      { familyId: 'f1', childId: 'ana', skill: 'studies', date: day, points: 2 },
    ];

    expect(masteryPointsOf(days, 'home')).toBe(3);
    expect(skillLevelsOf(days)).toEqual({ 'self-care': 1, organization: 1, studies: 1, home: 1, social: 1, movement: 1 });
  });
});
