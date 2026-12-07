// Can a car learn to drive by copying a driver? A trained car stands in for the human: it drives laps, the laps become
// samples, and a fresh brain is fitted to them (src/teach.ts). Then coaching: the copy drives, the teacher says what it
// would have done at every moment of that drive, those moments are added, and the copy is fitted again.
// Usage: npx tsx scripts/teachCheck.ts [teacher rung, default 7] [practice track id, default 0]
import { RIVALS } from '../src/rivals'
import { brainOf, copyError, fitBrain, type Sample } from '../src/teach'
import { genomeToBrain } from '../src/genome'
import { think } from '../src/brain'
import { CHECKPOINTS, STALL_STEPS, MAX_STEPS, createCar, drive, getInputs } from '../src/sim'
import { brainShape, specOf } from '../src/setup'
import { practiceTrack, type Track } from '../src/track'
import { GRAND_PRIXES, raceCar } from '../src/race'

const teacherCar = RIVALS[Number(process.argv[2] ?? 7)].car
const trackId = Number(process.argv[3] ?? 0)
const shape = brainShape(teacherCar.build)
const spec = specOf(teacherCar.build)
const teacher = genomeToBrain(teacherCar.genome, shape)
const track = practiceTrack(trackId)
const act = (inputs: number[]) => think(teacher, inputs).outputs

// One drive of a track by a brain. Returns the share of the lap done and every moment's inputs.
function run(brain: ReturnType<typeof brainOf>, on: Track) {
  const car = createCar(on, spec)
  const seen: number[][] = []
  while (!car.dead && car.steps < MAX_STEPS && car.sinceProgress < STALL_STEPS && car.passed < CHECKPOINTS) {
    seen.push(getInputs(car))
    drive(car, brain)
  }
  return { lap: Math.min(1, car.passed / CHECKPOINTS), seen }
}
const label = (seen: number[][]): Sample[] => seen.map((inputs) => ({ inputs, steer: act(inputs)[0], throttle: act(inputs)[1] }))

const first = run(teacher, track)
let samples = label(first.seen)
console.log(`Teacher ${teacherCar.name} on practice track ${trackId}: ${(first.lap * 100).toFixed(0)}% of the lap, ${samples.length} moments (${(samples.length / 60).toFixed(1)} s)`)
let genome = fitBrain(samples, shape)
for (let round = 0; round <= 6; round++) {
  const copy = brainOf(genome, shape)
  const here = run(copy, track)
  const gp = raceCar({ name: 'copy', build: teacherCar.build, genome }, GRAND_PRIXES[0])
  console.log(`${round === 0 ? 'Copy of one lap     ' : 'After coaching ' + round + '    '} error ${copyError(copy, samples).toFixed(4)} | same track ${(here.lap * 100).toFixed(0)}% | Grand Prix 1 (unseen) ${gp.finished}/8 | ${samples.length} moments`)
  samples = samples.concat(label(here.seen)) // coaching: what the teacher would have done where the copy went
  genome = fitBrain(samples, shape, { start: genome, epochs: 200 })
}
const t = raceCar(teacherCar, GRAND_PRIXES[0])
console.log(`Teacher itself: Grand Prix 1 ${t.finished}/8`)
