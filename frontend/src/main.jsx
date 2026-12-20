import { StrictMode } from 'react'
import ReactDOM from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import './index.css'
import Login from './pages/Login.jsx'
import DashboardLayout from './pages/DashboardLayout.jsx'
import DashboardHome from './pages/DashboardHome.jsx'
import Leads from './pages/Leads.jsx'
import ForgotPassword from './pages/ForgotPassword.jsx'
import ResetPassword from './pages/ResetPassword.jsx'
import Step1 from './pages/onboarding/Step1.jsx'
import OnboardingStep2 from './pages/onboarding/Step2.jsx'
import OnboardingStep3 from './pages/onboarding/Step3.jsx'
import OnboardingStep4 from './pages/onboarding/Step4.jsx'
import OnboardingStep5 from './pages/onboarding/Step5.jsx'
import MagicInput from './pages/onboarding/MagicInput.jsx'
import MagicConfirm from './pages/onboarding/MagicConfirm.jsx'
import VoiceSandbox from './pages/onboarding/VoiceSandbox.jsx'
import OnboardingChoose from './pages/onboarding/Choose.jsx'
import ProfilePage from './pages/ProfilePage.jsx'
import EditProfile from './pages/EditProfile.jsx'
import PreviewPage from './pages/PreviewPage.jsx'
import PricingPage from './pages/PricingPage.jsx'
import Templates from './pages/Templates.jsx'
import TemplatesPage from './pages/TemplatesPage.jsx'
import FindLeads from './pages/FindLeads.jsx'
import Landing from './pages/LandingV4.jsx'
import SimChat from './pages/SimChat.jsx'
import { AuthProvider } from './contexts/AuthContext.jsx'
import { ThemeProvider } from './contexts/ThemeContext.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'

// Globally disable native image drag-ghost across the entire site.
if (typeof window !== 'undefined') {
  window.addEventListener('dragstart', (e) => {
    const t = e.target
    if (t && (t.tagName === 'IMG' || t.tagName === 'PICTURE' || t.tagName === 'SOURCE')) {
      e.preventDefault()
    }
  }, { capture: true })
}

const router = createBrowserRouter([
  // Primary landing — V4 cinematic build is the canonical homepage.
  { path: '/', element: <Landing /> },
  { path: '/login', element: <Login /> },
  { path: '/forgot-password', element: <ForgotPassword /> },
  { path: '/reset-password', element: <ResetPassword /> },

  // ─── Authenticated app: shared DashboardLayout (sidebar + bg) ───
  {
    element: (
      <ProtectedRoute>
        <DashboardLayout />
      </ProtectedRoute>
    ),
    children: [
      { path: '/dashboard', element: <DashboardHome /> },
      { path: '/find-leads', element: <FindLeads /> },
      { path: '/leads', element: <Leads /> },
      { path: '/templates', element: <Templates /> },
      { path: '/edit-profile', element: <EditProfile /> },
    ],
  },

  // ─── Standalone AI-qualification simulation (recordable as product video) ───
  { path: '/sim/chat', element: <SimChat /> },

  // ─── Onboarding (own chrome, no sidebar) ───
  // Default new-signup landing is the chooser. The user picks how they want
  // to set up (voice / magic-input / manual steps). Each path is then opt-in.
  { path: '/onboarding',             element: <ProtectedRoute><OnboardingChoose /></ProtectedRoute> },
  { path: '/onboarding/voice',       element: <ProtectedRoute><VoiceSandbox /></ProtectedRoute> },
  { path: '/onboarding/magic-input', element: <ProtectedRoute><MagicInput /></ProtectedRoute> },
  { path: '/onboarding/confirm',     element: <ProtectedRoute><MagicConfirm /></ProtectedRoute> },
  { path: '/onboarding/step-1', element: <ProtectedRoute><Step1 /></ProtectedRoute> },
  { path: '/onboarding/step-2', element: <ProtectedRoute><OnboardingStep2 /></ProtectedRoute> },
  { path: '/onboarding/step-3', element: <ProtectedRoute><OnboardingStep3 /></ProtectedRoute> },
  { path: '/onboarding/step-4', element: <ProtectedRoute><OnboardingStep4 /></ProtectedRoute> },
  { path: '/onboarding/step-5', element: <ProtectedRoute><OnboardingStep5 /></ProtectedRoute> },

  // ─── Public preview pages ───
  { path: '/preview', element: <PreviewPage /> },
  { path: '/pricing', element: <PricingPage /> },

  // ─── Templates full-screen renderer (own chrome) ───
  { path: '/templates/preview', element: <TemplatesPage /> },

  // ─── Public profile by username (keep last so it doesn't shadow named routes) ───
  { path: '/:username', element: <ProfilePage /> },
])

ReactDOM.createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </ThemeProvider>
  </StrictMode>,
)
