/** "Copy email". If the clipboard fails, the address is left selected. */
import { query, queryAll } from '../../scripts/lib/dom';

/** ms the confirmation stays on the button */
const FEEDBACK_MS = 4000;

function wireCopyButton(button: HTMLButtonElement): void {
  /* the button, its email and its status share a block: the final text, or the static entry */
  const block = button.closest('.ct-final, .ct-entry');
  if (!block) throw new Error('Copy button outside an email block');
  const email = query('[data-email]', block);
  const status = query('[data-status]', block);
  const { copyLabel = '', copied = '', selected = '', copyFailed = '' } = button.dataset;
  let timer = 0;

  function say(label: string, announcement: string): void {
    button.textContent = label;
    status.textContent = announcement;
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      button.textContent = copyLabel;
      status.textContent = '';
    }, FEEDBACK_MS);
  }

  button.hidden = false;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText((email.textContent ?? '').trim());
      say(copied, copied);
    } catch {
      getSelection()?.selectAllChildren(email);
      say(selected, copyFailed);
    }
  });
}

/** Wires every copy button of the page: the one in the scene and the one in the static version. */
export function setUpCopyButtons(): void {
  for (const button of queryAll<HTMLButtonElement>('[data-copy]')) wireCopyButton(button);
}
