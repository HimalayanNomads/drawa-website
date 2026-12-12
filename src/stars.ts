// Live count from GitHub, so the number doesn't wait for the next site build. repo.json (the build-time snapshot)
// covers a timeout or the visitor's 60/h unauthenticated API limit.
const snapshot: Promise<number> = fetch('/repo.json').then(r => r.json()).then(r => r.stars as number)
const live: Promise<number> = fetch('https://api.github.com/repos/HimalayanNomads/drawa', { signal: AbortSignal.timeout(3000) })
  .then(r => r.ok ? r.json() : Promise.reject())
  .then(r => r.stargazers_count as number)

export const stars: Promise<number> = live.catch(() => snapshot)

// paints the snapshot at once so buttons never sit blank, then the live count when it lands
export function onStars(paint: (n: number) => void) {
  let done = false
  live.then(n => { done = true; paint(n) }).catch(() => {})
  snapshot.then(n => done || paint(n)).catch(() => {})
}
