import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, SessionContextUsage, SessionRateLimit } from 'claude-code'

import type { Limit, Snapshot } from '../types'

const OLD_PANE = 'usage-bars'

const snapshot = atom(
  { plugin: 'usage-bars', key: 'snapshot' } as const,
  { contextWindow: 0, limits: [] } as Snapshot,
  { shape: 'snapshot-1' },
)
const isHidden = atom({ plugin: 'usage-bars', key: 'isHidden' } as const, false)


function toSnapshot(context: SessionContextUsage, rateLimits: SessionRateLimit[]): Snapshot {
  return {
    contextPercent: context.percent,
    contextTokens: context.tokens,
    contextWindow: context.window,
    limits: rateLimits.map(l => ({ kind: l.kind, percentUsed: l.percentUsed, resetsAt: l.resetsAt })),
  }
}

// Claude's clay orange below 40%, the theme's yellow from 40 to 70%, red above 70%.
function fillColor(pct: number): string {
  if (pct > 70) return 'error'
  if (pct >= 40) return 'warning'
  return 'claude'
}


function compact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1)}M`
  if (n >= 1_000) return `${Math.round(n / 1_000)}k`
  return String(n)
}

function resetText(iso: string | undefined, nowMs: number): string | undefined {
  if (!iso) return undefined
  const at = Date.parse(iso)
  if (!Number.isFinite(at)) return undefined
  const mins = Math.max(0, Math.round((at - nowMs) / 60_000))
  if (mins < 60) return `resets ${mins}m`
  const hours = Math.floor(mins / 60)
  if (hours < 48) return `resets ${hours}h ${mins % 60}m`
  return `resets ${Math.round(hours / 24)}d`
}

async function refresh($: EngineInterface): Promise<void> {
  const u = await $.session.usage()
  await update($, snapshot, () => toSnapshot(u.context, u.rateLimits))
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const ran = await next(e)
    await $.command.register({ name: 'usage-bars', description: 'Show or hide the usage and context bars above the prompt' })
    // Close the side pane an earlier version opened.
    void $.ui.close({ id: OLD_PANE }).catch(() => undefined)
    void refresh($).catch(() => undefined)
    return ran
  })

  on('command.run', { command: 'usage-bars' }, async $ => {
    await refresh($).catch(() => undefined)
    const hidden = await read($, isHidden)
    await update($, isHidden, () => !hidden)
    return { text: hidden ? 'Usage bars shown above the prompt.' : 'Usage bars hidden. Run /usage-bars to show them again.' }
  })

  on('session.measure', async ($, e, next) => {
    await update($, snapshot, () => toSnapshot(e.context, e.rateLimits))
    return next(e)
  })

  // Floats just above the message box from a zero-width cell beside the prompt,
  // so no band (and no grey strip) is drawn behind it.
  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    if (await read($, isHidden)) return next(e)

    const { Box, Text } = $.ui.resolve(e)
    const s = await read($, snapshot)
    const now = await $.clock.now()
    const pane = e.props.floatColumns ?? 120
    const barCells = 14

    const bar = (label: string, pct: number | undefined, detail: string) => {
      const p = pct === undefined ? 0 : Math.min(100, Math.max(0, pct))
      const pctText = pct === undefined ? '—' : `${Math.round(p)}%`
      const filled = Math.round((p / 100) * barCells)
      return (
        <Box flexDirection="row" gap={1}>
          <Text dimColor>{label}</Text>
          <Text>{pctText}</Text>
          <Text>
            <Text color={fillColor(p)}>{'━'.repeat(filled)}</Text>
            {' '.repeat(barCells - filled)}
          </Text>
          <Text dimColor>{detail}</Text>
        </Box>
      )
    }

    const limitDetail = (l: Limit | undefined) =>
      l ? resetText(l.resetsAt, now) ?? '' : 'no reading yet'

    // Usage: the 5-hour window (or, failing that, the fullest non-weekly one).
    const five =
      s.limits.find(l => l.kind === 'five_hour') ??
      [...s.limits].filter(l => l.kind !== 'seven_day').sort((a, b) => b.percentUsed - a.percentUsed)[0]
    const week = s.limits.find(l => l.kind === 'seven_day')

    const ctxDetail =
      s.contextTokens !== undefined && s.contextWindow > 0
        ? `${compact(s.contextTokens)}/${compact(s.contextWindow)}`
        : s.contextWindow > 0
          ? `—/${compact(s.contextWindow)}`
          : 'no reading yet'

    // Centre over the message box: the cell sits at the prompt's right edge,
    // about GUTTER columns in from the pane's right edge, mirrored on the left.
    const GUTTER = 3
    const width = Math.max(40, pane - GUTTER * 2)

    return (
      <Box width={0}>
        <Box position="absolute" anchor="above" bottom={0.8} right={0} width={width} flexDirection="row" justifyContent="center" gap={4}>
          {bar('Usage', five?.percentUsed, limitDetail(five))}
          {bar('Context', s.contextPercent, ctxDetail)}
          {bar('Weekly', week?.percentUsed, limitDetail(week))}
        </Box>
      </Box>
    )
  })
}
