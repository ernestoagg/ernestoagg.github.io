/** The options of a filters panel: "any" until the first of the three is checked. */
import { query } from '../../scripts/lib/dom';

export function createFilterMarks(panel: HTMLElement) {
  const any = query('[data-mark="any"]', panel);
  const checks = ['three', 'backup', 'cistern'].map((name) => query(`[data-mark="${name}"]`, panel));
  return (s: number, at: readonly [number, number, number]): void => {
    any.classList.toggle('is-checked', s < at[0]);
    checks.forEach((element, i) => element.classList.toggle('is-checked', s >= at[i]!));
  };
}
