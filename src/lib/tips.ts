/**
 * Research-backed tips. Each tip carries an evidence level and a source,
 * matching docs/RESEARCH.md. Never add a tip without a source.
 */
import type { Phase } from './cycle';

export type Evidence = 'strong' | 'moderate' | 'weak' | 'myth';

export type Source = { label: string; url: string };

export const SOURCES = {
  mcnulty2020: { label: 'McNulty et al., Sports Medicine 2020', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7497427/' },
  colenso2023: { label: 'Colenso-Semple et al., Front Sports Act Living 2023', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10076834/' },
  kissow2022: { label: 'Kissow et al., Sports Medicine 2022', url: 'https://link.springer.com/10.1007/s40279-022-01679-y' },
  armour2019: { label: 'Armour et al., Cochrane Review 2019', url: 'https://www.cochrane.org/CD004142' },
  bull2019: { label: 'Bull et al., npj Digital Medicine 2019', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6710244' },
  wilcox1995: { label: 'Wilcox et al., NEJM 1995', url: 'https://www.nejm.org/doi/full/10.1056/NEJM199512073332301' },
  benton2020: { label: 'Benton et al., PLoS One 2020', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7357764' },
  intake2025: { label: 'Energy intake meta-analysis, Nutrition Reviews 2025', url: 'https://pubmed.ncbi.nlm.nih.gov/39008822/' },
  ironHmb: { label: 'Iron deficiency & heavy menstrual bleeding, Adv Ther 2020', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7695235' },
  thysJacobs1998: { label: 'Thys-Jacobs et al., Am J Obstet Gynecol 1998', url: 'https://pubmed.ncbi.nlm.nih.gov/?term=Thys-Jacobs+calcium+carbonate+premenstrual+syndrome+1998' },
  pmsDiet: { label: 'Diet & supplements for PMS, systematic review', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11723155/' },
  omega3: { label: 'Omega-3 & dysmenorrhea meta-analysis, Nutr Diet 2023', url: 'https://pubmed.ncbi.nlm.nih.gov/37545015/' },
  oura2022: { label: 'Alzueta et al., Int J Womens Health 2022', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9005074' },
  girum2018: { label: 'Girum & Wasie, Contracept Reprod Med 2018', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6055351' },
} satisfies Record<string, Source>;

export type Tip = {
  id: string;
  category: 'workout' | 'food' | 'body';
  title: string;
  body: string;
  evidence: Evidence;
  source: Source;
  phases?: Phase[];
};

export const TIPS: Tip[] = [
  // ----- workout -----
  {
    id: 'w-no-rules',
    category: 'workout',
    title: 'No workout is off-limits',
    body: 'Large reviews find cycle phase barely changes performance. Train by how you feel, not by the calendar.',
    evidence: 'strong',
    source: SOURCES.mcnulty2020,
  },
  {
    id: 'w-cramps-move',
    category: 'workout',
    title: 'Moving can ease cramps',
    body: 'Regular exercise (about 3× a week, 45–60 min) reduced period pain in trials. On sore days, try walking, yoga or easy cardio.',
    evidence: 'moderate',
    source: SOURCES.armour2019,
    phases: ['period'],
  },
  {
    id: 'w-strength-any',
    category: 'workout',
    title: 'Strength gains happen in every phase',
    body: 'Current evidence shows no effect of cycle phase on strength or muscle building. Keep your program consistent.',
    evidence: 'strong',
    source: SOURCES.colenso2023,
  },
  {
    id: 'w-follicular-experiment',
    category: 'workout',
    title: 'Optional: heavy lifting before ovulation',
    body: 'Some researchers think strength training in the first half of the cycle may give slightly better results. The evidence is early and contested. Try it if you are curious.',
    evidence: 'weak',
    source: SOURCES.kissow2022,
    phases: ['follicular'],
  },
  {
    id: 'w-luteal-hr',
    category: 'workout',
    title: 'A higher heart rate is normal now',
    body: 'After ovulation, resting heart rate and temperature rise slightly. A few extra beats per minute is your cycle, not lost fitness.',
    evidence: 'moderate',
    source: SOURCES.oura2022,
    phases: ['luteal'],
  },
  {
    id: 'w-myth-cardio',
    category: 'workout',
    title: 'Myth: "avoid cardio in this phase"',
    body: 'There is no good evidence that any workout type is harmful in any cycle phase.',
    evidence: 'myth',
    source: SOURCES.mcnulty2020,
  },
  // ----- food -----
  {
    id: 'f-iron',
    category: 'food',
    title: 'Refill iron during your period',
    body: 'Periods cost iron, and heavy ones cost much more. Try lentils, beans, spinach, red meat or tofu, with vitamin C (peppers, citrus) to absorb more.',
    evidence: 'strong',
    source: SOURCES.ironHmb,
    phases: ['period'],
  },
  {
    id: 'f-luteal-hunger',
    category: 'food',
    title: 'Hungrier before your period? That is real',
    body: 'People eat about 170 kcal more per day on average in the second half of the cycle, and resting metabolism rises slightly. Plan filling snacks: protein, fiber, fruit.',
    evidence: 'moderate',
    source: SOURCES.intake2025,
    phases: ['luteal'],
  },
  {
    id: 'f-calcium-pms',
    category: 'food',
    title: 'Calcium may ease PMS',
    body: 'In a large trial, 1200 mg calcium a day reduced PMS symptoms. Food sources: dairy, fortified plant milk, tofu, leafy greens.',
    evidence: 'moderate',
    source: SOURCES.thysJacobs1998,
    phases: ['luteal'],
  },
  {
    id: 'f-omega3',
    category: 'food',
    title: 'Omega-3 for period pain',
    body: 'Several small trials found omega-3 reduced period pain. Sources: salmon, sardines, walnuts, flax and chia seeds.',
    evidence: 'moderate',
    source: SOURCES.omega3,
    phases: ['period', 'luteal'],
  },
  {
    id: 'f-myth-seed',
    category: 'food',
    title: 'Myth: "seed cycling balances hormones"',
    body: 'No clinical trials support eating different seeds per phase. Seeds are healthy, but they do not change your hormones.',
    evidence: 'myth',
    source: SOURCES.pmsDiet,
  },
  // ----- body -----
  {
    id: 'b-ranges',
    category: 'body',
    title: 'Why your prediction is a range',
    body: 'Only about 1 in 8 cycles is exactly 28 days. Your range narrows as you log more cycles.',
    evidence: 'strong',
    source: SOURCES.bull2019,
  },
  {
    id: 'b-fertile',
    category: 'body',
    title: 'Your fertile days (estimate)',
    body: 'Pregnancy is possible on the ~6 days ending on ovulation day. Calendar estimates are not birth control.',
    evidence: 'strong',
    source: SOURCES.wilcox1995,
    phases: ['fertile', 'ovulation'],
  },
  {
    id: 'b-postpill',
    category: 'body',
    title: 'Fertility returns fast after the pill',
    body: 'Most people can get pregnant within months of stopping, sometimes in the very first cycle. Use other contraception if you do not want to conceive.',
    evidence: 'strong',
    source: SOURCES.girum2018,
  },
];

export function tipsFor(category: Tip['category'], phase: Phase | undefined, opts: { postPill?: boolean } = {}): Tip[] {
  return TIPS.filter((t) => t.category === category)
    .filter((t) => t.id !== 'b-postpill' || opts.postPill)
    .sort((a, b) => score(b, phase) - score(a, phase));
}

function score(t: Tip, phase: Phase | undefined): number {
  if (t.phases && phase && t.phases.includes(phase)) return 2;
  if (!t.phases) return 1;
  return 0;
}

/** Pick one tip per day that rotates and fits the phase. */
export function tipOfTheDay(phase: Phase | undefined, dayNumber: number, postPill = false): Tip {
  const pool = TIPS.filter((t) => t.evidence !== 'myth')
    .filter((t) => t.id !== 'b-postpill' || postPill)
    .filter((t) => !t.phases || (phase && t.phases.includes(phase)));
  return pool[dayNumber % pool.length];
}

export const EVIDENCE_LABEL: Record<Evidence, string> = {
  strong: 'Strong evidence',
  moderate: 'Moderate evidence',
  weak: 'Early evidence',
  myth: 'Myth',
};

// ---------- workout suggestion ----------

export type Goal =
  | 'loseFat'
  | 'getFitter'
  | 'buildMuscle'
  | 'getStronger'
  | 'tone'
  | 'endurance'
  | 'race'
  | 'flexibility'
  | 'posture'
  | 'stress'
  | 'energy'
  | 'general';

export const GOAL_LABEL: Record<Goal, string> = {
  loseFat: 'Lose fat',
  getFitter: 'Get fitter',
  buildMuscle: 'Build muscle',
  getStronger: 'Get stronger',
  tone: 'Tone up',
  endurance: 'More endurance',
  race: 'Train for a race',
  flexibility: 'Flexibility & mobility',
  posture: 'Better posture & less back pain',
  stress: 'Less stress, better mood',
  energy: 'More energy',
  general: 'Stay healthy & active',
};

export type Suggestion = { title: string; detail: string; intensity: 'rest' | 'easy' | 'moderate' | 'hard' };

const HARD: Record<Goal, Suggestion> = {
  loseFat: { title: 'Intervals + strength', detail: '30–40 min: full-body strength circuit or interval cardio.', intensity: 'hard' },
  getFitter: { title: 'Full-body circuit', detail: '30–40 min mixing strength moves and short cardio bursts.', intensity: 'hard' },
  buildMuscle: { title: 'Heavy strength day', detail: 'Compound lifts, 3–5 sets of 6–12 reps. Push close to failure if it feels good.', intensity: 'hard' },
  getStronger: { title: 'Heavy lifting day', detail: 'Squat, deadlift or press: 3–5 sets of 3–6 heavy reps with long rests.', intensity: 'hard' },
  tone: { title: 'Strength circuit', detail: '35–45 min full-body strength with moderate weights and 10–15 reps.', intensity: 'hard' },
  endurance: { title: 'Quality cardio session', detail: 'Tempo run, bike or swim intervals.', intensity: 'hard' },
  race: { title: 'Key session', detail: 'Intervals or a tempo effort at race pace. Warm up well.', intensity: 'hard' },
  flexibility: { title: 'Power yoga', detail: '45 min dynamic yoga flow, holding deeper stretches at the end.', intensity: 'hard' },
  posture: { title: 'Back & core strength', detail: 'Rows, deadlifts, planks and glute bridges: 3 sets each.', intensity: 'hard' },
  stress: { title: 'Sweat it out', detail: '30 min of cardio you enjoy: dance, run, spin or a swim.', intensity: 'hard' },
  energy: { title: 'Energising intervals', detail: '20–25 min short intervals. Short, sharp and done.', intensity: 'hard' },
  general: { title: 'Your favourite hard workout', detail: 'Energy is high: a good day for intensity.', intensity: 'hard' },
};

const MODERATE: Record<Goal, Suggestion> = {
  loseFat: { title: 'Strength + steady cardio', detail: '30 min strength, then 15–20 min steady cardio.', intensity: 'moderate' },
  getFitter: { title: 'Mixed workout', detail: '20 min cardio plus 20 min strength or a fitness class.', intensity: 'moderate' },
  buildMuscle: { title: 'Strength session', detail: 'Your regular program at a comfortable effort.', intensity: 'moderate' },
  getStronger: { title: 'Technique strength day', detail: 'Main lifts at a lighter weight, focusing on form.', intensity: 'moderate' },
  tone: { title: 'Pilates or body-weight session', detail: '30–40 min of core, glutes and arms.', intensity: 'moderate' },
  endurance: { title: 'Steady cardio', detail: '30–45 min at a conversational pace.', intensity: 'moderate' },
  race: { title: 'Easy base run', detail: '30–50 min at an easy, talkable pace. Most training should feel like this.', intensity: 'moderate' },
  flexibility: { title: 'Yoga flow', detail: '30–45 min yoga or a mobility routine.', intensity: 'moderate' },
  posture: { title: 'Mobility + core', detail: '20 min mobility for hips and upper back, then 15 min core work.', intensity: 'moderate' },
  stress: { title: 'Walk or yoga', detail: '30–45 min outdoor walk or a calming yoga session.', intensity: 'moderate' },
  energy: { title: 'Brisk walk or easy swim', detail: '30 min of easy movement, ideally outside in daylight.', intensity: 'moderate' },
  general: { title: 'Mixed workout', detail: '30 min of cardio, strength or a yoga flow.', intensity: 'moderate' },
};

/**
 * Suggests today's workout from how you feel first, then your goals. With
 * several goals, the focus rotates day by day. Cycle phase only changes the
 * wording, never forbids a workout (McNulty 2020).
 */
export function suggestWorkout(args: { pain?: number; energy?: number; phase?: Phase; goals: Goal[]; workoutsThisWeek: number; dayIndex?: number }): Suggestion {
  const { pain = 0, energy = 3, phase, workoutsThisWeek, dayIndex = 0 } = args;
  const goals = args.goals.length ? args.goals : (['general'] as Goal[]);
  const goal = goals[Math.abs(dayIndex) % goals.length];
  if (pain >= 3 || energy <= 1) {
    return { title: 'Gentle movement', detail: '20–30 min walk, yoga or stretching. Light movement may ease cramps. Rest is fine too.', intensity: 'easy' };
  }
  if (pain === 2 || energy === 2) {
    return { title: 'Easy session', detail: '20–30 min light cardio, yoga or swimming. Or your usual workout at a lower effort if you feel up to it.', intensity: 'easy' };
  }
  if (workoutsThisWeek >= 5) {
    return { title: 'Recovery day', detail: 'You have trained a lot this week. Stretching, mobility or an easy walk.', intensity: 'rest' };
  }
  if (energy >= 4) return HARD[goal];
  const s = MODERATE[goal];
  if (phase === 'luteal') return { ...s, detail: s.detail + ' Drink a bit more water; your body runs slightly warmer now.' };
  return s;
}
