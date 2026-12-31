import type { LiveTelemetry } from './types'

// The interval distribution spans the full reporting window. The FPS line
// immediately after it covers only the most recent one-second sample.
export function updateFrameMetrics(stats: LiveTelemetry, text: string): boolean {
  if (text.includes('low Windows memory headroom, throttling bulk compile')) stats.memoryLimited = true
  if (text.includes('startup queue drained')) {
    const count = text.match(/\bkept_preloaded=(\d+) preload_ram_skipped=(\d+)/)
    if (count) {
      stats.preloaded = Number(count[1])
      stats.skipped = Number(count[2])
    }
  }
  if (text.includes('PC memory:')) {
    const free = text.match(/\bram_free_mb=(\d+).*?\bcommit_free_mb=(\d+)/)
    if (free) {
      stats.freeRam = Math.min(stats.freeRam ?? Infinity, Number(free[1]))
      stats.freeCommit = Math.min(stats.freeCommit ?? Infinity, Number(free[2]))
    }
  }
  if (text.includes('DLSS frame generation: running')) {
    const shown = text.match(/\bpresented_each=(\d+)/)
    if (shown) stats.dlssPresented = Number(shown[1])
  }
  const hitch = text.match(/\bhitch: frame interval exceeded threshold dt_ms=([\d.]+)/)
  if (hitch && Number(hitch[1]) >= 100) {
    stats.stalls = (stats.stalls ?? 0) + 1
    if (Number(text.match(/\bgpu_wait_ms=([\d.]+)/)?.[1]) >= 50) stats.gpuStalls = (stats.gpuStalls ?? 0) + 1
    const wait = Number(text.match(/\bpso_wait_ms=([\d.]+)/)?.[1])
    if (wait >= 50) stats.shaderStalls = (stats.shaderStalls ?? 0) + 1
  }
  const report = text.match(/\btimes between presents over (\d+) frames:.*\btotal interval (\d+) us\b/)
  if (report) {
    const frames = Number(report[1])
    const us = Number(report[2])
    if (!Number.isSafeInteger(frames) || !Number.isSafeInteger(us) || frames <= 0 || us <= 0) return false
    stats.fps = frames * 1e6 / us
    stats.frameMs = us / (frames * 1000)
    stats.sampleAt = Date.now()
    const tails = text.match(/\b99th (\d+(?:\.\d+)?), longest (\d+(?:\.\d+)?);/)
    stats.p99Ms = tails ? Number(tails[1]) : undefined
    stats.longestMs = tails ? Number(tails[2]) : undefined
    stats.hasIntervalTotal = true
    return true
  }

  // Older runtimes only have the paired FPS and frame-time line. Avoid
  // mixing that sample with a full window or with unrelated FPS mentions.
  if (stats.hasIntervalTotal) return false
  const sample = text.match(/\b(\d+(?:\.\d+)?)\s*fps,?\s+(\d+(?:\.\d+)?)\s*ms\/frame\b/i)
  if (!sample) return false
  const fps = Number(sample[1])
  const ms = Number(sample[2])
  if (!Number.isFinite(fps) || !Number.isFinite(ms)) return false
  stats.sampleAt = Date.now()
  stats.fps = fps
  stats.frameMs = ms
  return true
}

export function sessionFacts(s: LiveTelemetry): [string, string][] {
  const facts: [string, string][] = []
  if (s.fps != null) facts.push(['Last runtime sample', s.fps.toFixed(1) + ' FPS'])
  if (s.p99Ms != null) facts.push(['P99 interval', s.p99Ms.toFixed(1) + ' ms'])
  if (s.dlssPresented != null) facts.push(['Last DLSS sample', s.dlssPresented + '× presented'])
  if (s.preloaded != null) facts.push(['Graphics pipelines kept', String(s.preloaded)])
  if (s.skipped != null) facts.push(['Preloads skipped for memory', String(s.skipped)])
  if (s.freeRam != null) facts.push(['Lowest available RAM', s.freeRam + ' MiB'])
  if (s.freeCommit != null) facts.push(['Lowest commit headroom', s.freeCommit + ' MiB'])
  if (s.stalls || s.fps != null) {
    facts.push(['Logged stalls ≥100 ms', String(s.stalls ?? 0)])
    facts.push(['With shader waits ≥50 ms', String(s.shaderStalls ?? 0)])
    facts.push(['With GPU waits ≥50 ms', String(s.gpuStalls ?? 0)])
  }
  return facts
}

export function diagnose(s: LiveTelemetry): string {
  const notes: string[] = []
  if (s.dlssPresented === 1) notes.push('DLSS reported one frame per render. Bring the game to the foreground and check again.')
  if (s.memoryLimited || s.skipped || Math.min(s.freeRam ?? Infinity, s.freeCommit ?? Infinity) < 2048)
    notes.push('Memory ran low. Close unused apps before starting the game. Keep the shader cache for the next run.')
  if (s.shaderStalls) notes.push('Some stalls included shader waits. Finish shader preparation before playing a new area.')
  if (s.gpuStalls) notes.push('GPU waits occurred during stalls. Compare the same route without recording or screen sharing.')
  return notes.join(' ')
}

export function parseSession(text: string): LiveTelemetry {
  const sample: LiveTelemetry = {startedAt: null, fps: null, frameMs: null}
  for (const line of text.split(/\r?\n/)) updateFrameMetrics(sample, line)
  return sample
}

