'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Locale } from '@/i18n/routing';

export interface Tab {
  href: string;
  label: string;
}

/**
 * The three places there are: 今天, 顯化板, 罐子架. A tab bar rather than a menu
 * because a phone's thumb lives down here, and every target is 44px tall.
 *
 * Marking the current tab needs the current path, which is why this is the one
 * client component in the shell.
 */
export function BottomTabs({
  tabs,
  label,
  locale,
}: {
  tabs: readonly Tab[];
  label: string;
  locale: Locale;
}) {
  const pathname = usePathname();
  const here = normalise(pathname);
  const home = `/${locale}`;

  return (
    <nav
      aria-label={label}
      className="bg-paper/95 border-kraft/50 fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur"
      // Keeps the row clear of a phone's home indicator.
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <ul className="mx-auto flex max-w-xl">
        {tabs.map((tab) => {
          const target = normalise(tab.href);
          const current = target === home ? here === home : here.startsWith(target);

          return (
            <li key={tab.href} className="flex-1">
              <Link
                href={tab.href}
                aria-current={current ? 'page' : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-1 px-2 text-sm ${
                  current ? 'text-terracotta-strong font-bold' : 'text-ink/70 hover:text-ink'
                }`}
              >
                <span
                  aria-hidden
                  className={`size-1.5 rounded-full ${current ? 'bg-terracotta' : 'bg-transparent'}`}
                />
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Trailing slashes are on (`trailingSlash: true`), so compare without them. */
function normalise(path: string): string {
  return path.length > 1 && path.endsWith('/') ? path.slice(0, -1) : path;
}
