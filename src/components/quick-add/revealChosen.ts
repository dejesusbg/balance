/**
 * Scrolls every sideways row of choices so its selected item is in view.
 * Waits a frame: the dialog may still be opening. Returns the cleanup.
 */
export function revealChosen(root: HTMLElement | null) {
  const frame = requestAnimationFrame(() => {
    for (const row of root?.querySelectorAll<HTMLElement>('[role="radiogroup"]') ?? []) {
      const chosen = row.querySelector<HTMLElement>('[aria-checked="true"]');
      if (!chosen) continue;
      const r = row.getBoundingClientRect();
      const c = chosen.getBoundingClientRect();
      if (c.left < r.left || c.right > r.right) row.scrollLeft += c.left - r.left - (r.width - c.width) / 2;
    }
  });
  return () => cancelAnimationFrame(frame);
}
