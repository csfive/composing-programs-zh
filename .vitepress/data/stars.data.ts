export interface StarsData {
  stars: number
}

declare const data: StarsData
export { data }

const REPO = 'csfive/composing-programs-zh'
const FALLBACK_STARS = 695
const FETCH_TIMEOUT_MS = 5000

async function fetchFromGitHub(): Promise<number | null> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'composing-programs-zh',
  }
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const res = await fetch(`https://api.github.com/repos/${REPO}`, {
    headers,
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  })
  if (!res.ok) return null
  const json = (await res.json()) as { stargazers_count?: unknown }
  return typeof json.stargazers_count === 'number' && json.stargazers_count >= 0
    ? json.stargazers_count
    : null
}

async function fetchFromUngh(): Promise<number | null> {
  const res = await fetch(`https://ungh.cc/repos/${REPO}`, {
    headers: { 'User-Agent': 'composing-programs-zh' },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  })
  if (!res.ok) return null
  const json = (await res.json()) as { repo?: { stars?: unknown } }
  const count = json.repo?.stars
  return typeof count === 'number' && count >= 0 ? count : null
}

export default {
  async load(): Promise<StarsData> {
    for (const fetcher of [fetchFromGitHub, fetchFromUngh]) {
      try {
        const count = await fetcher()
        if (count !== null) {
          return { stars: count }
        }
      } catch {
        // Try next source or fall back to static value
      }
    }
    return { stars: FALLBACK_STARS }
  },
}
