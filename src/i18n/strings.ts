import { S1 } from './strings1';
import { S2 } from './strings2';
import { S3 } from './strings3';
import { S4 } from './strings4';

/** [English, Deutsch, Українська, Türkçe] */
export type Row = [string, string, string, string];

export const STRINGS: Row[] = [...S1, ...S2, ...S3, ...S4];
