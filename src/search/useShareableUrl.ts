import { useEffect, useRef } from 'react';
import { useExperience } from '../context/ExperienceContext';
import { useSearch } from '../context/SearchContext';
import type { ChapterId } from '../fpga/documentaryState';

/**
 * Makes the experience addressable: ?q= opens a search, ?chapter= / ?beat=
 * deep-link straight to a scene. The URL is kept in sync as you navigate so
 * results can be shared and crawled.
 */
export function useShareableUrl(): void {
  const { state, jumpToScene } = useExperience();
  const { isOpen, query, openSearch } = useSearch();
  const hydrated = useRef(false);

  // Hydrate once from the incoming URL. Declared before the sync effect so the
  // parameters are read before they are normalized.
  useEffect(() => {
    if (hydrated.current) return;
    hydrated.current = true;

    const params = new URLSearchParams(window.location.search);
    const chapter = Number(params.get('chapter'));
    const beat = Number(params.get('beat'));
    if (Number.isInteger(chapter) && chapter >= 1 && chapter <= 9) {
      jumpToScene(chapter as ChapterId, Number.isInteger(beat) && beat >= 0 ? beat : 0);
    }

    const incomingQuery = params.get('q');
    if (incomingQuery) openSearch(incomingQuery);
  }, [jumpToScene, openSearch]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    if (state.hasEnteredLab) {
      params.set('chapter', String(state.currentChapter));
      params.set('beat', String(state.beatIndex));
    } else {
      params.delete('chapter');
      params.delete('beat');
    }

    if (isOpen && query.trim()) params.set('q', query.trim());
    else params.delete('q');

    const search = params.toString();
    const nextUrl = `${window.location.pathname}${search ? `?${search}` : ''}${window.location.hash}`;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (nextUrl !== currentUrl) window.history.replaceState(null, '', nextUrl);
  }, [state.hasEnteredLab, state.currentChapter, state.beatIndex, isOpen, query]);
}
