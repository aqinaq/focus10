import { defineConfig, devices } from '@playwright/test'

// Браузер тесттері аккаунт пен дерек құрады, сондықтан олар .env ішіндегі
// (продакшн болуы мүмкін) қорға ешқашан қосылмауы керек: әр жүргізуде жадтағы
// бөлек PGlite көтеріледі. Дәл осы себепті жүріп тұрған dev сервер де қайта
// пайдаланылмайды — порт бос болмаса, Playwright қатемен тоқтайды.
const DB_PORT = 55439

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://127.0.0.1:5180',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop-chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile-chromium', use: { ...devices['Pixel 5'] } },
  ],
  webServer: process.env.E2E_BASE_URL ? undefined : [
    {
      command: 'npm run db:local',
      port: DB_PORT,
      env: { PGLITE_PORT: String(DB_PORT), PGLITE_DIR: 'memory://' },
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: 'npm run dev',
      // API арқылы тексереміз: Vite API-дан бұрын дайын болып кетеді
      url: 'http://127.0.0.1:5180/api/health',
      env: {
        DATABASE_URL: `postgres://postgres@127.0.0.1:${DB_PORT}/postgres`,
        PG_POOL_MAX: '1',
        PORT: '3080',
        RATE_LIMIT_MAX: '1000',
        RESEND_API_KEY: '',
      },
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
})
