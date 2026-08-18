import { afterEach, describe, expect, it } from 'vitest'
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { discoverCommands } from '../src/discover.ts'

const roots: string[] = []

afterEach(async () => {
  await Promise.all(roots.splice(0).map(root => rm(root, { recursive: true, force: true })))
})

describe('discoverCommands', () => {
  it('discovers *.md files and lets project commands shadow custom ones', async () => {
    const root = await mkdtemp(join(tmpdir(), 'dsh-commands-'))
    roots.push(root)
    const project = join(root, '.dsh', 'commands')
    const extra = join(root, 'extra')
    await mkdir(project, { recursive: true })
    await mkdir(extra, { recursive: true })

    await writeFile(join(project, 'shared.md'), '---\ndescription: project\n---\nproject body')
    await writeFile(join(extra, 'shared.md'), '---\ndescription: extra\n---\nextra body')
    await writeFile(join(extra, 'only.md'), '---\ndescription: only\n---\nonly body')
    await writeFile(join(project, 'note.txt'), 'ignored')

    const result = await discoverCommands(root, [extra], 100)
    const byName = Object.fromEntries(result.map(c => [c.name, c]))

    expect(byName.shared.description).toBe('project')
    expect(byName.shared.source).toBe('project')
    expect(byName.only.body).toBe('only body')
    expect(byName.only.source).toBe('custom')
    expect(byName['note.txt']).toBeUndefined()
  })

  it('respects the max cap', async () => {
    const root = await mkdtemp(join(tmpdir(), 'dsh-commands-'))
    roots.push(root)
    const extra = join(root, 'extra')
    await mkdir(extra, { recursive: true })
    await writeFile(join(extra, 'a.md'), 'a')
    await writeFile(join(extra, 'b.md'), 'b')
    await writeFile(join(extra, 'c.md'), 'c')

    const result = await discoverCommands(root, [extra], 2)
    expect(result).toHaveLength(2)
  })

  it('returns an empty list when nothing exists', async () => {
    const root = await mkdtemp(join(tmpdir(), 'dsh-commands-'))
    roots.push(root)
    expect(await discoverCommands(root, [], 100)).toEqual([])
  })
})
