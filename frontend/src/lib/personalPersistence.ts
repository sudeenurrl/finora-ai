import type { PersonalData } from '../types/auth'

export type PersonalSaveStatus = 'saved' | 'saving' | 'error'

interface PendingSnapshot extends PersonalData {
  sessionToken: string
  revision: number
}

export interface PersonalSaveQueue {
  enqueue: (sessionToken: string, data: PersonalData) => Promise<void>
  invalidate: () => void
}

export function createPersonalSaveQueue(
  save: (sessionToken: string, data: PersonalData) => Promise<void>,
  onStatusChange: (status: PersonalSaveStatus) => void,
): PersonalSaveQueue {
  let epoch = 0
  let revision = 0
  let savedRevision = 0
  let writing = false
  let latest: PendingSnapshot | undefined
  let worker: Promise<void> = Promise.resolve()

  const invalidate = () => {
    epoch += 1
    revision = 0
    savedRevision = 0
    latest = undefined
    writing = false
  }

  const enqueue = (sessionToken: string, data: PersonalData) => {
    const activeEpoch = epoch
    const nextRevision = revision + 1
    revision = nextRevision
    latest = {
      sessionToken,
      revision: nextRevision,
      profile: { ...data.profile, priorities: [...data.profile.priorities] },
      plans: data.plans.map((plan) => ({
        ...plan,
        allocations: plan.allocations.map((allocation) => ({ ...allocation })),
      })),
    }
    onStatusChange('saving')
    if (writing) return worker

    writing = true
    worker = (async () => {
      try {
        while (epoch === activeEpoch && savedRevision < revision) {
          const snapshot: PendingSnapshot | undefined = latest
          if (!snapshot) return
          try {
            await save(snapshot.sessionToken, {
              profile: snapshot.profile,
              plans: snapshot.plans,
            })
          } catch {
            if (epoch !== activeEpoch) return
            if (latest?.revision !== snapshot.revision) continue
            onStatusChange('error')
            return
          }
          if (epoch !== activeEpoch) return
          savedRevision = snapshot.revision
          if (latest?.revision === snapshot.revision) {
            onStatusChange('saved')
          }
        }
      } finally {
        if (epoch === activeEpoch) writing = false
      }
    })()
    return worker
  }

  return { enqueue, invalidate }
}
