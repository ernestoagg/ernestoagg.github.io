/** What every scene gives the strip, whatever it draws inside. */
export interface Scene {
  /** About to be entered: from the beginning. */
  reset(): void;
  /** How much of the inside shows, 0..1; at 0 only the clean photo is left. */
  veil(amount: number): void;
  /** Without going through anything: already at the end. */
  toEnd(): void;
}

export type SceneFactory = (dialog: HTMLDialogElement) => Scene;
