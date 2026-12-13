import { useEffect, useState } from 'react'

const motionPreference = '(prefers-reduced-motion: reduce)'
const defaultStrength = .6
export const flowShapes = [
  { id: 'bloom', label: '涡旋' },
  { id: 'halo', label: '星环' },
  { id: 'wings', label: '双翼' },
] as const
export type FlowShape = (typeof flowShapes)[number]['id']

export function useFlowSettings() {
  const [running, setRunning] = useState(() => !window.matchMedia(motionPreference).matches)
  const [strength, setStrength] = useState(defaultStrength)
  const [shape, setShape] = useState<FlowShape>('bloom')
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
    setShape('bloom')
    setResetKey(key => key + 1)
  }

  return { running, strength, shape, resetKey, setRunning, setStrength, setShape, reset }
}
