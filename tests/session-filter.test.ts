import { describe, expect, it } from 'vitest'

import { autoCollapsed, filterSessions, AUTO_COLLAPSE_AT } from '../src/client/session-filter.js'

interface Row {
  readonly id: string
  readonly displayTitle: string
  readonly cwd: string
}

const access = (row: Row) => ({ title: row.displayTitle, cwd: row.cwd, id: row.id })

const rows: Row[] = [
  { id: 's1', displayTitle: 'Homework review', cwd: '/root/homework' },
  { id: 's2', displayTitle: 'Deploy notes', cwd: '/root/dsh-mcp' },
  { id: 's3', displayTitle: '旅行计划', cwd: '/root/travel' },
]

describe('filterSessions', () => {
  it('keeps every row for a blank query', () => {
    expect(filterSessions(rows, '', access)).toHaveLength(3)
    expect(filterSessions(rows, '   ', access)).toHaveLength(3)
  })

  it('matches the title case-insensitively', () => {
    expect(filterSessions(rows, 'DEPLOY', access).map((row) => row.id)).toEqual(['s2'])
  })

  it('ANDs tokens across title, path and id', () => {
    expect(filterSessions(rows, 'ROOT homework', access).map((row) => row.id)).toEqual(['s1'])
    expect(filterSessions(rows, 'root', access).map((row) => row.id)).toEqual(['s1', 's2', 's3'])
    expect(filterSessions(rows, 's3', access).map((row) => row.id)).toEqual(['s3'])
  })

  it('matches CJK titles without splitting them', () => {
    expect(filterSessions(rows, '旅行', access).map((row) => row.id)).toEqual(['s3'])
  })

  it('returns nothing when no row matches', () => {
    expect(filterSessions(rows, 'nothing-here', access)).toEqual([])
  })

  it('keeps the incoming order', () => {
    expect(filterSessions(rows, 'root', access).map((row) => row.id)).toEqual(rows.map((row) => row.id))
  })
})

describe('autoCollapsed', () => {
  it('folds nothing at or below the threshold', () => {
    expect(autoCollapsed(['a', 'b', 'c', 'd'], 'b').size).toBe(0)
    expect(autoCollapsed([], null).size).toBe(0)
  })

  it('folds every group but the current one above the threshold', () => {
    expect([...autoCollapsed(['a', 'b', 'c', 'd', 'e'], 'c')]).toEqual(['a', 'b', 'd', 'e'])
  })

  it('keeps the first group open when there is no current session', () => {
    expect([...autoCollapsed(['a', 'b', 'c', 'd', 'e'], null)]).toEqual(['b', 'c', 'd', 'e'])
  })

  it('falls back to the first group when the current id is unknown', () => {
    expect([...autoCollapsed(['a', 'b', 'c', 'd', 'e'], 'gone')]).toEqual(['b', 'c', 'd', 'e'])
  })

  it('exposes the threshold as a constant', () => {
    const many = Array.from({ length: AUTO_COLLAPSE_AT + 1 }, (_, index) => `g${index}`)
    expect(autoCollapsed(many, 'g0').size).toBe(AUTO_COLLAPSE_AT)
  })
})
