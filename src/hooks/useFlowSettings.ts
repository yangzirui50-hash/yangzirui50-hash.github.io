import { useEffect, useState } from 'react'

const motionPreference = '(prefers-reduced-motion: reduce)'
const defaultStrength = .6

export function useFlowSettings() {
  const [running, setRunning] = useState(() => !window.matchMedia(motionPreference).matches)
  const [strength, setStrength] = useState(defaultStrength)
  const [resetKey, setResetKey] = useState(0)

  useEffect(() => {
    const media = window.matchMedia(motionPreference)
    const respectMotion = (event: MediaQueryListEvent) => {
      if (event.matches) setRunning(false)
    }
    media.addEventListener('change', respectMotion)
    return () => media.removeEventListener('change', respectMotion)
  }, [])

  function reset() {
    setRunning(!window.matchMedia(motionPreference).matches)
    setStrength(defaultStrength)
    setResetKey(key => key + 1)
  }

  return { running, strength, resetKey, setRunning, setStrength, reset }
}
