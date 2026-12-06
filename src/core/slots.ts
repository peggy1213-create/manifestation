/**
 * The ids `/app/[id]` can have.
 *
 * This build is a static export with no server (CLAUDE.md, "MVP shape"), so
 * every page that exists has to be written out at build time. A 顯化 id made up
 * in the browser would have no page to land on, and Cloudflare would serve the
 * 404 instead. So ids come from a fixed pool that `generateStaticParams` can
 * enumerate, and the browser takes the next free one.
 *
 * The URL shape is the one the app keeps when a Worker and D1 arrive: then ids
 * become real, `generateStaticParams` goes away, and nothing else moves.
 */
export const SLOT_COUNT = 32;

/** `m1` … `m32`, the order they are handed out in. */
export const slots: readonly string[] = Array.from(
  { length: SLOT_COUNT },
  (_, index) => `m${index + 1}`,
);

export function isSlot(id: string | undefined): boolean {
  return id !== undefined && slots.includes(id);
}

/** The lowest unused slot, or null when every one of them is taken. */
export function nextFreeSlot(taken: readonly string[]): string | null {
  const used = new Set(taken);
  return slots.find((slot) => !used.has(slot)) ?? null;
}
