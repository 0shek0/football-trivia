import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { normalize, validateQuestions } from './question-rules';

const read = (name: string) => JSON.parse(readFileSync(new URL(`../content/questions/${name}.json`, import.meta.url), 'utf8'));
const good = { q: 'من فاز بكأس العالم؟', correct: 'البرازيل', wrong: ['إيطاليا', 'فرنسا', 'ألمانيا'] };
const set = (questions: typeof good[], topic = 'football') => [{ id: 's1', topic, questions }];
const fill = (extra: typeof good, topic = 'football') =>
  set([extra, { ...good, q: 'السؤال الثاني هنا؟' }, { ...good, q: 'السؤال الثالث هنا؟' }, { ...good, q: 'السؤال الرابع هنا؟' }, { ...good, q: 'السؤال الخامس هنا؟' }], topic);
const errorsFor = (extra: typeof good, topic = 'football') => validateQuestions(fill(extra, topic), []).errors.join('\n');

describe('question content', () => {
  it('passes validation', () => {
    expect(validateQuestions(read('standard'), read('death')).errors).toEqual([]);
  });

  it('meets the question count targets', () => {
    expect(read('standard').length).toBeGreaterThanOrEqual(200);
    expect(read('death').length).toBeGreaterThanOrEqual(200);
  });

  it('accepts a valid Arabic set', () => {
    expect(errorsFor(good)).toBe('');
  });

  it('requires 5 questions per set', () => {
    expect(validateQuestions(set([good]), []).errors.join()).toContain('exactly 5');
  });

  it('catches duplicates, even with different Arabic spellings', () => {
    expect(normalize('إيطاليا')).toBe(normalize('ايطاليا'));
    expect(errorsFor({ ...good, q: 'السؤال الثاني هنا؟' })).toContain('same question');
    expect(errorsFor({ ...good, wrong: ['ايطاليا', 'إيطاليا', 'فرنسا'] })).toContain('all be different');
  });

  it('needs exactly 3 wrong answers', () => {
    expect(errorsFor({ ...good, wrong: ['فرنسا'] })).toContain('3 wrong');
  });

  it('rejects anything not in Arabic', () => {
    expect(errorsFor({ ...good, q: 'Who won the World Cup?' })).toContain('in Arabic');
    expect(errorsFor({ ...good, correct: 'Brazil' })).toContain('English letters');
  });

  it('needs a known topic on every set', () => {
    expect(errorsFor(good, 'cooking')).toContain('unknown topic');
    expect(errorsFor(good, 'geography')).toBe('');
  });

  it('has 100 rounds for every topic', () => {
    const sets = read('standard') as { topic: string }[];
    for (const topic of ['football', 'geography', 'history', 'general']) {
      expect(sets.filter((s) => s.topic === topic).length).toBeGreaterThanOrEqual(100);
    }
  });

  it('lets other topics go back before 1950, but nothing goes past 2024', () => {
    expect(errorsFor({ ...good, q: 'في أي عام سقطت غرناطة 1492؟' }, 'history')).toBe('');
    expect(errorsFor({ ...good, q: 'ماذا حدث في عام 2030؟' }, 'history')).toContain('year 2030');
  });

  it('rejects football years outside 1950-2024', () => {
    expect(errorsFor({ ...good, q: 'من فاز بكأس العالم 1930؟' })).toContain('year 1930');
    expect(errorsFor({ ...good, correct: '2025' })).toContain('year 2025');
    expect(errorsFor({ ...good, q: 'من فاز بكأس العالم 1950؟' })).toBe('');
    expect(errorsFor({ ...good, q: 'من فاز بكأس العالم 2024؟' })).toBe('');
  });
});
