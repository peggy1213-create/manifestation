/**
 * The ids a 顯化 can have in this build, and why there is a fixed pool of them.
 *
 * The app is a static export (CLAUDE.md, "MVP shape"): `next build` writes out
 * every page as a file, and Cloudflare serves those files with no Worker in
 * front. A route like /app/<id>/rehearse/ therefore only exists if the build
 * knew <id>. What a person writes lives in their own browser, so the build
 * cannot know it — which leaves two honest options: put the id in a query
 * string, or make the ids a small set the build can enumerate.
 *
 * This is the second. A 顯化 takes the next free slot in their browser, the
 * export writes one page per slot, and the real URL works. Twelve is far more
 * 顯化 than anyone should be running at once, and the pool disappears the day
 * this moves behind a Worker and D1.
 */
export const LOCAL_MANIFESTATION_IDS = [
  'w1',
  'w2',
  'w3',
  'w4',
  'w5',
  'w6',
  'w7',
  'w8',
  'w9',
  'w10',
  'w11',
  'w12',
] as const;

export type LocalManifestationId = (typeof LOCAL_MANIFESTATION_IDS)[number];

export function isLocalManifestationId(value: string): value is LocalManifestationId {
  return (LOCAL_MANIFESTATION_IDS as readonly string[]).includes(value);
}

/** The lowest free slot, or null when every one of them is taken. */
export function nextLocalManifestationId(taken: readonly string[]): LocalManifestationId | null {
  return LOCAL_MANIFESTATION_IDS.find((id) => !taken.includes(id)) ?? null;
}

/**
 * The only user there is without a server. Every store function still takes a
 * userId and scopes by it, so the contract holds when sign-in arrives.
 */
export const LOCAL_USER_ID = 'local';
