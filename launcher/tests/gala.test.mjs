import assert from 'node:assert/strict'
import test from 'node:test'
import { galaSettings } from '../src/gala.ts'
import { updateFrameMetrics } from '../src/frameMetrics.ts'

test('GALA leaves frame generation, runtime and pinned options untouched', () => {
  const values = galaSettings(['upscaler_mode', 'frame_rate'], false)
  assert.deepEqual(values, {frame_pacing:'on', texture_detail:'1 level down', draw_scale:'50%', crowd_density:'40%', traffic_density:'40%'})
  assert.equal(galaSettings([], true).upscaler_mode, undefined)
  assert.equal(galaSettings([], false).upscaler_mode, 'balanced')
  assert.equal(galaSettings([], false).frame_rate, '60')
})

test('tail latency, pressure and shader waits remain distinct from FPS', () => {
  const s = {}
  updateFrameMetrics(s, 'low Windows memory headroom, throttling bulk compile')
  for (const dt of [90, 100, 131]) updateFrameMetrics(s, 'hitch: frame interval exceeded threshold dt_ms=' + dt + ' pso_wait_ms=' + (dt === 100 ? 90 : 0))
  assert.equal(s.memoryLimited, true)
  assert.equal(s.stalls, 2)
  assert.equal(s.shaderStalls, 1)
  updateFrameMetrics(s, 'times between presents over 300 frames: median 16.6, 95th percentile 19.3, 99th 42.2, longest 131.0; change from one to the next: median 0.0 ms; total interval 5000000 us')
  assert.deepEqual([s.fps,s.p99Ms,s.longestMs],[60,42.2,131])
  updateFrameMetrics(s, 'times between presents over 10 frames: total interval 300000 us')
  assert.equal(s.p99Ms, undefined)
})

import { analyzeFrames } from '../src/gala.ts'
test('comparison counts actual intervals, skips pass starts and rejects malformed files', () => {
  const head = 'elapsed_seconds,frametime_ms,pass\r\n0,,1\r\n'
  const s = analyzeFrames(head + '1,10,1\r\n'.repeat(99) + '2,110,2')
  assert.deepEqual([s.stalls,s.worst,s.passes,s.seconds], [1,110,2,1.1])
  assert.equal(s.fps, 100000 / 1100)
  assert.equal(s.low, 1000 / 110)
  assert.throws(() => analyzeFrames('summary'))
  assert.throws(() => analyzeFrames(head + '1,-1,1'))
  assert.throws(() => analyzeFrames(head))
})

import { memoryNote } from '../src/gala.ts'
test('pressure can come from physical memory or commit headroom', () => {
  assert.match(memoryNote(4096, 1024), /Low memory/)
  assert.match(memoryNote(512, 4096), /Low memory/)
  assert.doesNotMatch(memoryNote(4096, 8192), /Low memory/)
})

import { parseSession, sessionFacts, diagnose } from '../src/frameMetrics.ts'
test('session diagnostics distinguish pipeline skips, DLSS samples and low memory', () => {
  const s = parseSession([
    'PC memory: pressure="Low" ram_free_mb=3000 commit_limit_mb=19000 commit_free_mb=880',
    'PC memory: pressure="Low" ram_free_mb=1200 commit_limit_mb=24000 commit_free_mb=2450',
    'pipelines: startup queue drained, kept_preloaded=2334 preload_ram_skipped=145',
    'DLSS frame generation: running status=0x0 presented_each=2',
    'DLSS frame generation: running status=0x0 presented_each=1',
    'hitch: frame interval exceeded threshold dt_ms=117.9 gpu_wait_ms=67.2 pso_wait_ms=0',
  ].join('\n'))
  assert.deepEqual([s.freeRam,s.freeCommit,s.preloaded,s.skipped,s.gpuStalls],[1200,880,2334,145,1])
  assert.match(diagnose(s), /foreground/)
  assert.match(diagnose(s), /Memory/)
  assert.equal(sessionFacts(parseSession('not a log')).length,0)
})
