/**
 * App languages. Texts are written in English in the code and translated
 * when they are shown (see ui/Text.tsx), using the table in strings*.ts.
 * Entries may contain {0}, {1} … for parts that change, e.g.
 * "Next period in ~{0} days · {1}"; those parts are translated too when
 * they are known texts themselves.
 */
import { STRINGS } from './strings';

export type Lang = 'en' | 'de' | 'uk' | 'tr';
export const LANGS: { id: Lang; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'de', label: 'Deutsch' },
  { id: 'uk', label: 'Українська' },
  { id: 'tr', label: 'Türkçe' },
];
const COLUMN: Record<Exclude<Lang, 'en'>, number> = { de: 1, uk: 2, tr: 3 };

export function isLang(x: unknown): x is Lang {
  return x === 'en' || x === 'de' || x === 'uk' || x === 'tr';
}

let current: Lang = 'en';
export function setLanguage(l: Lang) {
  current = l;
}
export function getLanguage(): Lang {
  return current;
}

type Pattern = { re: RegExp; out: string; weight: number };
type Dict = { exact: Map<string, string>; patterns: Pattern[] };
const dicts = new Map<Lang, Dict>();
const escape = (s: string) => s.replace(/[.*+?^$()|[\]\\]/g, '\\$&');

function dict(lang: Exclude<Lang, 'en'>): Dict {
  let d = dicts.get(lang);
  if (d) return d;
  d = { exact: new Map(), patterns: [] };
  const col = COLUMN[lang];
  for (const row of STRINGS) {
    const [en, out] = [row[0], row[col]];
    if (!out) continue;
    if (/\{\d\}/.test(en)) {
      const literal = en.replace(/\{\d\}/g, '');
      // Templates need some fixed words, otherwise they would match anything.
      if ((literal.match(/[A-Za-z]/g) ?? []).length < 2) continue;
      const parts = en.split(/(\{\d\})/);
      const order: string[] = [];
      const src = parts.map((p) => (/^\{\d\}$/.test(p) ? (order.push(p), '([\\s\\S]+?)') : escape(p))).join('');
      // Map capture groups back to their {n} names.
      let i = 0;
      const outMapped = order.reduce((acc, name) => acc.split(name).join(`\u0001${i++}\u0001`), out);
      d.patterns.push({ re: new RegExp(`^${src}$`), out: outMapped, weight: literal.length });
    } else d.exact.set(en, out);
  }
  d.patterns.sort((a, b) => b.weight - a.weight);
  dicts.set(lang, d);
  return d;
}

const cache = new Map<string, string>();

function translateCore(s: string, lang: Exclude<Lang, 'en'>, depth: number): string | undefined {
  const d = dict(lang);
  const hit = d.exact.get(s);
  if (hit !== undefined) return hit;
  if (depth > 1) return undefined;
  for (const p of d.patterns) {
    const m = p.re.exec(s);
    if (!m) continue;
    return p.out.replace(/\u0001(\d+)\u0001/g, (_, n) => {
      const part = m[Number(n) + 1];
      return tr(part, lang, depth + 1);
    });
  }
  // Lists like "Calm, Bloating", "Mon, Wed, Fri" or "10:00 · Work": translate each item.
  for (const sep of [' · ', ', ']) {
    if (!s.includes(sep)) continue;
    const items = s.split(sep);
    const out = items.map((x) => tr(x, lang, depth + 1));
    if (out.some((x, i) => x !== items[i])) return out.join(sep);
  }
  return undefined;
}

/** Translates an English UI text into the current (or given) language. */
export function tr(s: string, lang: Lang = current, depth = 0): string {
  if (lang === 'en' || !s || !/[A-Za-z]/.test(s)) return s;
  const key = lang + '\u0000' + s;
  const c = cache.get(key);
  if (c !== undefined) return c;
  // Keep surrounding spaces, translate the words.
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s)!;
  const core = translateCore(m[2], lang, depth);
  const out = core === undefined ? s : m[1] + core + m[3];
  if (cache.size > 5000) cache.clear();
  cache.set(key, out);
  return out;
}

/** Locale for dates and numbers, e.g. "de-DE". */
export function localeFor(lang: Lang, mdy: boolean): string {
  return lang === 'de' ? 'de-DE' : lang === 'uk' ? 'uk-UA' : lang === 'tr' ? 'tr-TR' : mdy ? 'en-US' : 'en-GB';
}
