'use client'

import { useEffect } from 'react'
import { getDeckLanguage, onDeckLanguageChange } from '@/lib/language'
import { syncSiteLanguage } from '@/lib/site-translate'

/**
 * Keeps the website's language in line with the language chosen in the header: on every page load (a saved choice translates the page again, from this browser's own memory first, so it is
 * instant) and whenever the choice changes. Nothing is loaded for English. See lib/site-translate.ts.
 */
export function SiteTranslate() {
  useEffect(() => {
    void syncSiteLanguage(getDeckLanguage())
    return onDeckLanguageChange(() => void syncSiteLanguage(getDeckLanguage()))
  }, [])
  return null
}
