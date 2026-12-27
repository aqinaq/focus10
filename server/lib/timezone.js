export const DEFAULT_TZ = 'Asia/Almaty'

/**
 * Хостинг панелінде бос не қате терілген APP_TZ бүкіл есепті, жоспарды және
 * қонақ режимін 500-ге құлатпауы керек: ондайда әдепкі белдеуге көшеміз де,
 * себебін логқа жазамыз.
 */
export function resolveTimeZone(value) {
  const name = String(value ?? '').trim()
  if (name === '') return DEFAULT_TZ

  try {
    new Intl.DateTimeFormat('en', { timeZone: name })
    return name
  } catch {
    console.warn(`APP_TZ жарамсыз (${JSON.stringify(name)}) — ${DEFAULT_TZ} қолданылады.`)
    return DEFAULT_TZ
  }
}
