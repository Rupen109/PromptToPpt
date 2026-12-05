import { defineConfig } from 'vitest/config'

// Many tests here sweep the whole template catalogue (every template × every slide type), so their time grows with the catalogue. About 1 s on a laptop, but CI
// runs every package's tests at once on a two-core runner, where one such sweep passed 5 s (2026-12-05). The limit is for a stuck test, not a slow machine.
export default defineConfig({ test: { testTimeout: 30_000 } })
