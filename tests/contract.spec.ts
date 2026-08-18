import { describe, expect, it } from 'vitest'
import { commandEntrySchema } from '../src/contract.ts'

describe('commandEntrySchema', () => {
  it('accepts a fully populated entry', () => {
    const parsed = commandEntrySchema.parse({
      name: 'review',
      description: 'd',
      argument: 'a',
      body: 'b',
      source: 'global',
    })
    expect(parsed.name).toBe('review')
    expect(parsed.source).toBe('global')
  })

  it('accepts missing optional fields', () => {
    expect(() => commandEntrySchema.parse({ name: 'x', body: 'y', source: 'project' })).not.toThrow()
  })

  it('rejects an empty name', () => {
    expect(() => commandEntrySchema.parse({ name: '', body: 'y', source: 'global' })).toThrow()
  })

  it('rejects an unknown source', () => {
    expect(() => commandEntrySchema.parse({ name: 'x', body: 'y', source: 'bogus' })).toThrow()
  })
})
