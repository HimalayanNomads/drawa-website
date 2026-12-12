import { onStars } from './stars'
import './quick'
type Mode = 'light' | 'dark'
const KEY = 'drawa-site:theme'
const root = document.documentElement
const $ = <T extends Element = HTMLElement>(sel: string) => document.querySelector<T>(sel)!
const saved = (): Record<string, string> => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {} } catch { return {} } }
const ICON = {
  sun: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.75"/><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6L18 18M6 18l1.4-1.4M16.6 7.4L18 6"/></svg>',
  moon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 14.25A7.75 7.75 0 1 1 9.75 4.5a6.25 6.25 0 0 0 9.75 9.75Z"/></svg>',
  play: '<svg viewBox="0 0 16 16" aria-hidden="true" class="fill"><path d="M4.5 2.8v10.4L13 8z"/></svg>',
  pause: '<svg viewBox="0 0 16 16" aria-hidden="true" class="fill"><path d="M4 2.5h3v11H4zM9 2.5h3v11H9z"/></svg>',
}
const announce = (text: string) => { $('#announce').textContent = text }

// theme
const btn = $<HTMLButtonElement>('#theme')
function apply(mode: Mode, remember: boolean) {
  const c = saved()
  root.dataset.theme = mode
  root.dataset.scheme = c[mode] ?? `claude-${mode}`
  btn.innerHTML = mode === 'dark' ? ICON.moon : ICON.sun
  btn.title = `Switch to ${mode === 'dark' ? 'light' : 'dark'} mode`
  btn.setAttribute('aria-label', btn.title)
  if (remember) try { localStorage.setItem(KEY, JSON.stringify({ ...c, mode })) } catch {}
}
btn.onclick = () => apply(root.dataset.theme === 'dark' ? 'light' : 'dark', true)
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => { if (!saved().mode) apply(e.matches ? 'dark' : 'light', false) })
apply(root.dataset.theme as Mode, false)
btn.hidden = false

// videos: no autoplay attribute, so reduced motion never starts them; one small play/pause button each
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const userPaused = new WeakSet<HTMLVideoElement>()
for (const b of document.querySelectorAll<HTMLButtonElement>('.a-play')) {
  const v = $<HTMLVideoElement>(`#${b.dataset.for}`)
  const sync = () => {
    b.innerHTML = v.paused ? ICON.play : ICON.pause
    b.setAttribute('aria-label', v.paused ? 'Play video' : 'Pause video')
  }
  v.addEventListener('play', sync)
  v.addEventListener('pause', sync)
  b.onclick = () => {
    if (v.paused) { userPaused.delete(v); v.play().catch(() => {}) } else { userPaused.add(v); v.pause() }
  }
  sync()
  b.hidden = false
}

// pro.* may not be recorded yet; a missing file comes back as the SPA's HTML, so check the type, not just the status
const pro = $<HTMLVideoElement>('#pro')
fetch('/demo/pro.mp4', { method: 'HEAD' })
  .then(r => { if (!r.ok || !r.headers.get('content-type')?.startsWith('video/')) throw 0 })
  .then(() => {
    // plays only while on screen, and never resumes after the visitor paused it
    if (!reduced) new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) { if (!pro.paused) pro.pause() } else if (!userPaused.has(pro)) pro.play().catch(() => {})
    }, { threshold: .4 }).observe(pro)
  })
  .catch(() => {
    pro.hidden = true
    pro.nextElementSibling!.removeAttribute('hidden')
    $<HTMLButtonElement>('[data-for="pro"]').hidden = true
  })

// copy buttons: each command box has its own Copy button.
// On a refused clipboard, select the command in the install section so the visitor can copy it by hand.
for (const box of document.querySelectorAll<HTMLElement>('[data-copy]')) {
  const b = box.querySelector<HTMLButtonElement>('.copy')!
  const text = b.textContent!, label = b.getAttribute('aria-label')
  b.onclick = async () => {
    try { await navigator.clipboard.writeText(box.dataset.copy!) } catch {
      const code = box.querySelector('code') ?? $('#install code')
      code.scrollIntoView({ block: 'center' })
      getSelection()?.selectAllChildren(code)
      announce('Command selected, press Ctrl+C to copy')
      return
    }
    b.textContent = 'Copied'
    b.setAttribute('aria-label', 'Copied install command')
    b.classList.add('done')
    announce('Copied')
    setTimeout(() => {
      b.textContent = text
      if (label) b.setAttribute('aria-label', label); else b.removeAttribute('aria-label')
      b.classList.remove('done')
    }, 1600)
  }
}

