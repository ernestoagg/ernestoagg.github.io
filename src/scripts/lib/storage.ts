/** sessionStorage that may be unavailable (private modes, blocked cookies): failures are ignored. */

/** Frame the strip was on when the other language was chosen. */
export const FRAME_KEY = 'portfolio:frame';
/** The intro was already seen in this tab (also read by the script in <head>). */
export const INTRO_KEY = 'portfolio:intro';

export function readStored(key: string): string | null {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

export function store(key: string, value: string): void {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    // without storage the visit just starts from the beginning
  }
}

export function forget(key: string): void {
  try {
    sessionStorage.removeItem(key);
  } catch {
    // same
  }
}
