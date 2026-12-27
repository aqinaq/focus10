/**
 * Лендингтегі скриншоттар мен og-image-ді нағыз қолданбадан қайта түсіреді:
 *
 *   npm run db:local   # 1-терминал
 *   npm run dev        # 2-терминал (DATABASE_URL — жергілікті PGlite)
 *   npm run screenshots
 *
 * Дерек — кез келген қонақ көретін мысал кеңістік. Соңында DemoModal.jsx
 * ерекшелейтін аймақтардың пайыздары шығады: UI өзгерсе, соларды көшір.
 */
import { readFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'

const base = process.env.BASE_URL ?? 'http://127.0.0.1:5180'
const viewport = { width: 1360, height: 820 }
const out = (name) => `public/${name}.png`

const browser = await chromium.launch()

try {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 2,
    colorScheme: 'light',
    timezoneId: 'Asia/Almaty',
  })
  await context.addCookies([{ name: 'lang', value: 'en', url: base }])
  await context.addInitScript(() => {
    localStorage.setItem('focus10.lang', 'en')
    localStorage.setItem('focus10.theme', 'light')
  })

  const page = await context.newPage()
  page.setDefaultTimeout(10_000)
  await page.goto(`${base}/app`)

  const section = (name) =>
    page.locator('section').filter({ has: page.getByRole('heading', { name, exact: true }) })
  const tasks = section('Tasks')
  const week = section('This week')

  await page.getByRole('button', { name: /^Half a day/ }).click()
  await tasks
    .getByRole('listitem')
    .filter({ hasText: 'Redesign the homepage' })
    .getByRole('button', { name: 'Start the timer' })
    .click()
  const timer = page.getByRole('timer')
  const banner = timer.locator('xpath=ancestor::div[contains(@class,"bg-brand-600")]')
  await timer.filter({ hasText: '00:04' }).waitFor()
  await page.evaluate(() => document.fonts.ready)
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.mouse.move(0, 0)

  const area = async (locator) => {
    const box = await locator.boundingBox()
    const pct = (value, total) => Math.round((value / total) * 1000) / 10
    return {
      left: pct(box.x, viewport.width),
      top: pct(box.y, viewport.height),
      width: pct(box.width, viewport.width),
      height: pct(Math.min(box.height, viewport.height - box.y), viewport.height),
    }
  }

  const areas = { timer: await area(banner) }
  await banner.screenshot({ path: out('app-timer') })
  await page.screenshot({ path: out('app-dashboard') })

  // Тапсырмалар мен апталық есепті жабысқақ тақырыптың дәл астына әкелеміз
  await tasks.evaluate((node) =>
    window.scrollTo(0, node.getBoundingClientRect().top + window.scrollY - 104),
  )
  await page.mouse.move(0, 0)
  areas.tasks = await area(tasks)
  areas.week = await area(week)
  areas.csv = await area(week.getByRole('link', { name: 'CSV' }))
  await page.screenshot({ path: out('app-tasks') })
  await week.screenshot({ path: out('app-reports') })

  const shot = (await readFile(out('app-dashboard'))).toString('base64')
  const card = await browser.newPage({ viewport: { width: 1200, height: 630 } })
  await card.setContent(`<style>
      body{margin:0;width:1200px;height:630px;overflow:hidden;background:#4f46e5;color:#fff;
           font-family:Inter,system-ui,sans-serif;position:relative}
      h1{font-size:64px;line-height:1.08;letter-spacing:-.03em;margin:0;width:460px}
      p{font-size:26px;line-height:1.4;color:#e0e7ff;margin:24px 0 0;width:420px}
      .t{position:absolute;left:64px;top:120px}
      b{font-size:28px;display:block;margin-bottom:36px}
      img{position:absolute;left:570px;top:90px;width:900px;border-radius:18px;
          box-shadow:0 30px 60px #0005}
    </style>
    <div class="t"><b>Focus10</b><h1>Track the work. Keep the evidence.</h1>
    <p>Tasks, a timer, a daily plan and weekly reports.</p></div>
    <img src="data:image/png;base64,${shot}">`)
  await card.locator('img').evaluate((img) => img.decode())
  await card.screenshot({ path: out('og-image') })

  console.log(JSON.stringify(areas, null, 2))
} finally {
  await browser.close()
}
