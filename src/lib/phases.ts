/**
 * Plain-language explanations of each cycle phase, shown when the user taps
 * the phase in the cycle ring. Keep claims in line with docs/RESEARCH.md.
 */
import type { Phase } from './cycle';

export type PhaseInfo = {
  name: string;
  short: string;
  whatHappens: string;
  youMayNotice: string[];
  goodToKnow: string[];
};

export const PHASE_INFO: Record<Exclude<Phase, 'none'>, PhaseInfo> = {
  period: {
    name: 'Period',
    short: 'Menstruation',
    whatHappens: 'Estrogen and progesterone are at their lowest. The lining of the uterus is shed, and that is your bleeding. Day 1 of bleeding is day 1 of your cycle.',
    youMayNotice: ['Cramps, back or belly pain', 'Tiredness or lower energy', 'Mood often lifts as the period goes on'],
    goodToKnow: [
      'Gentle movement such as walking, yoga or easy cardio can ease cramps. Training hard is also fine if you feel good.',
      'You lose iron when you bleed. Iron-rich food with vitamin C helps.',
      'Soaking through a pad or tampon every hour for several hours in a row is worth discussing with a doctor.',
    ],
  },
  follicular: {
    name: 'Follicular',
    short: 'Building up to ovulation',
    whatHappens: 'After your period, estrogen rises as an egg matures in the ovary. This phase varies the most in length. It is the main reason cycles differ from month to month.',
    youMayNotice: ['Energy and mood often rise', 'Skin may look clearer', 'Discharge slowly becomes wetter'],
    goodToKnow: [
      'Many people feel strongest now, but research finds only small performance differences across the cycle. Train by how you feel.',
      'Body temperature is at its lower baseline.',
    ],
  },
  fertile: {
    name: 'Fertile window',
    short: 'Estimated fertile days',
    whatHappens: 'Estrogen peaks, and a surge of LH hormone triggers ovulation. Sperm can survive up to about 5 days, so the fertile window is roughly the 6 days ending on ovulation day.',
    youMayNotice: ['Clear, stretchy discharge (like egg white)', 'Higher libido', 'Sometimes a mild one-sided pain around ovulation'],
    goodToKnow: [
      'These days are an estimate. Calendar predictions are not reliable birth control.',
      'Ovulation (LH) tests or temperature tracking can confirm when ovulation happens.',
    ],
  },
  ovulation: {
    name: 'Ovulation',
    short: 'Estimated ovulation day',
    whatHappens: 'The egg is released and can be fertilised for about a day. This is the most fertile day of the cycle.',
    youMayNotice: ['Mild one-sided pelvic pain for some people', 'Clear, stretchy discharge', 'After ovulation, body temperature rises slightly'],
    goodToKnow: ['This day is an estimate unless you log a positive LH test.', 'Not birth control: pregnancy is possible on the days before ovulation too.'],
  },
  luteal: {
    name: 'Luteal',
    short: 'After ovulation, before your period',
    whatHappens: 'Progesterone rises after ovulation and prepares the body for a possible pregnancy. If there is no pregnancy, hormones fall again and your period starts. This phase is fairly stable, about 12–13 days.',
    youMayNotice: [
      'Body temperature about 0.3–0.5 °C higher',
      'Resting heart rate a few beats higher',
      'More hunger and cravings (about 170 kcal more per day on average)',
      'Late in this phase: bloating, tender breasts, mood changes (PMS)',
    ],
    goodToKnow: [
      'A higher heart rate during workouts is normal now, not lost fitness.',
      'Drink a bit more water. You run slightly warmer.',
      'Calcium-rich food may ease PMS symptoms.',
    ],
  },
};
