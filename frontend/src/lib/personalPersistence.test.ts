import { describe, expect, it } from 'vitest'
import { createPersonalSaveQueue, type PersonalSaveStatus } from './personalPersistence'
import type { PersonalData } from '../types/auth'

function deferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise
    reject = rejectPromise
  })
  return { promise, resolve, reject }
}

function profile(firstName: string): PersonalData {
  return {
    profile: { firstName, priorities: [] },
    plans: [],
  }
}

describe('personal data save queue', () => {
  it('serializes rapid edits and writes the newest snapshot last', async () => {
    const firstWrite = deferred<void>()
    const writes: string[] = []
    const statuses: PersonalSaveStatus[] = []
    const queue = createPersonalSaveQueue(async (_token, data) => {
      writes.push(data.profile.firstName)
      if (writes.length === 1) await firstWrite.promise
    }, (status) => statuses.push(status))

    const pending = queue.enqueue('session-a', profile('A'))
    void queue.enqueue('session-a', profile('Av'))
    void queue.enqueue('session-a', profile('Avery'))
    expect(writes).toEqual(['A'])

    firstWrite.resolve()
    await pending

    expect(writes).toEqual(['A', 'Avery'])
    expect(statuses.at(-1)).toBe('saved')
  })

  it('prevents stale in-flight writes from saving another account or changing status', async () => {
    const staleWrite = deferred<void>()
    const writes: Array<{ token: string; name: string }> = []
    const statuses: PersonalSaveStatus[] = []
    const queue = createPersonalSaveQueue(async (token, data) => {
      writes.push({ token, name: data.profile.firstName })
      if (token === 'old-session') await staleWrite.promise
    }, (status) => statuses.push(status))

    const oldRequest = queue.enqueue('old-session', profile('Old account'))
    queue.invalidate()
    await queue.enqueue('new-session', profile('New account'))
    staleWrite.resolve()
    await oldRequest

    expect(writes).toEqual([
      { token: 'old-session', name: 'Old account' },
      { token: 'new-session', name: 'New account' },
    ])
    expect(statuses).toEqual(['saving', 'saving', 'saved'])
  })

  it('reports database write failures instead of marking data saved', async () => {
    const statuses: PersonalSaveStatus[] = []
    const queue = createPersonalSaveQueue(async () => {
      throw new Error('disk write failed')
    }, (status) => statuses.push(status))

    await queue.enqueue('session-a', profile('Avery'))

    expect(statuses).toEqual(['saving', 'error'])
  })
})
