// A test of one idea (24 Nov 2026): you drive, and the car learns to drive by copying you. One page, one track.
// Drive a lap, watch your copy try the same track, see how it does on tracks it has never seen, then coach it by
// taking the wheel whenever it goes wrong. Nothing here is saved or sent anywhere. Open /teach.html on the dev server.
import './style.css'
import { CHECKPOINTS, STALL_STEPS, createCar, getInputs, step, type Car } from './sim'
import { think } from './brain'
import { DEFAULT_BUILD, brainShape, specOf } from './setup'
import { practiceTrack } from './track'
import { GRAND_PRIXES, raceCar, RACE_COUNT } from './race'
import { createControls } from './driver'
import { brainOf, copyError, fitBrain, type Sample } from './teach'
import { COL, H, W, clear, drawCar, drawCrash, drawMinimap, drawRays, drawTrack, follow, newCamera, withCamera } from './draw'
import { icon } from './icons'

const build = DEFAULT_BUILD
const shape = brainShape(build)
const spec = specOf(build)
const track = practiceTrack(0)
const TAKEOVER_WEIGHT = 3 // a correction counts for more than a moment of ordinary driving
const DROP_BEFORE_CRASH = 45 // the last three quarters of a second before a crash are not worth copying

document.getElementById('teach')!.innerHTML = `
<header class="t-top"><b>CRASH<span>LAB</span></b><em>Teach it · a test</em></header>
<main class="t-main">
  <div class="t-screen"><canvas id="tc" width="${W}" height="${H}" role="img" aria-label="The track, seen from above"></canvas></div>
  <div class="t-strip" id="tstats"></div>
  <p class="t-msg" id="tmsg" role="status"></p>
  <div class="t-actions" id="tactions"></div>
  <div class="pad t-pad" id="tpad">
    <button type="button" data-k="l" aria-label="Steer left">${icon('left')}</button><button type="button" data-k="r" aria-label="Steer right">${icon('right')}</button>
    <button type="button" data-k="d" aria-label="Brake">${icon('down')}</button><button type="button" data-k="u" aria-label="Gas">${icon('up')}</button>
  </div>
  <p class="t-help">Arrow keys or W A S D, or the buttons. Steering is gentle on a tap and full lock if you hold it.</p>
</main>`
const css = document.createElement('style')
css.textContent = `
body.teachpage { background: var(--asphalt); color: var(--on-asphalt); padding: 0; }
.t-top { display: flex; align-items: baseline; gap: 12px; padding: 12px 16px; font: 800 20px/1 var(--head); }
.t-top span { color: var(--flag); } .t-top em { font: 500 13px var(--body); color: var(--on-asphalt-muted); font-style: normal; }
.t-main { max-width: 860px; margin: 0 auto; padding: 0 16px 32px; display: grid; gap: 12px; }
.t-screen canvas { width: 100%; height: auto; display: block; border-radius: 6px; background: var(--ground); touch-action: none; }
.t-strip { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
.t-strip div { background: var(--asphalt-2); border-radius: 5px; padding: 8px 10px; }
.t-strip small { display: block; font: 700 11px var(--head); text-transform: uppercase; color: var(--on-asphalt-muted); }
.t-strip b { font: 800 20px/1.2 var(--head); }
.t-msg { margin: 0; min-height: 3em; font: 600 17px/1.4 var(--body); text-wrap: pretty; }
.t-actions { display: flex; flex-wrap: wrap; gap: 8px; }
.t-actions .btn { min-height: 48px; }
.t-pad { margin: 0; } .t-pad button { background: var(--asphalt-2); min-height: 60px; }
.t-help { margin: 0; font-size: 13px; color: var(--on-asphalt-muted); }
@media (max-width: 520px) { .t-strip { grid-template-columns: repeat(2, 1fr); } }
`
document.head.appendChild(css)

const $ = (id: string) => document.getElementById(id)!
const canvas = $('tc') as HTMLCanvasElement
const ctx = canvas.getContext('2d')!
const cam = newCamera()
const controls = createControls()
document.querySelectorAll<HTMLButtonElement>('#tpad button').forEach((btn) => {
  const k = btn.dataset.k!
  const set = (v: boolean) => (e: Event) => {
    e.preventDefault()
    controls.press(k, v)
  }
  btn.addEventListener('pointerdown', set(true))
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) btn.addEventListener(ev, set(false))
})

