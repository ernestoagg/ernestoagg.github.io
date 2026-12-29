/** Typed DOM lookups that fail loudly, and the one way of showing a layer. */

/** The first match of `selector` under `root`; throws if the markup does not have it. */
export function query<T extends Element = HTMLElement>(selector: string, root: ParentNode = document): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`Missing element: ${selector}`);
  return element;
}

export const queryAll = <T extends Element = HTMLElement>(
  selector: string,
  root: ParentNode = document,
): T[] => [...root.querySelectorAll<T>(selector)];

/** Sets a layer's opacity and transform; a fully transparent one is also hidden. */
export function setLayer(element: HTMLElement, opacity: number, transform = ''): void {
  element.style.opacity = opacity.toFixed(3);
  element.style.visibility = opacity < 0.002 ? 'hidden' : '';
  element.style.transform = transform;
}
