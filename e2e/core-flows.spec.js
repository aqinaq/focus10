import { expect, test } from '@playwright/test'

async function setEnglish(page) {
  await page.context().addCookies([
    { name: 'lang', value: 'en', domain: '127.0.0.1', path: '/' },
  ])
  // Тек алғашқы жүктеуде: әйтпесе тест ішінде ауыстырылған тіл әр
  // навигацияда қайта ағылшыншаға түсіп кетеді.
  await page.addInitScript(() => {
    if (!localStorage.getItem('focus10.lang')) localStorage.setItem('focus10.lang', 'en')
  })
}

async function signUp(page) {
  await setEnglish(page)
  await page.goto('/')
  await page.getByRole('button', { name: 'Create an account' }).click()
  await page.getByLabel('Full name').fill('Browser Test')
  const email = `browser.${Date.now()}.${Math.random()}@focus10.test`
  const password = 'browser-test-password'
  await page.getByLabel('Email').fill(email)
  await page.getByRole('textbox', { name: 'Password' }).fill(password)
  await page.getByRole('button', { name: 'Sign up', exact: true }).click()
  await expect(page).toHaveURL(/\/app$/)
  await expect(page.getByRole('heading', { name: 'Tasks' })).toBeVisible()
  return { email, password }
}

test.describe('core product journey', () => {
  test.skip(({ isMobile }) => isMobile, 'The product journey is covered once on desktop.')

  test('signs up, creates a task, tracks it, and adds manual time', async ({ page }) => {
    await signUp(page)

    await page.getByLabel('New task').fill('Browser-tested task')
    await page.getByRole('button', { name: 'Add', exact: true }).click()
    const row = page.getByRole('listitem').filter({ hasText: 'Browser-tested task' })
    await expect(row).toBeVisible()

    await row.getByRole('button', { name: 'Start the timer' }).click()
    await expect(page.getByText('Timer running')).toBeVisible()
    await page.getByRole('button', { name: 'Stop', exact: true }).click()
    await expect(page.getByText('The timer is stopped. Hit the ▶ button next to a task.')).toBeVisible()

    const entries = page.locator('section').filter({
      has: page.getByRole('heading', { name: 'Time entries' }),
    })
    // Тоқтатылған таймердің жазбасы бетті жаңартпай-ақ көрінуі керек
    const logged = entries.getByRole('listitem').filter({ hasText: 'Browser-tested task' })
    await expect(logged).toHaveCount(1)

    await entries.getByLabel('Task for the time entry').selectOption({ label: 'Browser-tested task' })
    await entries.getByLabel('Minutes').fill('25')
    await entries.getByRole('button', { name: 'Add time' }).click()
    await expect(logged).toHaveCount(2)
    await expect(logged.getByText('25m')).toBeVisible()
  })

  test('a guest explores sample data, clears it, and keeps their own task', async ({ page }) => {
    await setEnglish(page)
    await page.goto('/app')
    await expect(page.getByRole('button', { name: 'Redesign the homepage' }).first()).toBeVisible()

    await page.getByLabel('New task').fill('My own task')
    await page.getByRole('button', { name: 'Add', exact: true }).click()
    await expect(page.getByRole('button', { name: 'My own task' }).first()).toBeVisible()

    await page.getByRole('button', { name: 'Clear sample data' }).click()
    await expect(page.getByRole('button', { name: 'Clear sample data' })).toBeHidden()
    await expect(page.getByRole('button', { name: 'Redesign the homepage' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'My own task' }).first()).toBeVisible()
  })

  test('settings, legal pages, and language switching are reachable', async ({ page }) => {
    await signUp(page)
    await page.getByRole('link', { name: 'Account settings' }).click()
    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
    await page.getByLabel('Қазақша').click()
    await expect(page.getByRole('heading', { name: 'Параметрлер' })).toBeVisible()

    await page.goto('/privacy')
    await expect(page.getByRole('heading', { name: 'Құпиялық саясаты' })).toBeVisible()
    await page.getByRole('link', { name: 'Қызмет көрсету шарттары' }).click()
    await expect(page.getByRole('heading', { name: 'Қызмет көрсету шарттары' })).toBeVisible()
  })

  test('signs out, signs back in, and returns to the dashboard from the landing page', async ({ page }) => {
    const credentials = await signUp(page)
    // Шығу жасырын түрде жаңа қонақ аккаунтын ашпауы керек
    const guestRequests = []
    page.on('request', (request) => {
      if (request.url().endsWith('/api/auth/guest')) guestRequests.push(request.url())
    })

    await page.locator('button[aria-haspopup="menu"]').click()
    await page.getByRole('menuitem', { name: 'Sign out' }).click()
    await expect(page).toHaveURL(/\/$/)

    await page.getByRole('banner').getByRole('button', { name: 'Sign in', exact: true }).click()
    await page.getByLabel('Email').fill(credentials.email)
    await page.getByRole('textbox', { name: 'Password' }).fill(credentials.password)
    await page.getByRole('dialog').getByRole('button', { name: 'Sign in', exact: true }).click()
    await expect(page).toHaveURL(/\/app$/)

    expect(guestRequests).toEqual([])

    await page.getByRole('link', { name: 'Focus10' }).click()
    await expect(page).toHaveURL(/\/$/)
    await page.getByRole('button', { name: 'Dashboard', exact: true }).click()
    await expect(page).toHaveURL(/\/app$/)
  })
})

test('mobile navigation opens, follows a section, and closes', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'This assertion targets the mobile navigation.')
  await setEnglish(page)
  await page.goto('/')
  await page.getByRole('button', { name: 'Open menu' }).click()
  await expect(page.getByRole('button', { name: 'Close menu' })).toBeVisible()
  await page.getByRole('banner').getByRole('link', { name: 'Features' }).click()
  await expect(page).toHaveURL(/#features$/)
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible()
})
