import { useCallback, useEffect, useState } from 'react'

// Automatic rotation is local to a section. A visitor's explicit selection is shareable.
export function useShowcaseAnchor<Id extends string>(
  sectionId: string, anchors: Readonly<Record<Id, string>>, firstId: Id,
) {
  const resolve = useCallback(() => {
    const fragment = location.hash.slice(1)
    if (fragment === sectionId) return firstId
    return (Object.keys(anchors) as Id[]).find(id => anchors[id] === fragment)
  }, [anchors, firstId, sectionId])
  const [activeId, setActiveId] = useState<Id>(() => resolve() ?? firstId)

  useEffect(() => {
    const follow = () => {
      const next = resolve()
      if (next !== undefined) setActiveId(next)
    }
    // Reopening the same deep link after autoplay has moved on emits no hashchange.
    const repeat = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null
      if (link instanceof HTMLAnchorElement && link.href === location.href && !link.target) follow()
    }
    window.addEventListener('hashchange', follow)
    window.addEventListener('pageshow', follow)
    document.addEventListener('click', repeat)
    return () => {
      window.removeEventListener('hashchange', follow)
      window.removeEventListener('pageshow', follow)
      document.removeEventListener('click', repeat)
    }
  }, [resolve])

  const select = useCallback((next: Id, reason: 'manual' | 'auto') => {
    setActiveId(next)
    if (reason === 'manual') {
      const hash = '#' + anchors[next]
      if (hash !== location.hash) {
        const oldURL = location.href
        window.history.replaceState(window.history.state, '', hash)
        window.dispatchEvent(new HashChangeEvent('hashchange', { oldURL, newURL: location.href }))
      }
    }
  }, [anchors])
  return [activeId, select] as const
}
