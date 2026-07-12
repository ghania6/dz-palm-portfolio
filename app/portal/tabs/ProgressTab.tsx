'use client'

import { useState, useEffect, useCallback } from 'react'
import Image from 'next/image'

// ─── Types ────────────────────────────────────────────────────────────────────

interface Screenshot {
  id: string
  image_url: string
  caption: string | null
  uploaded_at: string
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(iso: string): string {
  return new Date(iso)
    .toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
    .toUpperCase()
}

// ─── Screenshot Card ──────────────────────────────────────────────────────────

function ScreenshotCard({ shot }: { shot: Screenshot }) {
  const [imgLoaded, setImgLoaded] = useState(false)

  return (
    <div className="shot-card">
      {/* Browser chrome mockup */}
      <div className="shot-chrome">
        <span className="portal-chrome-dot portal-dot-red" />
        <span className="portal-chrome-dot portal-dot-yellow" />
        <span className="portal-chrome-dot portal-dot-green" />
        <span className="shot-chrome-bar" />
      </div>

      {/* Image */}
      <div className={`shot-img-wrap ${imgLoaded ? 'shot-img-wrap--loaded' : ''}`}>
        <Image
          src={shot.image_url}
          alt={shot.caption ?? 'Project screenshot'}
          fill
          sizes="(max-width: 900px) 100vw, 50vw"
          style={{ objectFit: 'cover' }}
          onLoad={() => setImgLoaded(true)}
        />
        {!imgLoaded && (
          <div className="shot-img-skeleton">
            <span className="portal-dots-anim" />
          </div>
        )}
      </div>

      {/* Caption + date */}
      <div className="shot-meta">
        {shot.caption && (
          <p className="shot-caption">
            <span className="portal-prompt">&gt;</span> {shot.caption}
          </p>
        )}
        <span className="shot-date">{formatDate(shot.uploaded_at)}</span>
      </div>
    </div>
  )
}

// ─── Main ProgressTab ─────────────────────────────────────────────────────────

export default function ProgressTab() {
  const [shots, setShots]             = useState<Screenshot[]>([])
  const [loading, setLoading]         = useState(true)
  const [error, setError]             = useState<string | null>(null)

  const fetchShots = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/portal/screenshots')
      if (!res.ok) throw new Error()
      const { screenshots } = await res.json()
      setShots(screenshots)
    } catch {
      setError('> ERROR: COULD NOT LOAD SCREENSHOTS')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchShots() }, [fetchShots])

  return (
    <div className="progress-layout">
      {/* Header */}
      <div className="progress-header">
        <div className="meetings-win-chrome" style={{ borderRadius: 4, border: '1px solid var(--portal-border)', background: 'var(--portal-surface)' }}>
          <span className="portal-chrome-dot portal-dot-red" />
          <span className="portal-chrome-dot portal-dot-yellow" />
          <span className="portal-chrome-dot portal-dot-green" />
          <span className="meetings-win-title">PROJECT_SCREENSHOTS.log</span>
          <span className="progress-count" style={{ marginLeft: 'auto' }}>
            {!loading && !error && `${shots.length} FILE${shots.length !== 1 ? 'S' : ''}`}
          </span>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="portal-loading-state" style={{ padding: '2rem 0' }}>
          <span className="portal-prompt">&gt;</span>
          <span>LOADING SCREENSHOTS</span>
          <span className="portal-dots-anim" />
        </div>
      ) : error ? (
        <p className="meetings-error">{error}</p>
      ) : shots.length === 0 ? (
        <div className="progress-empty">
          <p className="portal-prompt-line portal-muted">
            <span className="portal-prompt">&gt;</span> NO UPDATES POSTED YET — CHECK BACK SOON
          </p>
          <p className="portal-prompt-line portal-muted" style={{ marginTop: '0.4rem' }}>
            <span className="portal-prompt">&gt;</span> Screenshots will appear here as your project progresses.
          </p>
        </div>
      ) : (
        <div className="shot-grid">
          {shots.map(s => (
            <ScreenshotCard key={s.id} shot={s} />
          ))}
        </div>
      )}
    </div>
  )
}
