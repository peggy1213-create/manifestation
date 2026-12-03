import type { ReactNode } from 'react';

/** The faint kraft grid, behind whatever sits on it. */
export function GraphPaper({
  children,
  className = '',
}: {
  children?: ReactNode;
  className?: string;
}) {
  return <div className={`graph-paper ${className}`}>{children}</div>;
}
