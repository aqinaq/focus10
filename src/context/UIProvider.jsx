import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { UIContext } from './uiContext'
import { useAuth } from './authContext'
import AuthModal from '../components/AuthModal'
import DemoModal from '../components/DemoModal'
import ToastStack from '../components/ToastStack'

const TOAST_MS = 4000

export function UIProvider({ children }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [auth, setAuth] = useState(null) // null | { mode, id }
  const [demoOpen, setDemoOpen] = useState(false)
  const [toasts, setToasts] = useState([])

  const timersRef = useRef(new Set())
  const nextIdRef = useRef(0)

  // Компонент жойылса, аспақ таймерлерді тазалаймыз
  useEffect(() => {
    const timers = timersRef.current
    return () => {
      timers.forEach(clearTimeout)
      timers.clear()
    }
  }, [])

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const notify = useCallback(
    (message) => {
      const id = (nextIdRef.current += 1)
      setToasts((current) => [...current, { id, message }])

      const timer = setTimeout(() => {
        timersRef.current.delete(timer)
        dismiss(id)
      }, TOAST_MS)
      timersRef.current.add(timer)
    },
    [dismiss],
  )

  // Әр ашылу — жаңа `id`, яғни жаңа бос форма. Режим ауысса, `id` сақталады.
  const openAuth = useCallback((mode) => {
    setAuth({ mode, id: (nextIdRef.current += 1) })
  }, [])

  const value = useMemo(
    () => ({
      // Кірген қолданушыға тіркелу формасын қайта көрсетудің мағынасы жоқ —
      // оны бірден қолданбаға жібереміз.
      openSignup: () =>
        user && !user.is_guest ? navigate('/app') : openAuth('signup'),
      openSignin: () => (user && !user.is_guest ? navigate('/app') : openAuth('signin')),
      // Сілтеменің мерзімі өтіп кетсе, «жаңасын сұра» дегеннің орындалатын
      // жолы осы
      openForgot: () => openAuth('forgot'),
      openDemo: () => setDemoOpen(true),
      notify,
    }),
    [notify, user, navigate, openAuth],
  )

  const closeAuth = useCallback(() => setAuth(null), [])
  const closeDemo = useCallback(() => setDemoOpen(false), [])

  return (
    <UIContext.Provider value={value}>
      {children}

      <AuthModal
        key={auth?.id ?? 'closed'}
        open={auth !== null}
        mode={auth?.mode ?? 'signup'}
        onClose={closeAuth}
        onSwitchMode={(mode) => setAuth((current) => ({ ...current, mode }))}
      />
      <DemoModal open={demoOpen} onClose={closeDemo} />
      <ToastStack toasts={toasts} onDismiss={dismiss} />
    </UIContext.Provider>
  )
}
