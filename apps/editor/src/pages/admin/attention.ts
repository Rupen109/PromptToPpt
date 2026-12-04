import { create } from 'zustand'
import { api } from '@/lib/api'

/**
 * What is waiting for the owner right now: new support messages and reviews to approve. One store, so the menu badges and the Home cards always agree;
 * Support and Reviews call `refresh` after every change, the layout on every page change.
 */
interface Attention { support: number | null; reviews: number | null; refresh: () => void }

export const useAttention = create<Attention>((set) => ({
  support: null,
  reviews: null,
  refresh: () => {
    api.admin.get<{ counts: Record<string, number> }>('/support', { status: 'new' }).then((d) => set({ support: d.counts['new'] ?? 0 })).catch(() => {})
    api.admin.get<unknown[]>('/reviews', { status: 'pending' }).then((d) => set({ reviews: d.length })).catch(() => {})
  },
}))