type Phase = 'idle' | 'drive' | 'watch' | 'coach' | 'result'
let phase: Phase = 'idle'
let car: Car = createCar(track, spec)
let samples: Sample[] = []
let attempt: Sample[] = [] // this drive's moments, kept only if it does not end in a crash straight away
let genome: number[] | null = null
let laps = 0
let corrections = 0 // moments the player took the wheel while coaching
let tookOver = false
let crashAt: { x: number; y: number } | null = null
let hold = 0
let lastLap = 0 // share of the lap the copy last drove
let unseen: number | null = null // tracks of Grand Prix 1 the copy finishes
let fitMs = 0

function say(text: string) {
  $('tmsg').textContent = text
}
function actions(list: [string, () => void, boolean?][]) {
  $('tactions').replaceChildren(
    ...list.map(([label, run, primary]) => {
      const b = Object.assign(document.createElement('button'), { type: 'button', className: 'btn' + (primary ? ' primary' : ''), textContent: label })
      b.addEventListener('click', run)
      return b
    }),
  )
}
function stats() {
  const alike = genome && samples.length ? Math.round(100 * (1 - Math.min(1, Math.sqrt(copyError(brainOf(genome, shape), samples))))) : null
  const cells: [string, string][] = [
    ['Your driving', (samples.length / 60).toFixed(0) + ' s · ' + laps + (laps === 1 ? ' lap' : ' laps')],
    ['Drives like you', alike === null ? '–' : alike + '%'],
    ['Your track', genome ? Math.round(lastLap * 100) + '%' : '–'],
    ['Unseen tracks', unseen === null ? '–' : unseen + ' of ' + RACE_COUNT],
  ]
  $('tstats').innerHTML = cells.map(([k, v]) => '<div><small>' + k + '</small><b>' + v + '</b></div>').join('')
}

function learn(more = false) {
  const t0 = performance.now()
  genome = fitBrain(samples, shape, more && genome ? { start: genome, epochs: 200 } : {})
  fitMs = Math.round(performance.now() - t0)
  unseen = raceCar({ name: 'copy', build, genome }, GRAND_PRIXES[0]).finished
}
function begin(p: Phase) {
  phase = p
  car = createCar(track, spec)
  attempt = []
  crashAt = null
  tookOver = false
  hold = 0
  follow(cam, car, true)
  controls.enable(p === 'drive' || p === 'coach')
  if (p === 'drive') {
    say(laps ? 'Drive another lap. Everything you do is added to what your car has learnt.' : 'Drive one lap. Your car is watching what you do.')
    actions([['Stop', showResult]])
  } else if (p === 'watch') {
    say('This is your copy, driving alone. It learnt from ' + (samples.length / 60).toFixed(0) + ' s of your driving in ' + fitMs + ' ms.')
    actions([['Skip', showResult]])
  } else if (p === 'coach') {
    say('Your copy is driving. Take the wheel the moment it goes wrong, then let go. It learns from every correction.')
    actions([['Stop coaching', showResult]])
  }
  stats()
}
function showResult() {
  phase = 'result'
  controls.enable(false)
  if (!genome) {
    say(samples.length ? 'Finish a lap to teach your car.' : 'You drive, your car learns to drive like you. Then it races tracks it has never seen.')
    actions([[samples.length ? 'Keep driving' : 'Start driving', () => begin('drive'), true]])
    return stats()
  }
  say(
    'Your copy drove ' + Math.round(lastLap * 100) + '% of your track, and finishes ' + unseen + ' of ' + RACE_COUNT + ' tracks it has never seen.' +
      (unseen === RACE_COUNT ? ' It has learnt to drive.' : ' Coach it: let it drive, and take the wheel where it goes wrong.'),
  )
  actions([
    ['Coach it', () => begin('coach'), true],
    ['Drive another lap', () => begin('drive')],
    ['Watch it again', () => begin('watch')],
    ['Start over', () => {
      samples = []
      genome = null
      laps = 0
      corrections = 0
      unseen = null
      lastLap = 0
      car = createCar(track, spec)
      follow(cam, car, true)
      showResult()
    }],
  ])
  stats()
}

