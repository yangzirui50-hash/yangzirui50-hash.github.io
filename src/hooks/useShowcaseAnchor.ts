import { useCallback, useEffect, useState } from 'react'
import { currentAnchorId } from '../lib/anchor'

const noAliases = {}

// Automatic rotation is local to a section. A visitor's explicit selection is shareable.
export function useShowcaseAnchor<Id extends string>(
  sectionId: string, anchors: Readonly<Record<Id, string>>, firstId: Id,
  aliases: Readonly<Partial<Record<string, Id>>> = noAliases,
) {
  const resolve = useCallback(() => {
    const fragment = currentAnchorId()
    return (Object.keys(anchors) as Id[]).find(id => anchors[id] === fragment)
      ?? (Object.hasOwn(aliases, fragment) ? aliases[fragment] : undefined)
  }, [anchors, aliases])
  const [initialLink] = useState(resolve)
  const [activeId, setActiveId] = useState<Id>(initialLink ?? firstId)
  const [deepLinkVersion, setDeepLinkVersion] = useState(initialLink === undefined ? 0 : 1)

  useEffect(() => {
    const follow = () => {
      const next = resolve()
      if (next !== undefined) {
        setActiveId(next)
        setDeepLinkVersion(version => version + 1)
      } else if (location.hash === '#' + sectionId) setActiveId(firstId)
    }
    const followHash = (event: HashChangeEvent) => {
      // Local selections update the URL without treating them as new deep links.
      if (event.isTrusted) follow()
    }
    const followRestore = (event: PageTransitionEvent) => { if (event.persisted) follow() }
    const repeat = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null
      if (link instanceof HTMLAnchorElement && link.href === location.href && !link.target) follow()
    }
    window.addEventListener('hashchange', followHash)
    window.addEventListener('pageshow', followRestore)
    document.addEventListener('click', repeat)
    return () => {
      window.removeEventListener('hashchange', followHash)
      window.removeEventListener('pageshow', followRestore)
      document.removeEventListener('click', repeat)
    }
  }, [resolve, firstId, sectionId])

  const select = useCallback((next: Id, reason: 'manual' | 'auto') => {
    setActiveId(next)
    if (reason === 'manual') {
      if (anchors[next] !== currentAnchorId()) {
        const hash = '#' + encodeURIComponent(anchors[next])
        const oldURL = location.href
        window.history.replaceState(window.history.state, '', hash)
        window.dispatchEvent(new HashChangeEvent('hashchange', { oldURL, newURL: location.href }))
      }
    }
  }, [anchors])
  return [activeId, select, deepLinkVersion] as const
}
