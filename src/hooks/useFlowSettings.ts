import { useEffect, useRef, useState } from 'react'
import type { LabSession } from '../lib/labSession'
import { applyPalette, usePalette } from './usePalette'
import { galleryAnchors } from '../data/exhibits'
import { firstMoment, flowLink, readGalleryLink, type FlowShape, type FlowView, type Moment } from '../lib/galleryLinks'

const motionPreference = '(prefers-reduced-motion: reduce)'
const defaultStrength = .6

export function useFlowSettings(initial?: FlowView) {
  const { palette } = usePalette()
  const [running, setRunning] = useState(() => !initial && !window.matchMedia(motionPreference).matches)
  const [strength, setStrength] = useState(initial?.strength ?? defaultStrength)
  const [shape, setShape] = useState<FlowShape>(initial?.shape ?? 'bloom')
  const [resetKey, setResetKey] = useState(0)
  const moment = useRef<Moment>(initial?.moment ?? firstMoment())
  const lastExperiment = useRef<LabSession | null>(null)
  const renderStill = useRef<(() => Promise<Blob | null>) | null>(null)

  useEffect(() => {
    if (initial) applyPalette(initial.palette)
    const media = window.matchMedia(motionPreference)
    const respectMotion = () => { if (media.matches) setRunning(false) }
    function follow() {
      const link = readGalleryLink()
      if (link?.id !== 'flow') return
      setRunning(false)
      setShape(link.view.shape)
      setStrength(link.view.strength)
      applyPalette(link.view.palette)
      moment.current = link.view.moment
      setResetKey(n => n + 1)
    }
    window.addEventListener('hashchange', follow)
    media.addEventListener('change', respectMotion)
    return () => {
      window.removeEventListener('hashchange', follow)
      media.removeEventListener('change', respectMotion)
    }
  }, [initial])

  function reset() {
    setRunning(!window.matchMedia(motionPreference).matches)
    setStrength(defaultStrength)
    setShape('bloom')
    moment.current = firstMoment()
    setResetKey(n => n + 1)
  }

  function seek(time: number) {
    setRunning(false)
    moment.current = { ...moment.current, time }
    setResetKey(n => n + 1)
  }
  function share() {
    if (!renderStill.current) return galleryAnchors.flow
    return flowLink({ shape, strength, palette, moment: moment.current })
  }

  return { running, strength, shape, resetKey, moment, renderStill, lastExperiment, setRunning, setStrength, setShape, reset, seek, share }
}
