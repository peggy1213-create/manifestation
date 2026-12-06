/**
 * There is no sign-in yet, so there is one person per browser. The id is still
 * threaded through every store call, because the contract that a read is
 * scoped to its owner is the thing that has to survive the move to D1 — not a
 * detail to add once there are accounts (CLAUDE.md, "Conventions").
 */
export const LOCAL_USER = 'local';
