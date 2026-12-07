// Grand Prix 3 (mixed roads): does the build decide the result? Races cars on it and prints tracks finished on each road.
// Usage: npx tsx scripts/mixedCheck.ts rivals                      (the rival ladder's cars: no training)
//        npx tsx scripts/mixedCheck.ts train <build> <seed>        (one full training per call: rest between calls)
import { createTraining } from '../src/training'
import { GRAND_PRIXES, raceCar, type Road } from '../src/race'
import { DEFAULT_BUILD, type Build } from '../src/setup'
import { RIVALS } from '../src/rivals'
import type { CarFile } from '../src/carFile'

const BUILDS: Record<string, Build> = {
  default: DEFAULT_BUILD,
  wet: { ...DEFAULT_BUILD, weather: 'wet' },
  allroads: { ...DEFAULT_BUILD, weather: 'wet', cond: { night: true, ice: true } },
  kitted: { ...DEFAULT_BUILD, weather: 'wet', cond: { night: true, ice: true }, parts: { lights: true, studs: true } },
  traction: { ...DEFAULT_BUILD, weather: 'wet', parts: { traction: true } },
  tractionstuds: { ...DEFAULT_BUILD, weather: 'wet', cond: { ice: true }, parts: { traction: true, studs: true } },
  rallywet: { ...DEFAULT_BUILD, weather: 'wet', parts: { rally: true } },
}
const gp3 = GRAND_PRIXES.find((g) => g.id === 'gp3')!
function line(name: string, car: CarFile): string {
  const dry = raceCar(car, GRAND_PRIXES[0])
  const mixed = raceCar(car, gp3)
  const by = (road: Road) => mixed.tracks.filter((t, i) => gp3.mix![i] === road && t.time !== null).length
  const of = (road: Road) => by(road) + '/' + gp3.mix!.filter((r) => r === road).length
  return `${name.padEnd(22)} GP1 ${dry.finished}/8 ${dry.totalTime.toFixed(0).padStart(3)} s | GP3 ${mixed.finished}/8 | dry ${of('dry')} wet ${of('wet')} night ${of('night')} ice ${of('ice')}`
}
const [mode, key, seedArg] = process.argv.slice(2)
if (mode === 'rivals') for (const r of RIVALS) console.log(line(r.car.name, r.car))
else if (mode === 'train') {
  const build = BUILDS[key]
  if (!build) throw new Error('Unknown build ' + key)
  const seed = Number(seedArg)
  const training = createTraining(build, seed)
  let step = training.step()
  while (!step.finished) step = training.step()
  console.log(line(key + ' seed ' + seed, { name: key, build, genome: training.winner(step.report.population) }))
} else console.log('Usage: rivals | train <build> <seed>')
