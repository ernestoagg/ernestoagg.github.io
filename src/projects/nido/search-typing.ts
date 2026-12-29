/** The home search box of the web and of the phone: the city is typed and the first suggestion picked. */
import { query, queryAll, setLayer } from '../../scripts/lib/dom';
import { progress, pulse, smoothstep } from '../../scripts/lib/math';

export function createSearchTyping(dialog: HTMLDialogElement, search: string) {
  const boxes = queryAll('[data-web-view="home"], [data-phone-view="home"]', dialog).map((view) => ({
    typed: query('[data-typed]', view),
    placeholder: query('.nd-placeholder', view),
    cursor: query('.nd-cursor', view),
    suggestions: query('.nd-suggestions', view),
    hover: query('.nd-hover', view),
    submitTap: query('[data-tap="search"]', view),
    suggestionTap: query('[data-tap="suggestion"]', view),
  }));
  let typedLetters = -1;

  return (s: number): void => {
    const letters = Math.round(progress(s, 0.95, 1.3) * search.length);
    const open = smoothstep(s, 1.02, 1.08) * (1 - smoothstep(s, 1.42, 1.47));
    for (const box of boxes) {
      if (letters !== typedLetters) {
        box.typed.textContent = search.slice(0, letters);
        box.placeholder.style.opacity = letters ? '0' : '1';
      }
      box.cursor.style.opacity = s > 0.9 && s < 1.46 ? '1' : '0';
      setLayer(box.suggestions, letters >= 3 ? open : 0);
      box.hover.style.opacity = smoothstep(s, 1.36, 1.39).toFixed(3);
      box.suggestionTap.style.opacity = pulse(s, 1.34).toFixed(3);
      box.submitTap.style.opacity = pulse(s, 1.5).toFixed(3);
    }
    typedLetters = letters;
  };
}
