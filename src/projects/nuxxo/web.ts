/** The website on the laptop: the list scrolls down and back, the same car opens and its page scrolls a bit. */
import { query, setLayer } from '../../scripts/lib/dom';
import { pulse, SLOW_PULSE, smoothstep } from '../../scripts/lib/math';
import { scrollUp } from './scroll-up';
import { WEB } from './storyboard';

/** `w` is the web clock */
export function createWeb(dialog: HTMLDialogElement): (w: number, still: boolean) => void {
  const listPage = query('[data-page="explore"]', dialog);
  const carPage = query('[data-page="car"]', dialog);
  const list = query('.nx-scroll', listPage);
  const detail = query('.nx-scroll', carPage);
  const tap = query('[data-web-tap]', dialog);

  return (w, still) => {
    const listAt = smoothstep(w, ...WEB.listDown) * (1 - smoothstep(w, ...WEB.listUp));
    scrollUp(list, listAt, WEB.scroll, still);
    tap.style.opacity = pulse(w, WEB.tap, SLOW_PULSE).toFixed(3);
    const open = smoothstep(w, ...WEB.open);
    listPage.style.visibility = open === 1 ? 'hidden' : '';
    setLayer(carPage, open);
    scrollUp(detail, smoothstep(w, ...WEB.detailDown), WEB.scroll, still);
  };
}
