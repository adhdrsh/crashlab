// Teaching a car by driving it: the brain is fitted to copy what a driver did when the car saw what it saw.
// A sample is one step of driving: the car's inputs (ray distances and speed) and the driver's steering and throttle.
// The fit is plain gradient descent on the squared difference between the brain's two outputs and the driver's, so it
// takes a fraction of a second for a brain this small. This is a test of the idea (24 Nov 2026), not part of the game.
import type { Brain } from './brain'
import { genomeToBrain } from './genome'
import type { Shape } from './setup'
import { makeRng } from './random'

export type Sample = { inputs: number[]; steer: number; throttle: number }

// How far the brain's outputs are from the driver's, averaged over the samples (0 is a perfect copy)
export function copyError(brain: Brain, samples: Sample[]): number {
  let sum = 0
  for (const s of samples) {
    const hidden = brain.w1.map((row, h) => Math.tanh(row.reduce((a, w, i) => a + w * s.inputs[i], brain.b1[h])))
    const out = [0, 1].map((o) => Math.tanh(brain.w2[o].reduce((a, w, h) => a + w * hidden[h], brain.b2[o])))
    sum += (out[0] - s.steer) ** 2 + (out[1] - s.throttle) ** 2
  }
  return samples.length ? sum / (2 * samples.length) : 0
}

// Fit a brain of this shape to the samples. start carries on from an earlier brain (after a coaching round).
export function fitBrain(samples: Sample[], shape: Shape, opts: { start?: number[]; epochs?: number; seed?: number } = {}): number[] {
  const { inputs: I, hidden: H, outputs: O } = shape
  const n = H * I + H + O * H + O
  const rng = makeRng(opts.seed ?? 1)
  const g = opts.start ? [...opts.start] : Array.from({ length: n }, () => (rng() * 2 - 1) * 0.5)
  if (!samples.length) return g
  const w1 = 0, b1 = H * I, w2 = b1 + H, b2 = w2 + O * H
  // Adam: a step size for each weight that settles as the fit does
  const m = new Float64Array(n), v = new Float64Array(n), grad = new Float64Array(n)
  const hidden = new Float64Array(H)
  const rate = 0.02
  const epochs = opts.epochs ?? 300
  for (let e = 1; e <= epochs; e++) {
    grad.fill(0)
    for (const s of samples) {
      for (let h = 0; h < H; h++) {
        let a = g[b1 + h]
        for (let i = 0; i < I; i++) a += g[w1 + h * I + i] * s.inputs[i]
        hidden[h] = Math.tanh(a)
      }
      const target = [s.steer, s.throttle]
      const back = new Float64Array(H)
      for (let o = 0; o < 2; o++) {
        let a = g[b2 + o]
        for (let h = 0; h < H; h++) a += g[w2 + o * H + h] * hidden[h]
        const out = Math.tanh(a)
        // the driver's full lock and floored pedal are 1, which tanh never quite reaches: aim just short of them
        const d = (out - target[o] * 0.98) * (1 - out * out)
        grad[b2 + o] += d
        for (let h = 0; h < H; h++) {
          grad[w2 + o * H + h] += d * hidden[h]
          back[h] += d * g[w2 + o * H + h]
        }
      }
      for (let h = 0; h < H; h++) {
        const d = back[h] * (1 - hidden[h] * hidden[h])
        grad[b1 + h] += d
        for (let i = 0; i < I; i++) grad[w1 + h * I + i] += d * s.inputs[i]
      }
    }
    for (let k = 0; k < n; k++) {
      const gk = grad[k] / samples.length
      m[k] = 0.9 * m[k] + 0.1 * gk
      v[k] = 0.999 * v[k] + 0.001 * gk * gk
      g[k] -= (rate * (m[k] / (1 - 0.9 ** e))) / (Math.sqrt(v[k] / (1 - 0.999 ** e)) + 1e-8)
    }
  }
  return g
}

export const brainOf = (genome: number[], shape: Shape): Brain => genomeToBrain(genome, shape)
