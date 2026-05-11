interface CacheEntry<T> {
  data: T
  expiresAt: number
}

export function createCache(defaultTTL = 60_000, maxSize = 200) {
  const store = new Map<string, CacheEntry<unknown>>()

  function get<T>(key: string): T | undefined {
    const entry = store.get(key)
    if (!entry) return undefined
    if (Date.now() > entry.expiresAt) {
      store.delete(key)
      return undefined
    }
    return entry.data as T
  }

  function set<T>(key: string, data: T, ttl?: number): void {
    if (store.size >= maxSize) {
      const firstKey = store.keys().next().value
      if (firstKey !== undefined) store.delete(firstKey)
    }
    store.set(key, { data, expiresAt: Date.now() + (ttl ?? defaultTTL) })
  }

  function del(key: string): void {
    store.delete(key)
  }

  function clear(pattern?: string): void {
    if (pattern === undefined) {
      store.clear()
      return
    }
    for (const key of store.keys()) {
      if (key.includes(pattern)) store.delete(key)
    }
  }

  function size(): number {
    let count = 0
    for (const entry of store.values()) {
      if (Date.now() <= entry.expiresAt) count++
    }
    return count
  }

  return { get, set, del, clear, size }
}

export type CacheStore = ReturnType<typeof createCache>
