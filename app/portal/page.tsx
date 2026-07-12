'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import MeetingsTab from './tabs/MeetingsTab'
import FeedbackTab from './tabs/FeedbackTab'
import ProgressTab from './tabs/ProgressTab'
import TermsTab from './tabs/TermsTab'

// ─── Types ────────────────────────────────────────────────────────────────────

interface ClientSession {
  id: string
  name: string
  project_name: string
}

type TabId = 'meetings' | 'feedback' | 'progress' | 'terms'

interface Tab {
  id: TabId
  label: string
  number: string
}

// ─── Constants ────────────────────────────────────────────────────────────────

const TABS: Tab[] = [
  { id: 'meetings', label: 'MEETINGS', number: '01' },
  { id: 'feedback', label: 'FEEDBACK', number: '02' },
  { id: 'progress', label: 'PROGRESS', number: '03' },
  { id: 'terms',    label: 'TERMS',    number: '04' },
]

// ─── Cursor blink component ───────────────────────────────────────────────────

function BlinkCursor() {
  return <span className="portal-cursor">_</span>
}

// ─── Placeholder Section ──────────────────────────────────────────────────────

function PlaceholderSection({
  tab,
  isLoading,
}: {
  tab: Tab
  isLoading: boolean
}) {
  return (
    <div className="portal-section-placeholder">
      {isLoading ? (
        <div className="portal-loading-state">
          <span className="portal-prompt">&gt;</span>
          <span className="portal-loading-text">
            LOADING_{tab.number}_{tab.label}
          </span>
          <span className="portal-dots-anim" />
        </div>
      ) : (
        <div className="portal-empty-state">
          <div className="portal-section-header">
            <span className="portal-section-number">{tab.number}</span>
            <span className="portal-section-title">{tab.label}</span>
          </div>
          <div className="portal-terminal-block">
            <p className="portal-prompt-line">
              <span className="portal-prompt">&gt;</span> SECTION_{tab.label}.sys
              — INITIALISED
            </p>
            <p className="portal-prompt-line portal-muted">
              <span className="portal-prompt">&gt;</span> Content will be
              populated in the next deployment.
            </p>
            <p className="portal-prompt-line portal-muted">
              <span className="portal-prompt">&gt;</span> Status: READY
              <BlinkCursor />
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────

export default function PortalPage() {
  const router = useRouter()
  const [session, setSession] = useState<ClientSession | null>(null)
  const [sessionLoading, setSessionLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<TabId>('meetings')
  const [tabLoading, setTabLoading] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [greetVisible, setGreetVisible] = useState(false)

  // Fetch current client session
  useEffect(() => {
    async function fetchSession() {
      try {
        const res = await fetch('/api/portal/me')
        if (!res.ok) {
          // Invalid session — proxy should have caught this, but fallback
          router.replace('/?login=required')
          return
        }
        const data: ClientSession = await res.json()
        setSession(data)
        // Trigger greeting animation after a short delay
        setTimeout(() => setGreetVisible(true), 200)
      } catch {
        router.replace('/?login=required')
      } finally {
        setSessionLoading(false)
      }
    }
    fetchSession()
  }, [router])

  // Simulate per-tab lazy loading
  const handleTabChange = useCallback((tabId: TabId) => {
    if (tabId === activeTab) return
    setTabLoading(true)
    setActiveTab(tabId)
    setTimeout(() => setTabLoading(false), 600)
  }, [activeTab])

  // Logout handler
  const handleLogout = useCallback(async () => {
    if (loggingOut) return
    setLoggingOut(true)
    try {
      await fetch('/api/portal/logout', { method: 'POST' })
    } finally {
      router.replace('/')
    }
  }, [loggingOut, router])

  const currentTab = TABS.find((t) => t.id === activeTab) ?? TABS[0]

  // ── Full-page loading skeleton ──────────────────────────────────────────────
  if (sessionLoading) {
    return (
      <div className="portal-shell">
        <div className="portal-loading-screen">
          <div className="portal-loading-inner">
            <div className="portal-logo-text">DZ PALM // CLIENT_PORTAL</div>
            <div className="portal-boot-lines">
              <p>&gt; AUTHENTICATING SESSION<span className="portal-dots-anim" /></p>
              <p>&gt; LOADING SECURE ENVIRONMENT<span className="portal-dots-anim portal-dots-delay-1" /></p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="portal-shell">
      {/* ── Grain overlay ───────────────────────────────────────────────── */}
      <div className="portal-grain" aria-hidden="true" />

      {/* ── Top Bar ─────────────────────────────────────────────────────── */}
      <header className="portal-topbar">
        <div className="portal-topbar-left">
          {/* Browser-chrome dots */}
          <span className="portal-chrome-dot portal-dot-red" />
          <span className="portal-chrome-dot portal-dot-yellow" />
          <span className="portal-chrome-dot portal-dot-green" />
          <span className="portal-topbar-title">
            DZ PALM // CLIENT_PORTAL
          </span>
        </div>

        <div className="portal-topbar-center">
          {session?.project_name && (
            <span className="portal-project-tag">
              PROJECT: {session.project_name.toUpperCase()}
            </span>
          )}
        </div>

        <div className="portal-topbar-right">
          <button
            className="portal-cta-btn"
            onClick={handleLogout}
            disabled={loggingOut}
            id="portal-logout-btn"
          >
            {loggingOut ? '[ ENDING SESSION... ]' : '[ LOGOUT ]'}
          </button>
        </div>
      </header>

      {/* ── Greeting ────────────────────────────────────────────────────── */}
      <div className={`portal-greeting ${greetVisible ? 'portal-greeting--visible' : ''}`}>
        <span className="portal-prompt">&gt;</span>
        <span className="portal-greeting-text">
          WELCOME BACK, {session?.name?.toUpperCase() ?? '—'}
        </span>
        <BlinkCursor />
      </div>

      {/* ── Tab Bar ─────────────────────────────────────────────────────── */}
      <nav className="portal-tab-bar" role="tablist" aria-label="Portal sections">
        <div className="portal-tab-scroll">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              id={`portal-tab-${tab.id}`}
              role="tab"
              aria-selected={activeTab === tab.id}
              aria-controls={`portal-panel-${tab.id}`}
              className={`portal-tab ${activeTab === tab.id ? 'portal-tab--active' : ''}`}
              onClick={() => handleTabChange(tab.id)}
            >
              <span className="portal-tab-num">{tab.number}_</span>
              {tab.label}
            </button>
          ))}
        </div>
        {/* Active indicator bar */}
        <div className="portal-tab-indicator" aria-hidden="true" />
      </nav>

      {/* ── Tab Panel ───────────────────────────────────────────────────── */}
      <main
        id={`portal-panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`portal-tab-${activeTab}`}
        className="portal-panel"
      >
        {tabLoading ? (
          <div className="portal-loading-state" style={{ padding: '2rem 0' }}>
            <span className="portal-prompt">&gt;</span>
            <span className="portal-loading-text">
              LOADING_{currentTab.number}_{currentTab.label}
            </span>
            <span className="portal-dots-anim" />
          </div>
        ) : activeTab === 'meetings' ? (
          <MeetingsTab />
        ) : activeTab === 'feedback' ? (
          <FeedbackTab />
        ) : activeTab === 'progress' ? (
          <ProgressTab />
        ) : activeTab === 'terms' ? (
          <TermsTab />
        ) : (
          <PlaceholderSection tab={currentTab} isLoading={false} />
        )}
      </main>

      {/* ── Footer ──────────────────────────────────────────────────────── */}
      <footer className="portal-footer">
        <span className="portal-footer-text">
          DZ PALM CLIENT PORTAL · SESSION ACTIVE · SECURE CONNECTION
        </span>
        <span className="portal-footer-pulse" aria-hidden="true" />
      </footer>
    </div>
  )
}
