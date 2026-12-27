import { Sparkles } from 'lucide-react'
import { useI18n } from '../../i18n/i18nContext'

/** Экрандағы дерек мысал екенін ашық айтады және оны бір басумен өшіреді. */
export default function SampleBanner({ busy, onClear }) {
  const { t } = useI18n()

  return (
    <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-brand-200 bg-brand-50 p-4 text-sm sm:mb-6 sm:flex-row sm:items-center sm:justify-between dark:border-brand-800 dark:bg-brand-950">
      <p className="flex items-start gap-2.5 text-pretty text-brand-900 dark:text-brand-200">
        <Sparkles className="mt-0.5 size-4.5 shrink-0" />
        {t('sample.banner')}
      </p>
      <button
        type="button"
        onClick={onClear}
        disabled={busy}
        className="shrink-0 self-start rounded-full border border-brand-300 px-4 py-2 text-xs font-semibold text-brand-700 transition-colors hover:bg-brand-100 disabled:opacity-60 sm:self-auto dark:border-brand-700 dark:text-brand-200 dark:hover:bg-brand-900"
      >
        {t('sample.clear')}
      </button>
    </div>
  )
}