function over(c: Car) {
  return c.dead || c.sinceProgress >= STALL_STEPS || c.passed >= CHECKPOINTS
}
function tick() {
  if (phase === 'idle' || phase === 'result') return
  if (hold > 0) {
    if (--hold === 0) afterRun()
    return
  }
  const inputs = getInputs(car)
  if (phase === 'drive') {
    const c = controls.read()
    attempt.push({ inputs, steer: c.steer, throttle: c.throttle })
    step(car, c)
  } else {
    const c = controls.read()
    const mine = phase === 'coach' && (c.throttle !== 0 || Math.abs(c.steer) > 0.02)
    if (mine) {
      tookOver = true
      corrections++
      for (let k = 0; k < TAKEOVER_WEIGHT; k++) attempt.push({ inputs, steer: c.steer, throttle: c.throttle })
      step(car, c)
    } else {
      const out = think(brainOf(genome!, shape), inputs).outputs
      step(car, { steer: out[0], throttle: out[1], boost: false })
    }
  }
  if (over(car)) {
    if (car.dead) crashAt = { x: car.x, y: car.y }
    hold = car.passed >= CHECKPOINTS ? 30 : 50
  }
}
// A drive has ended (lap done, crash or stuck): keep what is worth keeping, learn, and move on
function afterRun() {
  const done = car.passed >= CHECKPOINTS
  const share = Math.min(1, car.passed / CHECKPOINTS)
  if (phase === 'drive') {
    samples = samples.concat(done ? attempt : attempt.slice(0, Math.max(0, attempt.length - DROP_BEFORE_CRASH)))
    if (!done) {
      say('Crashed at ' + Math.round(share * 100) + '%. Go again from the start: what you drove before the crash is kept.')
      return begin('drive')
    }
    laps++
    learn()
    return begin('watch')
  }
  if (phase === 'watch') {
    lastLap = share
    return showResult()
  }
  // coaching: the corrections are added and the copy is fitted again, then it drives again
  if (tookOver) {
    samples = samples.concat(attempt.slice(0, done ? attempt.length : Math.max(0, attempt.length - DROP_BEFORE_CRASH * TAKEOVER_WEIGHT)))
    learn(true)
  }
  lastLap = share
  const note = tookOver ? 'Learnt from your corrections. ' : 'You did not take the wheel, so it learnt nothing new. '
  begin('coach')
  say(note + 'It got ' + Math.round(share * 100) + '% round and finishes ' + unseen + ' of ' + RACE_COUNT + ' unseen tracks. It is driving again.')
}

function text(t: string, x: number, y: number, size: number, colour: string = COL.text, align: CanvasTextAlign = 'left') {
  ctx.font = '700 ' + size + 'px "Archivo Narrow", sans-serif'
  ctx.textAlign = align
  ctx.fillStyle = colour
  ctx.fillText(t, x, y)
}
function draw() {
  clear(ctx)
  follow(cam, car)
  withCamera(ctx, cam, () => {
    drawTrack(ctx, track)
    if (crashAt) drawCrash(ctx, crashAt.x, crashAt.y)
    if (!car.dead) {
      drawRays(ctx, car)
      const mine = phase === 'drive' || (phase === 'coach' && tookOver && (controls.steer !== 0))
      drawCar(ctx, car, 34, 18, mine || phase === 'idle' || phase === 'result' ? '#ffb31a' : COL.tele, 0)
    }
  })
  drawMinimap(ctx, track, cam, car)
  const who = phase === 'drive' ? 'YOU ARE DRIVING' : phase === 'watch' ? 'YOUR COPY' : phase === 'coach' ? 'YOUR COPY · TAKE THE WHEEL TO CORRECT IT' : ''
  if (who) text(who, 16, 38, 26)
  if (phase !== 'idle' && phase !== 'result') text(Math.round((100 * Math.min(car.passed, CHECKPOINTS)) / CHECKPOINTS) + '% OF THE LAP', 16, 60, 15, COL.muted)
}

let last = performance.now()
let owed = 0
function loop(now: number) {
  owed = Math.min(owed + now - last, 250)
  last = now
  while (owed >= 1000 / 60) {
    tick()
    owed -= 1000 / 60
  }
  draw()
  requestAnimationFrame(loop)
}
// for checking the page without a person at the keys (dev server only)
if (import.meta.env.DEV) (window as unknown as { __teach: unknown }).__teach = { car: () => car, phase: () => phase, samples: () => samples.length, unseen: () => unseen, lastLap: () => lastLap }
showResult()
requestAnimationFrame(loop)
