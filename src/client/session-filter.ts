/**
 * Pure list logic for the session manager UI: the search projection and the
 * default fold of the workspace groups.
 *
 * Both live here rather than inline in `index.ts` so the behaviour (token
 * matching, which group stays open) is testable without a browser or the
 * DSH client packages this plugin normally imports.
 */

/** Groups above this count start collapsed, so a phone is not a wall of rows. */
export const AUTO_COLLAPSE_AT = 4

/** What one query token is matched against. */
export interface SearchableRow {
  readonly title: string
  readonly cwd?: string | null
  readonly id: string
}

/**
 * Project rows through a query.
 *
 * A blank query keeps every row in order. Otherwise the query is split on
 * whitespace, each token must appear (AND, case-insensitive) somewhere in
 * `title`, `cwd` or `id`, which makes `root homework` find the session whose
 * path holds both words.
 *
 * @param rows - candidate rows, order preserved.
 * @param query - raw user input.
 * @param access - projection from a row to its searchable fields.
 * @returns the matched rows (all of them for a blank query).
 */
export function filterSessions<Row>(
  rows: readonly Row[],
  query: string,
  access: (row: Row) => SearchableRow,
): Row[] {
  const tokens = query
    .toLowerCase()
    .split(/\s+/)
    .filter((token) => token.length > 0)
  if (tokens.length === 0) return [...rows]
  return rows.filter((row) => {
    const { title, cwd, id } = access(row)
    const haystack = `${title}\n${cwd ?? ''}\n${id}`.toLowerCase()
    return tokens.every((token) => haystack.includes(token))
  })
}

/**
 * Groups a viewer starts with collapsed: every group but the one holding the
 * current session, once there are *more* groups than `threshold`.
 *
 * @param groups - workspace ids in display order.
 * @param currentWorkspaceId - the group holding the current session, if any.
 * @param threshold - `groups.length` must exceed this to fold anything.
 * @returns the ids to collapse (empty when nothing folds).
 */
export function autoCollapsed(
  groups: readonly string[],
  currentWorkspaceId: string | null,
  threshold = AUTO_COLLAPSE_AT,
): Set<string> {
  if (groups.length <= threshold) return new Set()
  const keep =
    currentWorkspaceId !== null && groups.includes(currentWorkspaceId)
      ? currentWorkspaceId
      : groups[0]
  return new Set(groups.filter((id) => id !== keep))
}
