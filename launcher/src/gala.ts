import type { Values } from './types'

// Only these per-title settings belong to the personal preset. Keep the
// player's choice of renderer, frame generator, GPU provider and resolution.
export function galaSettings(pins: readonly string[], native: boolean): Values {
  const settings: Values = {
    frame_rate: '60', frame_pacing: 'on', texture_detail: '1 level down',
    draw_scale: '50%', crowd_density: '40%', traffic_density: '40%',
  }
  if (!native) settings.upscaler_mode = 'balanced'
  for (const key of pins) delete settings[key]
  return settings
}

// VIrage writes one row per present. The first row of a pass has no interval.
// Aggregate durations rather than averaging instantaneous rates.
export function analyzeFrames(csv: string) {
  const [header, ...rows] = csv.trim().split(/\r?\n/)
  const fields = header.split(',')
  const column = fields.indexOf('frametime_ms')
  const pass = fields.indexOf('pass')
  if (column < 0 || !fields.includes('elapsed_seconds')) throw Error('Choose a VIrage frames.csv file.')
  const frames: number[] = []
  let duration = 0
  let stalls = 0
  const passes = new Set<string>()
  for (const row of rows) {
    if (!row.trim()) continue
    const cells = row.split(',')
    if (cells.length !== fields.length) throw Error('Incomplete frame row.')
    if (cells[column] === '') continue
    const ms = Number(cells[column])
    if (!Number.isFinite(ms) || ms <= 0) throw Error('Invalid frame interval.')
    if (pass >= 0) passes.add(cells[pass])
    frames.push(ms)
    duration += ms
    if (ms >= 100) stalls++
  }
  if (frames.length < 100) throw Error('At least 100 intervals are needed.')
  frames.sort((a, b) => b - a)
  const tail = frames.slice(0, Math.ceil(frames.length / 100))
  return {
    fps: frames.length * 1000 / duration, seconds: duration / 1000,
    low: tail.length * 1000 / tail.reduce((a, b) => a + b, 0),
    stalls, worst: frames[0], passes: passes.size,
  }
}

export function frameComparison(): string {
  return `<details class="gala-compare"><summary>GALA · Compare frame times</summary>
    <p>Choose two VIrage frames.csv files from the same route. Check the run status and compare equal durations. These are present intervals and may include generated frames.</p>
    <div>${['Before','After'].map(label => `<label>${label}
      <input type="file" accept=".csv" data-gala-csv>
      <output aria-live="polite"></output></label>`).join('')}</div>
    <small>1% low uses the mean duration of the slowest 1% of intervals. Files stay on this device.</small></details>`
}

export async function readFrames(input: HTMLInputElement) {
  const output = input.parentElement?.querySelector('output')
  if (!output) return
  const file = input.files?.[0]
  output.textContent = ''
  if (!file) return
  if (file.size > 12 * 1024 * 1024) { output.textContent = 'Choose a file under 12 MB.'; return }
  try {
    const data = await file.text()
    if (input.files?.[0] !== file) return
    const r = analyzeFrames(data)
    output.textContent = [
      r.seconds.toFixed(1) + ' s measured' + (r.passes > 1 ? ' across ' + r.passes + ' passes' : ''),
      r.fps.toFixed(1) + ' FPS average', r.low.toFixed(1) + ' FPS 1% low',
      r.stalls + ' stalls ≥100 ms', r.worst.toFixed(1) + ' ms worst interval',
    ].join('\n')
  } catch (error) {
    if (input.files?.[0] === file) output.textContent = error instanceof Error ? error.message : 'Unable to read frames.'
  }
}

export function memoryNote(ramMiB: number, commitMiB: number): string {
  const available = (ramMiB / 1024).toFixed(1) + ' GiB RAM available · ' +
    (commitMiB / 1024).toFixed(1) + ' GiB commit headroom.'
  return Math.min(ramMiB, commitMiB) < 2048
    ? available + ' Low memory can slow shader preparation. Close unused apps before playing.'
    : available
}
