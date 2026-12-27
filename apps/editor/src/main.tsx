// the Morph templates register themselves with the layout engine when imported (editing a Morph slide re-composes it from its template)
import '@prompttoppt/theme/morph-templates'
import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { UpgradeModal } from '@/components/UpgradeModal'
import { PaymentOverlay } from '@/components/PaymentOverlay'
import { EntitlementsProvider } from '@/lib/entitlements'
import { FlagsProvider } from '@/lib/flags'
import { DevGallery } from '@/pages/DevGallery'
import { RequireAuth } from '@/lib/session'
import { WelcomeGate } from '@/components/WelcomeGate'
import { HomePage } from '@/pages/HomePage'
import { StartPage } from '@/pages/StartPage'
import './index.css'
import '@prompttoppt/ui/prose.css'
import { SlideLoader } from './components/SlideLoader'
import { AppErrorBoundary, reloadForNewVersion } from '@/components/AppErrorBoundary'
import { ConnectionBanner } from '@/components/ConnectionBanner'
import { Notifications } from '@/components/Notifications'
import { startConnectivity } from '@/lib/connectivity'

// one connection state for the whole app (lib/connectivity.ts): fed by every API answer, probing only while something is wrong
startConnectivity()
// a page file that is gone (a new version was deployed while this tab was open): reload once to the new version instead of failing on click
window.addEventListener('vite:preloadError', (e) => { if (navigator.onLine && reloadForNewVersion()) e.preventDefault() })

// Each page is its own chunk: signing in no longer downloads the whole editor, the slideshow player and the billing screens first; a page's code arrives when it is opened.
const CreatePage = lazy(() => import('@/pages/CreatePage').then((m) => ({ default: m.CreatePage })))
const ScratchPage = lazy(() => import('@/pages/ScratchPage').then((m) => ({ default: m.ScratchPage })))
const EditorPage = lazy(() => import('@/pages/EditorPage').then((m) => ({ default: m.EditorPage })))
const BillingPage = lazy(() => import('@/pages/BillingPage').then((m) => ({ default: m.BillingPage })))
const PresentPage = lazy(() => import('@/pages/PresentPage').then((m) => ({ default: m.PresentPage })))
const CreatedPage = lazy(() => import('@/pages/CreatedPage').then((m) => ({ default: m.CreatedPage })))
const TemplatesPage = lazy(() => import('@/pages/TemplatesPage').then((m) => ({ default: m.TemplatesPage })))
const InvitePage = lazy(() => import('@/pages/InvitePage').then((m) => ({ default: m.InvitePage })))
const SharedPage = lazy(() => import('@/pages/SharedPage').then((m) => ({ default: m.SharedPage })))
const ConnectedAppsPage = lazy(() => import('@/pages/ConnectedAppsPage').then((m) => ({ default: m.ConnectedAppsPage })))
const SharedViewPage = lazy(() => import('@/pages/SharedViewPage').then((m) => ({ default: m.SharedViewPage })))

// Owner dashboard is its own chunk: regular users never download it (the API enforces admin-only regardless).
const AdminLayout = lazy(() => import('@/pages/admin/AdminLayout'))
const PostEdit = lazy(() => import('@/pages/admin/sections/PostEdit'))
const section = (name: string) => lazy(() => import(`@/pages/admin/sections/${name}.tsx`))
const Today = section('Today')
const sections = { signups: section('Signups'), sales: section('Sales'), subscriptions: section('PlansPage'), margin: section('CostPage'), support: section('Support'), reviews: section('Reviews'), presentations: section('PresentationsPage'), prompts: section('Prompts'), 'assist-review': section('AssistReview'), images: section('Images'), exports: section('Exports'), posts: section('Posts'), 'ai-usage': section('AiUsage'), health: section('Health'), 'ai-sources': section('AiSources'), flags: section('Flags'), audit: section('Audit') }
/** pages that were merged into another (2026-12-04): old bookmarks land on the right tab */
const MOVED: Record<string, string> = { tokens: 'ai-usage?by=requestType', models: 'ai-usage', users: 'ai-usage?by=user', countries: 'ai-usage', errors: 'health', performance: 'health', providers: 'health?tab=services', grants: 'subscriptions?tab=grants', cloud: 'margin?tab=google', morph: 'presentations?tab=morph' }

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary>
    <BrowserRouter>
      <ConnectionBanner />
      <Notifications />
      <Routes>
        {/* Public routes live OUTSIDE the login wall (share links later; dev gallery only in dev). */}
        <Route path="/s/:token" element={<Suspense fallback={<SlideLoader fullScreen size="lg" label="Opening the presentation" />}><SharedViewPage /></Suspense>} />
        {import.meta.env.DEV && <Route path="/dev/gallery" element={<DevGallery />} />}
        <Route path="/*" element={
      <RequireAuth>
        <WelcomeGate>
        <EntitlementsProvider>
        <FlagsProvider>
        <Suspense fallback={<SlideLoader fullScreen size="lg" label="Loading" />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/start" element={<StartPage />} />
          <Route path="/create" element={<CreatePage />} />
          <Route path="/scratch" element={<ScratchPage />} />
          <Route path="/edit/:id" element={<EditorPage />} />
          <Route path="/billing" element={<BillingPage />} />
          <Route path="/created" element={<CreatedPage />} />
          <Route path="/projects/:projectId" element={<CreatedPage />} />
          <Route path="/templates" element={<TemplatesPage />} />
          <Route path="/shared" element={<SharedPage />} />
          <Route path="/connected-apps" element={<ConnectedAppsPage />} />
          <Route path="/invite/:token" element={<InvitePage />} />
          <Route path="/present/:id" element={<PresentPage />} />
          <Route path="/admin" element={<Suspense fallback={<SlideLoader fullScreen size="lg" label="Loading" />}><AdminLayout /></Suspense>}>
            <Route index element={<Suspense fallback={null}><Today /></Suspense>} />
            {Object.entries(MOVED).map(([from, to]) => <Route key={from} path={from} element={<Navigate to={`/admin/${to}`} replace />} />)}
            <Route path="posts/:id" element={<Suspense fallback={null}><PostEdit /></Suspense>} />
            {Object.entries(sections).map(([path, View]) => <Route key={path} path={path} element={<Suspense fallback={null}><View /></Suspense>} />)}
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </Suspense>
        <UpgradeModal />
        <PaymentOverlay />
        </FlagsProvider>
        </EntitlementsProvider>
        </WelcomeGate>
      </RequireAuth>
        } />
      </Routes>
    </BrowserRouter>
    </AppErrorBoundary>
  </StrictMode>,
)
