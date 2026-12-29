/** What a gesture leaves pending: it runs after a pause, unless another input takes over first. */
export class DeferredSettle {
  private timer = 0;
  private action = (): void => {};
  /** also drops whatever the gesture had going */
  onCancel = (): void => {};

  constructor(private readonly afterRun: () => void) {}

  get pending(): boolean {
    return this.timer !== 0;
  }

  schedule(ms: number, action: () => void): void {
    clearTimeout(this.timer);
    this.action = action;
    this.timer = window.setTimeout(() => {
      this.timer = 0;
      action();
      this.afterRun();
    }, ms);
  }

  cancel(): void {
    clearTimeout(this.timer);
    this.timer = 0;
    this.onCancel();
  }

  /** Runs now what was half done (a project opens, the focus leaves). */
  flush(): void {
    if (!this.pending) return;
    const { action } = this;
    this.cancel();
    action();
    this.afterRun();
  }
}
