'use client';

import { useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { Builder } from './builder';

/**
 * The builder, given the id in `?id=`. See `appPaths` for why the id rides in
 * the query string: with `output: 'export'` a path segment would have to exist
 * as a file at build time, and these ids are made in the browser.
 *
 * The id is read once, on purpose. A new draft puts its own id in the URL as
 * soon as it is written down, and Next syncs the router when it does — read
 * live, that would remount the builder under someone's hands and drop the
 * sentence they were halfway through.
 */
export function BuilderScreen() {
  const id = useRef(useSearchParams().get('id'));
  return <Builder id={id.current} />;
}
