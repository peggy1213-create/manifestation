/**
 * Who the writing belongs to, while there is no sign-in.
 *
 * Every store function takes a userId and scopes by it (CLAUDE.md,
 * "Conventions"), and that contract is what makes the move to D1 behind a
 * Worker a change of store rather than a change of app. Until Google sign-in
 * exists, there is one person per browser and this is their id.
 */
export const LOCAL_USER_ID = 'local';
