/**
 * Every page lives under `[locale]`, which owns <html> so it can set `lang`.
 * This root layout is therefore a pass-through; the root redirect page and the
 * not-found page render their own document.
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