// one reveal per block below the fold, once; skipped entirely under reduced motion
if (!reduced && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) }
  }), { rootMargin: '0px 0px -8% 0px' })
  for (const r of document.querySelectorAll('.a-sec .wrap>*, .a-block')) {
    if (r.getBoundingClientRect().top > innerHeight) { r.classList.add('reveal'); io.observe(r) }
  }
}

// the hand-drawn notes draw in once when seen; under reduced motion they never get .draw, so they just show
if (!reduced && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target) }
  }), { rootMargin: '0px 0px -15% 0px' })
  for (const n of document.querySelectorAll('.a-note, .a-board')) { n.classList.add('draw'); io.observe(n) }
}

// "Works with" in three trial styles, picked with ?works=typing|chips|sentence (typing by default). The HTML holds
// the sentence, so no script (or ?works=sentence) leaves that. Chips and typing show the CLI commands Drawa drives,
// since Anthropic and OpenAI don't allow their logos.
const AGENTS = [
  { cmd: 'claude', name: 'Claude Code', url: 'https://claude.com/claude-code' },
  { cmd: 'codex', name: 'Codex', url: 'https://developers.openai.com/codex/cli' },
  { cmd: 'opencode', name: 'OpenCode', url: 'https://opencode.ai' },
  { cmd: 'agy', name: 'Antigravity', url: 'https://antigravity.google' },
]
const works = $('[data-works]')
const style = new URLSearchParams(location.search).get('works') ?? 'typing'
const chips = () => {
  const row = document.createElement('ul')
  row.className = 'a-chips'
  for (const a of AGENTS) {
    const li = document.createElement('li')
    li.innerHTML = `<a href="${a.url}" title="${a.name}"><code>${a.cmd}</code></a>`
    row.append(li)
  }
  return row
}
const label = (t: string) => Object.assign(document.createElement('p'), { className: 'a-works-label', textContent: t })
if (style === 'chips' || (style === 'typing' && reduced)) {
  works.replaceChildren(label('Drives the CLI you already use'), chips())
  works.classList.add('as-chips')
} else if (style === 'typing') {
  // the longest command sits invisibly in the same grid cell, so the box hugs it without resizing while typing
  const longest = AGENTS.reduce((a, b) => (b.cmd.length > a.cmd.length ? b : a)).cmd
  const term = document.createElement('span')
  term.className = 'a-term'
  term.setAttribute('aria-hidden', 'true')
  term.innerHTML = `<span class="p">$</span><span class="w"><span class="ghost">${longest}</span><span class="live"><span class="t"></span><span class="cur"></span></span></span>`
  const names = Object.assign(document.createElement('span'), { className: 'sr', textContent: `Works with ${AGENTS.map(a => a.name).join(', ')}.` })
  // trial layouts: ?term=inline (one line, no box) or ?term=row (label and box on one line)
  const look = new URLSearchParams(location.search).get('term') ?? 'inline'
  // three facts with an icon each; "Works with" and its command stay together when the row wraps on phones
  const svg = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`
  // phones get the short label so the three facts fit one line
  const fact = (icon: string, text: string, short: string, ...more: Node[]) => {
    const item = Object.assign(document.createElement('span'), { className: 'a-fact' })
    item.innerHTML = svg(icon)
    const long = Object.assign(document.createElement('span'), { className: 'f-l', textContent: text })
    const brief = Object.assign(document.createElement('span'), { className: 'f-s', textContent: short })
    item.append(long, ...(short ? [brief] : []), ...more)
    return item
  }
  works.replaceChildren(
    ...(look === 'inline'
      ? [fact('<path d="M20 6 9 17l-5-5"/>', 'Free and open source', 'Open source'),
         fact('<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>', 'Runs locally', 'Local'),
         fact('<path d="m4 17 6-6-6-6M12 19h8"/>', 'Works with', '', term)]
      : [label('Drives the CLI you already use'), term]),
    names)
  works.classList.add('as-typing', `t-${look}`)
  const t = term.querySelector<HTMLElement>('.t')!
  const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
  ;(async () => {
    // one pass through the agents, then rest on the first: motion that never stops pulls the eye from the headline
    for (const [k, a] of [...AGENTS, AGENTS[0]].entries()) {
      const w = a.cmd
      for (let n = 1; n <= w.length; n++) { t.textContent = w.slice(0, n); await wait(70) }
      if (k === AGENTS.length) break
      await wait(1600)
      for (let n = w.length - 1; n >= 0; n--) { t.textContent = w.slice(0, n); await wait(30) }
      await wait(250)
    }
    term.classList.add('done')
  })()
}

const bar = $('.bar')
new IntersectionObserver(([e]) => bar.classList.toggle('stuck', !e.isIntersecting)).observe($('h1'))
// the nav Install only shows once the hero's buttons have scrolled away, so the page never offers two at once
new IntersectionObserver(([e]) => bar.classList.toggle('bar-cta', !e.isIntersecting)).observe($('.a-hero-act'))
// after the jump, point at the command so the eye lands on it
$('.a-install').addEventListener('click', () => {
  if (reduced) return
  setTimeout(() => $('#install .cmd').animate(
    [{ boxShadow: '0 0 0 0 var(--accent)' }, { boxShadow: '0 0 0 4px var(--accent)' }, { boxShadow: '0 0 0 0 transparent' }],
    { duration: 900, easing: 'ease-out' }), 450)
})

// people and numbers, from the build-time contributors.json and the live star count
type Person = { login: string; avatar: string; url: string; commits: number; prs: number; issues: number; comments: number }
const MAINTAINERS = ['probablysamir', 'n1rjal']
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: (Node | string)[]) => {
  const e = Object.assign(document.createElement(tag), props)
  e.append(...kids)
  return e
}
const face = (p: Person, size: number, alt = '') => el('img', { src: `${p.avatar}&s=${size * 2}`, alt, width: size, height: size, loading: 'lazy' })

onStars(n => {
  for (const s of document.querySelectorAll<HTMLElement>('.stars')) { s.textContent = n.toLocaleString('en'); s.hidden = false }
  // the nav button's label replaces its content for screen readers, so the count has to be in the label
  $('.bar a.btn[aria-label]').setAttribute('aria-label', `Drawa on GitHub, ${n.toLocaleString('en')} stars`)
})

const people: Promise<Person[]> = fetch('/contributors.json').then(r => r.ok ? r.json() : Promise.reject())
people.then(all => {
  const maint = $('#maintainers')
  maint.replaceChildren(...all.filter(p => MAINTAINERS.includes(p.login)).map(p =>
    el('li', {}, el('a', { href: p.url }, face(p, 48), el('span', {}, el('b', { textContent: p.login }), el('small', { textContent: 'Maintainer' }))))))
  maint.hidden = !maint.children.length
  $('#wall').replaceChildren(...all.filter(p => !MAINTAINERS.includes(p.login)).map(p =>
    el('li', {}, el('a', { href: p.url, title: p.login }, face(p, 40, p.login)))))
  $('.a-team .a-tile-h').textContent = `${all.length} contributors`
}).catch(() => {})

// the full table, for anyone who wants every number rather than the faces
people.then(all => {
  const box = $<HTMLDetailsElement>('.a-everyone')
  box.querySelector('summary')!.textContent = `Everyone who contributed (${all.length})`
  box.querySelector('tbody')!.replaceChildren(...all.map(p => el('tr', {},
    el('th', { scope: 'row' }, el('a', { href: p.url }, face(p, 20), p.login)),
    ...[p.commits, p.prs, p.issues, p.comments].map(n => el('td', { textContent: String(n) })))))
  box.hidden = false
}).catch(() => {})

// project activity from the build-time project.json: the numbers, then commits per week as bars
type Project = { start: string; releases: number; latest?: { tag: string; date: string; url: string }; merged: number; openPrs: number; issues: { open: number; closed: number }; commits: number; weeks: { from: string; counts: number[] } }
const when = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
const short = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en', { month: 'short', day: 'numeric', timeZone: 'UTC' })
// the board's hand-drawn arrow, tip at the bottom left; .l mirrors it for notes near the right edge
const ARROW = '<svg viewBox="6 2 30 24" aria-hidden="true"><path d="M33 3c-8 2-20 8-27 22M5 16l1 9 8-4"/></svg>'
fetch('/project.json').then(r => r.ok ? r.json() : Promise.reject()).then((p: Project) => {
  const stat = (n: number | (Node | string)[], label: string, href: string, ...more: (Node | string)[]) =>
    el('div', {}, el('dt', { textContent: label }), el('dd', { className: 'n' }, el('a', { href }, ...(Array.isArray(n) ? n : [String(n)]))), ...more)
  const repo = 'https://github.com/HimalayanNomads/drawa'
  const total = p.issues.closed + p.issues.open
  const bar = el('dd', { className: 'a-meter' }, el('span'))
  bar.setAttribute('aria-hidden', 'true')
  bar.style.setProperty('--f', String(total ? p.issues.closed / total : 0))
  const nums = $('.a-nums')
  nums.replaceChildren(
    stat(p.releases, 'releases', `${repo}/releases`,
      ...(p.latest ? [el('dd', { className: 'a-sub' }, 'latest ', el('a', { href: p.latest.url, textContent: p.latest.tag }), el('span', { className: 'a-sep', textContent: ' · ' }), el('span', { textContent: short(p.latest.date) }))] : [])),
    stat(p.merged, 'pull requests merged', `${repo}/pulls?q=is%3Amerged`),
    stat([String(p.issues.closed), el('small', { textContent: ` of ${total}` })], 'issues closed', `${repo}/issues`, bar),
    stat(p.commits, 'commits to main', `${repo}/commits/main`))
  nums.hidden = false

  const counts = p.weeks.counts, n = counts.length, top = Math.max(...counts, 1)
  const start = (i: number) => new Date(Date.parse(p.weeks.from) + i * 7 * 864e5).toISOString().slice(0, 10)
  const pct = (c: number) => Math.round(c / top * 1000) / 10
  const bars = $('.a-bars')
  $('.a-plot').style.setProperty('--n', String(n))
  bars.replaceChildren(...counts.map((c, i) => {
    const b = el('i', { className: c ? '' : 'zero', title: `Week of ${when(start(i))}: ${c}` })
    b.style.setProperty('--h', String(pct(c)))
    return b
  }))
  // a label on the first week that starts in each month
  $('.a-axis').replaceChildren(...counts.flatMap((_, i) => {
    const m = new Date(start(i)).toLocaleDateString('en', { month: 'short', timeZone: 'UTC' })
    if (i && m === new Date(start(i - 1)).toLocaleDateString('en', { month: 'short', timeZone: 'UTC' })) return []
    const s = el('span', { textContent: m })
    s.style.gridColumn = String(i + 1)
    return [s]
  }))
  // notes go on the weeks the data picks: the busiest one, and the last with any commits
  const note = (i: number, text: string) => {
    const a = el('span', { className: i > n / 2 ? 'a-ann l' : 'a-ann' }, el('b', { textContent: text }))
    a.insertAdjacentHTML('afterbegin', ARROW)
    a.style.setProperty('--i', String(i))
    a.style.setProperty('--h', String(pct(counts[i])))
    return a
  }
  const peak = counts.indexOf(top), last = n - 1 - [...counts].reverse().findIndex(c => c > 0)
  if (counts[peak]) bars.append(note(peak, 'busiest week'))
  if (last < n && last !== peak) {
    // the release name only when that release actually shipped in that week
    const from = Date.parse(start(last)), at = p.latest ? Date.parse(p.latest.date) : NaN
    bars.append(note(last, at >= from && at < from + 7 * 864e5 ? p.latest!.tag.replace(/\.0$/, '') : 'lately'))
  }
  $('.a-plot').setAttribute('aria-label', `Commits to main per week, from ${when(p.weeks.from)}: ${counts.join(', ')}`)
  $('.a-weeks figcaption').replaceChildren('Commits to main per week ', el('span', { textContent: `since ${when(p.weeks.from)}` }))
  $('.a-weeks').hidden = false
}).catch(() => {})

