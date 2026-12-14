/**
 * The trash — pure rules, unit-tested. Who may trash and restore is in
 * permissions.ts (canDeleteUseCase, canViewTrash); this is the confirmation.
 *
 * Deleting a record asks the person to type a word, not just click twice.
 * The word is checked on the server as well as in the box, so the friction is
 * a rule rather than a decoration: a stray click, a double-submit, or a
 * script calling the action without the word gets refused.
 */

/** What the person types to confirm. Lowercase; matching ignores case. */
export const DELETE_CONFIRMATION_WORD = "delete";

/**
 * Whether what was typed confirms the delete. Case and surrounding spaces are
 * forgiven — a phone capitalizes the first letter, and a paste brings a
 * trailing space — but nothing else: "del", "deleted" and "delete it" don't.
 */
export function isDeleteConfirmed(typed: string | null | undefined): boolean {
  return (typed ?? "").trim().toLowerCase() === DELETE_CONFIRMATION_WORD;
}
