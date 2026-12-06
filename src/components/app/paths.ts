/**
 * Where the 顯化 screens live.
 *
 * The edit screen carries its id in the query string rather than the path.
 * With `output: 'export'` every route is a file written at build time, and an
 * id made in someone's browser has no file — so `/app/<id>/edit/` would 404 on
 * reload, which is the one thing an edit screen must not do.
 */
export const appPaths = {
  list: (locale: string) => `/${locale}/app/`,
  create: (locale: string) => `/${locale}/app/new/`,
  edit: (locale: string, id: string) => `/${locale}/app/edit/?id=${encodeURIComponent(id)}`,
  backup: (locale: string) => `/${locale}/app/backup/`,
} as const;
