// The quick look: one timeline over a board drawn in HTML, scrubbed by scroll. Every animation is paused and spans the
// same story clock, so one currentTime per frame keeps them in step and scrolling up rewinds.
const view = document.querySelector<HTMLElement>('.q-view')
if (view) quick(view)

function quick(view: HTMLElement) {
  const END = 13.6 // story seconds; the scroll range maps onto these
  const BAR = 61 // the sticky bar's height, where the pin starts
  const fit = view.querySelector<HTMLElement>('.q-fit')!
  const world = view.querySelector<HTMLElement>('.q-world')!
  const bg = world.querySelector<HTMLElement>('.q-bg')!
  const sec = view.closest('section')!
  const track = sec.querySelector<HTMLElement>('.q-track')!, pin = sec.querySelector<HTMLElement>('.q-pin')!
  const q = <T extends Element = HTMLElement>(k: string) => world.querySelector<T>(`[data-q="${k}"]`)!
  const qa = <T extends Element = HTMLElement>(k: string) => [...world.querySelectorAll<T>(`[data-q="${k}"]`)]
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const narrow = matchMedia('(max-width: 900px)')
  const size = () => narrow.matches ? { vw: 440, vh: 550 } : { vw: 1280, vh: 800 }

  type Box = { x: number, y: number, w: number, h: number }
  // offset boxes ignore transforms, so these are world units whatever the camera is doing
  const box = (el: HTMLElement): Box => {
    let x = 0, y = 0
    for (let e: HTMLElement | null = el; e && e !== world; e = e.offsetParent as HTMLElement | null) { x += e.offsetLeft; y += e.offsetTop }
    return { x, y, w: el.offsetWidth, h: el.offsetHeight }
  }
  const around = (...els: HTMLElement[]): Box => {
    const bs = els.map(box), pad = 36
    const x = Math.min(...bs.map(b => b.x)) - pad, y = Math.min(...bs.map(b => b.y)) - pad
    return { x, y, w: Math.max(...bs.map(b => b.x + b.w)) - x + pad, h: Math.max(...bs.map(b => b.y + b.h)) - y + pad }
  }
  const shot = (r: Box) => {
    const { vw, vh } = size(), s = Math.min(vw / r.w, vh / r.h, 1.6)
    return `translate(${vw / 2 - (r.x + r.w / 2) * s}px,${vh / 2 - (r.y + r.h / 2) * s}px) scale(${s})`
  }
  // depth: the background files trail the camera, moving about 40% as far on screen as the foreground does
  const drift = (r: Box, o: Box) => `${.6 * (r.x + r.w / 2 - o.x - o.w / 2)}px ${.6 * (r.y + r.h / 2 - o.y - o.h / 2)}px`

  // hand-drawn paths, computed from the boxes they mark so they land on them
  const pt = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`
  const arrow = (x1: number, y1: number, x2: number, y2: number, bend: number) => {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy)
    const cx = (x1 + x2) / 2 - dy / len * bend, cy = (y1 + y2) / 2 + dx / len * bend
    const a = Math.atan2(y2 - cy, x2 - cx), head = (t: number) => pt(x2 - 10 * Math.cos(a + t), y2 - 10 * Math.sin(a + t))
    return `M${pt(x1, y1)}Q${pt(cx, cy)} ${pt(x2, y2)}M${head(.5)}L${pt(x2, y2)}L${head(-.5)}`
  }
  const ellipse = (b: Box) => {
    // a little more than one turn, widening slightly so the end overshoots the start like a real pen
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2, rx = b.w / 2 + 18, ry = b.h / 2 + 14, tilt = -.05, a0 = -2.5, n = 72
    let d = ''
    for (let i = 0; i <= n; i++) {
      const a = a0 + (Math.PI * 2 + .5) * i / n, k = 1 + .07 * i / n
      const ex = Math.cos(a) * rx * k, ey = Math.sin(a) * ry * k
      d += (i ? 'L' : 'M') + pt(cx + ex * Math.cos(tilt) - ey * Math.sin(tilt), cy + ex * Math.sin(tilt) + ey * Math.cos(tilt))
    }
    return d
  }

  const anims: Animation[] = []
  let cam: Animation[] = []
  type F = Keyframe & { t: number }
  const clock = (el: Element, kf: Keyframe[]) => {
    const a = el.animate(kf, { duration: END * 1000, fill: 'both' })
    a.pause()
    return a
  }
  const run = (el: Element, frames: F[]) => {
    const kf: Keyframe[] = frames.map(({ t, ...k }) => ({ easing: 'cubic-bezier(.22,1,.36,1)', ...k, offset: t / END }))
    if (kf[0].offset! > 0) kf.unshift({ ...kf[0], offset: 0, easing: 'linear' })
    if (kf.at(-1)!.offset! < 1) kf.push({ ...kf.at(-1)!, offset: 1 })
    anims.push(clock(el, kf))
  }
  const show = (el: Element, t: number, from = 'translate(0,10px)', d = .45) =>
    run(el, [{ t, opacity: 0, transform: from }, { t: t + d, opacity: 1, transform: 'none' }])
  const draw = (el: Element, t: number, d: number) =>
    run(el, [{ t, strokeDashoffset: 1, easing: 'cubic-bezier(.45,0,.25,1)' }, { t: t + d, strokeDashoffset: 0 }])
  // typing is a cover sliding off the text in steps, so only a transform moves
  const type = (el: HTMLElement, t: number, d: number) => {
    const cv = el.appendChild(document.createElement('span'))
    cv.className = 'q-cv'
    run(cv, [{ t, translate: '0 0', easing: `steps(${el.textContent!.trim().length},end)` }, { t: t + d, translate: '100% 0' }])
  }

  // pen and arrows, from the boxes they mark; redrawn when the layout changes, since narrow screens move the note
  function ink() {
    const nb = qa('n').map(box)
    qa<SVGPathElement>('a').forEach((p, i) => {
      const a = nb[i], b = nb[i + 1]
      p.setAttribute('d', arrow(a.x + a.w / 2, a.y + a.h + 5, b.x + b.w / 2, b.y - 6, 7))
    })
    q('pen').setAttribute('d', ellipse(nb[3]))
    const n = box(q('note')), tg = box(q('target')), d = box(q('diff')), y = tg.y + tg.h / 2
    // beside the diff it points left into the line; below it, it climbs the diff's right edge
    q('na').setAttribute('d', n.y > d.y + d.h ? arrow(n.x + n.w - 24, n.y - 8, d.x + d.w + 6, y, 30) : arrow(n.x - 8, n.y + n.h / 2, d.x + d.w + 6, y, -22))
    for (const p of world.querySelectorAll('.q-ink path')) p.setAttribute('pathLength', '1')
  }

  function build() {
    const card = q('card'), diag = q('diag'), diff = q('diff'), rev = q('rev'), note = q('note'), fix = q('fix')
    const nodes = qa('n'), pen = q('pen'), na = q('na')
    ink()
    if (reduced) return

    // 1. a board of a big repo
    show(card, .3)
    // 2. the agent streams a line and draws the diagram
    type(q('m1'), 2.8, .8)
    show(q('tool'), 3.5, 'none', .3)
    show(diag, 3.7, 'scale(.96)')
    nodes.forEach((el, i) => show(el, 4 + i * .45, 'translate(0,6px)', .35))
    qa('a').forEach((p, i) => draw(p, 4.25 + i * .45, .3))
    // 3. your pen is the prompt
    draw(pen, 6.4, .6)
    show(fix, 7.05, 'rotate(-4deg) translate(-6px,0)', .35)
    show(q('me'), 7.6, 'none', .2)
    type(q('me'), 7.65, .8)
    // 4. a second agent reviews next to the diff
    type(q('m2'), 8.7, .7)
    show(diff, 9.2, 'translate(0,28px)', .55)
    show(rev, 10.1, 'translate(18px,0)')
    type(q('m3'), 10.3, .6)
    show(note, 11.6, 'translate(0,-12px) scale(1.04)', .35)
    draw(na, 12, .4)
    // 5. tests pass
    show(q('test'), 12.4, 'none', .3)
    run(q('run'), [{ t: 12.4, opacity: 1 }, { t: 13.1, opacity: 1 }, { t: 13.25, opacity: 0 }])
    run(q('ok'), [{ t: 13.1, opacity: 0, transform: 'scale(.6)' }, { t: 13.4, opacity: 1, transform: 'none', easing: 'cubic-bezier(.34,1.56,.64,1)' }])
  }

  // the camera: one transform on the world; each beat frames a set of elements
  function shots(): [number, Box][] {
    const card = q('card'), diag = q('diag'), lr = qa('n')[3], fix = q('fix'), diff = q('diff'), rev = q('rev'), note = q('note')
    // the overview crops windows at the frame edge, so the board reads as going on past it
    if (narrow.matches) {
      // one whole subject at a time, so no text is ever cut at the edge
      const ov = { x: 450, y: 100, w: 1500, h: 1300 }, end = around(diff, note)
      end.w += 24 // room for the note's arrow, which bows out past the diff's right edge
      return [[0, ov], [1.6, ov], [2.5, around(card)], [3.6, around(card)], [4.1, around(diag)], [6, around(diag)],
        [6.3, around(lr, fix)], [7.4, around(lr, fix)], [7.7, around(card)], [9.4, around(card)], [10, around(rev)],
        [11.25, around(rev)], [11.65, end]]
    }
    const ov = { x: 120, y: 120, w: 2160, h: 1350 }
    // it ends on the review rather than pulling back, so the diff stays readable through the hold
    return [[0, ov], [1.6, ov], [2.6, around(card, diag)], [5.7, around(card, diag)], [6.3, around(card, lr, fix)],
      [9.3, around(card, lr, fix)], [10.1, around(diff, rev, note)]]
  }
  const finalShot = () => shot(shots().at(-1)![1])

  build()
  const scale = () => { fit.style.transform = `scale(${view.clientWidth / size().vw})` }
  if (reduced) {
    world.style.transform = finalShot()
    new ResizeObserver(scale).observe(view)
    return
  }
  sec.classList.add('q-on')

  // the steps on the rail: where each one is current from, and the story time its button jumps to
  const STEPS = [[0, 5.4], [6.2, 8.4], [9.6, 12.4], [12.45, END]]
  const rail = [...sec.querySelectorAll<HTMLButtonElement>('.q-rail button')]
  // a short still before the story starts and a hold on the final frame before the board unpins
  const toTime = (p: number) => Math.min(1, Math.max(0, (p - .05) / .85)) * END
  const toProgress = (t: number) => .05 + t / END * .85
  let dist = 1, now = -1, step = -1
  function camera() {
    cam.forEach(a => a.cancel())
    ink()
    const ss = shots(), o = ss[0][1], ease = 'cubic-bezier(.65,0,.35,1)'
    cam = [clock(world, ss.map(([t, r]): Keyframe => ({ offset: t / END, transform: shot(r), easing: ease })).concat({ offset: 1, transform: finalShot() })),
      clock(bg, ss.map(([t, r]): Keyframe => ({ offset: t / END, translate: drift(r, o), easing: ease })).concat({ offset: 1, translate: drift(ss.at(-1)![1], o) }))]
    if (now >= 0) cam.forEach(a => { a.currentTime = now * 1000 })
  }
  const seek = (t: number) => {
    if (t === now) return
    now = t
    for (const a of anims) a.currentTime = t * 1000
    for (const a of cam) a.currentTime = t * 1000
    const s = STEPS.reduce((n, [from], i) => t >= from ? i : n, 0)
    if (s !== step) { rail.forEach((b, i) => i === s ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')); step = s }
  }
  // one layout read per frame: where the track is
  let queued = false
  const frame = () => { queued = false; seek(toTime((BAR - track.getBoundingClientRect().top) / dist)) }
  const tick = () => { if (!queued) { queued = true; requestAnimationFrame(frame) } }
  const ro = new ResizeObserver(() => { scale(); dist = Math.max(1, track.offsetHeight - pin.offsetHeight); tick() })
  ro.observe(track)
  ro.observe(view)
  narrow.addEventListener('change', () => { camera(); now = -1; tick() })
  addEventListener('scroll', tick, { passive: true })
  rail.forEach((b, i) => {
    b.onclick = () => scrollTo({ top: track.getBoundingClientRect().top + scrollY - BAR + dist * toProgress(STEPS[i][1]), behavior: 'smooth' })
  })
  camera()
  tick()
}
