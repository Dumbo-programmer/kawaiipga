import type { ChapterId } from '../fpga/documentaryState';
import { CHAPTER_SCENES } from '../fpga/experienceController';

export interface SearchEntry {
  id: string;
  kind: 'chapter' | 'scene';
  chapter: ChapterId;
  beatIndex: number;
  chapterNum: string;
  chapterTitle: string;
  title: string;
  description: string;
  keywords: string[];
}

/** Curated synonyms so learners can find a scene with the vocabulary they know. */
const CHAPTER_KEYWORDS: Record<ChapterId, string[]> = {
  1: [
    'fpga',
    'field programmable gate array',
    'reprogrammable',
    'programmable chip',
    'hardware',
    'chip',
    'introduction',
    'welcome',
    'what is',
  ],
  2: [
    'architecture',
    'inside',
    'package',
    'die',
    'silicon',
    'clb',
    'configurable logic block',
    'grid',
    'io',
    'input output',
    'pins',
    'fabric',
  ],
  3: [
    'logic gate',
    'and',
    'boolean',
    'binary',
    'truth table',
    'signal',
    'input',
    'output',
    '0 and 1',
    'digital logic',
  ],
  4: [
    'lut',
    'lookup table',
    'look-up table',
    'memory',
    'configuration bit',
    'truth table',
    'address',
    'and',
    'xor',
  ],
  5: [
    'flip flop',
    'flip-flop',
    'd flip flop',
    'clock',
    'state',
    'register',
    'sequential logic',
    'waveform',
    'memory',
    'edge',
  ],
  6: [
    'routing',
    'interconnect',
    'switch matrix',
    'track',
    'wire',
    'connect',
    'bridge',
    'programmable',
  ],
  7: [
    'reconfiguration',
    'rewire',
    'rewiring',
    'bitstream',
    'configuration',
    'and to xor',
    'xor',
    'same silicon',
    'partial reconfiguration',
  ],
  8: [
    'verilog',
    'hdl',
    'hardware description language',
    'synthesis',
    'compile',
    'toolchain',
    'code',
    'assign',
    'bitstream',
  ],
  9: [
    'recap',
    'summary',
    'complete picture',
    'applications',
    'together',
    'full chip',
    'what next',
  ],
};

function buildEntries(): SearchEntry[] {
  const entries: SearchEntry[] = [];

  for (const group of CHAPTER_SCENES) {
    entries.push({
      id: `chapter-${group.chapterId}`,
      kind: 'chapter',
      chapter: group.chapterId,
      beatIndex: 0,
      chapterNum: group.num,
      chapterTitle: group.title,
      title: `${group.num} · ${group.title}`,
      description: group.summary,
      keywords: [...CHAPTER_KEYWORDS[group.chapterId], group.shortTitle],
    });

    group.beats.forEach((beat, beatIndex) => {
      entries.push({
        id: beat.id,
        kind: 'scene',
        chapter: group.chapterId,
        beatIndex,
        chapterNum: group.num,
        chapterTitle: group.title,
        title: beat.headline,
        description: beat.speech,
        keywords: [...CHAPTER_KEYWORDS[group.chapterId], beat.cameraPreset],
      });
    });
  }

  return entries;
}

export const SEARCH_ENTRIES = buildEntries();

export function getFeaturedEntries(limit = 9): SearchEntry[] {
  return SEARCH_ENTRIES.filter((entry) => entry.kind === 'chapter').slice(0, limit);
}

export function searchLab(query: string, limit = 12): SearchEntry[] {
  const terms = query
    .toLowerCase()
    .split(/\s+/)
    .map((term) => term.trim())
    .filter(Boolean);
  if (!terms.length) return [];

  const scored = SEARCH_ENTRIES.map((entry) => {
    const title = entry.title.toLowerCase();
    const chapterTitle = entry.chapterTitle.toLowerCase();
    const description = entry.description.toLowerCase();
    const keywords = entry.keywords.map((keyword) => keyword.toLowerCase());

    let score = 0;
    let matchedTerms = 0;

    for (const term of terms) {
      let termScore = 0;
      if (title.includes(term)) termScore += title.startsWith(term) ? 12 : 8;
      if (chapterTitle.includes(term)) termScore += 4;
      if (description.includes(term)) termScore += 3;
      if (keywords.includes(term)) termScore += 10;
      else if (keywords.some((keyword) => keyword.includes(term))) termScore += 5;

      if (termScore > 0) {
        score += termScore;
        matchedTerms += 1;
      }
    }

    if (matchedTerms === 0) return { entry, score: 0 };

    const coverage = matchedTerms / terms.length;
    score = score * coverage + (matchedTerms === terms.length ? 6 : 0) + (entry.kind === 'chapter' ? 2 : 0);
    return { entry, score };
  });

  return scored
    .filter((result) => result.score > 0)
    .sort((a, b) => b.score - a.score || a.entry.chapter - b.entry.chapter || a.entry.beatIndex - b.entry.beatIndex)
    .slice(0, limit)
    .map((result) => result.entry);
}

export interface HighlightPart {
  text: string;
  match: boolean;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Splits text into matched/unmatched parts for accessible result highlighting. */
export function highlightMatches(text: string, query: string): HighlightPart[] {
  const terms = query
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map(escapeRegExp)
    .sort((a, b) => b.length - a.length);
  if (!terms.length) return [{ text, match: false }];

  const regex = new RegExp(`(${terms.join('|')})`, 'gi');
  return text
    .split(regex)
    .filter((part) => part.length > 0)
    .map((part) => ({ text: part, match: terms.some((term) => new RegExp(`^${term}$`, 'i').test(part)) }));
}
