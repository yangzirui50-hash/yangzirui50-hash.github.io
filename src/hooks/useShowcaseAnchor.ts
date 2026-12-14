import { useCallback, useEffect, useState } from 'react'
import { currentAnchorId, replaceAnchor } from '../lib/anchor'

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
    const followRestore = (event: PageTransitionEvent) => { if (event.persisted) follow() }
    window.addEventListener('hashchange', follow)
    window.addEventListener('pageshow', followRestore)
    return () => {
      window.removeEventListener('hashchange', follow)
      window.removeEventListener('pageshow', followRestore)
    }
  }, [resolve, firstId, sectionId])

  const select = useCallback((next: Id, reason: 'manual' | 'auto' | 'resume') => {
    setActiveId(next)
    if (reason === 'manual' && anchors[next] !== currentAnchorId()) replaceAnchor(anchors[next])
    if (reason === 'resume') replaceAnchor(sectionId)
  }, [anchors, sectionId])
  return [activeId, select, deepLinkVersion] as const
}
