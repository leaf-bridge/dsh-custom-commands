import { describe, expect, it } from 'vitest'
import { parseCommandFile, parseQuery, expandCommandBody } from '../src/commands.ts'

describe('parseCommandFile', () => {
  it('parses frontmatter and the template body', () => {
    const text = '---\ndescription: review changes\nargument: target files\n---\nReview $ARGUMENTS.\n'
    expect(parseCommandFile(text, 'review')).toEqual({
      name: 'review',
      description: 'review changes',
      argument: 'target files',
      body: 'Review $ARGUMENTS.',
    })
  })

  it('treats the whole file as body when there is no frontmatter', () => {
    const parsed = parseCommandFile('just body\n', 'cmd')
    expect(parsed.description).toBeUndefined()
    expect(parsed.argument).toBeUndefined()
    expect(parsed.body).toBe('just body')
  })

  it('ignores unknown keys and empty values', () => {
    const parsed = parseCommandFile('---\nunknown: x\ndescription:\nargument:\n---\nbody\n', 'c')
    expect(parsed.description).toBeUndefined()
    expect(parsed.argument).toBeUndefined()
    expect(parsed.body).toBe('body')
  })

  it('omits undefined optional keys so results stay JSON-safe', () => {
    // The Typert gateway rejects `undefined` values at the wire boundary, so a
    // missing description/argument must not leave a present-but-undefined key.
    const parsed = parseCommandFile('just body\n', 'cmd')
    expect('description' in parsed).toBe(false)
    expect('argument' in parsed).toBe(false)
    expect(Object.keys(parsed).sort()).toEqual(['body', 'name'])
  })

  it('handles CRLF line endings', () => {
    const parsed = parseCommandFile('---\r\ndescription: d\r\n---\r\nbody\r\n', 'c')
    expect(parsed.description).toBe('d')
    expect(parsed.body).toBe('body')
  })
})

describe('parseQuery', () => {
  it('splits the name from whitespace-separated args', () => {
    expect(parseQuery('review foo bar')).toEqual({ name: 'review', args: ['foo', 'bar'] })
  })

  it('handles an empty or whitespace-only query', () => {
    expect(parseQuery('')).toEqual({ name: '', args: [] })
    expect(parseQuery('   ')).toEqual({ name: '', args: [] })
  })
})

describe('expandCommandBody', () => {
  it('expands $ARGUMENTS and $@ to all args space-joined', () => {
    expect(expandCommandBody('$ARGUMENTS|$@', ['x', 'y'])).toBe('x y|x y')
  })

  it('expands positional $1..$9', () => {
    expect(expandCommandBody('$1 $2 $3', ['a', 'b'])).toBe('a b ')
  })

  it('expands missing args to empty and $$ to a literal dollar', () => {
    expect(expandCommandBody('$$', [])).toBe('$')
    expect(expandCommandBody('$3', ['a', 'b'])).toBe('')
    expect(expandCommandBody('$ARGUMENTS', ['a', 'b'])).toBe('a b')
  })

  it('leaves unrelated text alone', () => {
    expect(expandCommandBody('hello world $name', ['a'])).toBe('hello world $name')
    expect(expandCommandBody('$1', ['a'])).toBe('a')
  })
})
