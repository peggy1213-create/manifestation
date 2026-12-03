import type { ReactNode } from 'react';

/**
 * The honey highlighter swipe. One phrase at a time — a page with three
 * highlights has none.
 */
export function Highlight({ children }: { children: ReactNode }) {
  return <span className="highlight-honey">{children}</span>;
}
