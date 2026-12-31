import { diagnose, parseSession, sessionFacts } from './frameMetrics'
import type { LiveTelemetry } from './types'

let imported: LiveTelemetry | undefined
let request = 0
let previous = ''

export function refreshSession(live: LiveTelemetry) {
  const root = document.getElementById('gala-session')
  if (!root) return
  const sample = imported ?? live
  const facts = sessionFacts(sample)
  const note = diagnose(sample)
  const key = JSON.stringify([!!imported, facts, note])
  if (previous === key && root.dataset.ready) return
  previous = key
  root.dataset.ready = '1'
  const grid = root.querySelector('dl')!
  grid.replaceChildren()
  for (const [label, value] of facts) {
    const card = document.createElement('div')
    const dt = document.createElement('dt')
    const dd = document.createElement('dd')
    dt.textContent = label
    dd.textContent = value
    card.append(dt, dd)
    grid.append(card)
  }
  root.querySelector('output')!.textContent = facts.length || note ? note :
    'Play a session or open a VIrage victory.log to inspect memory and stalls.'
  root.querySelector('strong')!.textContent = imported ? 'Imported log' : 'Launcher session'
  root.querySelector('button')!.hidden = !imported
}

export function mountSession(live: () => LiveTelemetry) {
  const root = document.getElementById('gala-session')
  if (!root) return
  const input = root.querySelector('input')!
  const message = root.querySelector('[role=status]')!
  input.onchange = async () => {
    const file = input.files?.[0]
    if (!file) return
    const token = ++request
    input.value = ''
    message.textContent = ''
    if (file.size > 16 * 1024 * 1024) {
      message.textContent = 'Select a log smaller than 16 MiB.'
      return
    }
    try {
      const text = await file.text()
      if (token !== request || !root.isConnected) return
      const sample = parseSession(text)
      if (!sessionFacts(sample).length && !diagnose(sample)) {
        message.textContent = 'No GALA performance samples found. Choose victory.log.'
        return
      }
      imported = sample
      refreshSession(live())
    } catch {
      if (token === request) message.textContent = 'Unable to read the selected log.'
    }
  }
  root.querySelector('button')!.onclick = () => {
    request++
    imported = undefined
    message.textContent = ''
    refreshSession(live())
  }
  refreshSession(live())
}
