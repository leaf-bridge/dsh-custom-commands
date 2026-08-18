import { describe, expect, it } from 'vitest'
import { rankCommands } from '../src/client/search.ts'
import type { CommandEntry } from '../src/contract.ts'

function cmd(name: string): CommandEntry {
  return { name, body: '', source: 'global' }
}

describe('rankCommands', () => {
  const commands = [cmd('goal'), cmd('plan'), cmd('read-file'), cmd('review'), cmd('test')]

  it('returns everything alphabetically for an empty query', () => {
    expect(rankCommands(commands, '', 10).map(c => c.name)).toEqual([
      'goal', 'plan', 'read-file', 'review', 'test',
    ])
  })

  it('ranks exact before prefix before substring', () => {
    const list = [cmd('run-tests'), cmd('run'), cmd('dry-run')]
    expect(rankCommands(list, 'run', 10).map(c => c.name)).toEqual(['run', 'run-tests', 'dry-run'])
  })

  it('excludes non-matching names', () => {
    const ranked = rankCommands(commands, 'xyz', 10)
    expect(ranked).toHaveLength(0)
  })

  it('caps results at the limit', () => {
    const list = [cmd('a'), cmd('b'), cmd('c'), cmd('d')]
    expect(rankCommands(list, '', 2)).toHaveLength(2)
  })
})
