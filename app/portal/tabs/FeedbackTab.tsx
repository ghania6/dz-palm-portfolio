'use client'

import { useState, useEffect, useCallback } from 'react'

// ─── Types ────────────────────────────────────────────────────────────────────

type ColorTag = 'default' | 'yellow' | 'green' | 'red' | 'blue'

interface Note {
  id: string
  content: string
  color_tag: ColorTag
  created_at: string
}

// ─── Constants ────────────────────────────────────────────────────────────────

const COLOR_SWATCHES: { tag: ColorTag; label: string; hex: string }[] = [
  { tag: 'default', label: 'DEFAULT', hex: 'rgba(255,255,255,0.18)' },
  { tag: 'yellow',  label: 'YELLOW',  hex: '#f0c040' },
  { tag: 'green',   label: 'GREEN',   hex: '#4caf82' },
  { tag: 'red',     label: 'RED',     hex: '#e05252' },
  { tag: 'blue',    label: 'BLUE',    hex: '#5b8dee' },
]

const COLOR_BORDER: Record<ColorTag, string> = {
  default: 'rgba(255,255,255,0.15)',
  yellow:  '#f0c040',
  green:   '#4caf82',
  red:     '#e05252',
  blue:    '#5b8dee',
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatTimestamp(iso: string): string {
  const d = new Date(iso)
  return d
    .toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
    .toUpperCase()
}

// ─── Note Card ────────────────────────────────────────────────────────────────

function NoteCard({ note }: { note: Note }) {
  return (
    <div
      className="note-card"
      style={{ borderLeftColor: COLOR_BORDER[note.color_tag] }}
    >
      <div className="note-card-meta">
        <span className="note-card-ts">{formatTimestamp(note.created_at)}</span>
        {note.color_tag !== 'default' && (
          <span
            className="note-card-tag"
            style={{ color: COLOR_BORDER[note.color_tag] }}
          >
            {note.color_tag.toUpperCase()}
          </span>
        )}
      </div>
      <p className="note-card-content">{note.content}</p>
    </div>
  )
}

// ─── Main FeedbackTab ─────────────────────────────────────────────────────────

export default function FeedbackTab() {
  const [notes, setNotes]         = useState<Note[]>([])
  const [listLoading, setListLoading] = useState(true)
  const [listError, setListError] = useState<string | null>(null)

  // Composer state
  const [content, setContent]         = useState('')
  const [colorTag, setColorTag]       = useState<ColorTag>('default')
  const [submitting, setSubmitting]   = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitOk, setSubmitOk]       = useState(false)

  const fetchNotes = useCallback(async () => {
    setListLoading(true)
    setListError(null)
    try {
      const res = await fetch('/api/portal/notes')
      if (!res.ok) throw new Error()
      const { notes: data } = await res.json()
      setNotes(data)
    } catch {
      setListError('> ERROR: COULD NOT LOAD FEEDBACK')
    } finally {
      setListLoading(false)
    }
  }, [])

  useEffect(() => { fetchNotes() }, [fetchNotes])

  const handleSubmit = useCallback(async () => {
    setSubmitError(null)
    const trimmed = content.trim()
    if (!trimmed) { setSubmitError('> ERROR: NOTE CANNOT BE EMPTY'); return }
    if (trimmed.length > 2000) { setSubmitError('> ERROR: MAX 2000 CHARACTERS'); return }

    setSubmitting(true)
    try {
      const res = await fetch('/api/portal/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: trimmed, color_tag: colorTag }),
      })
      const data = await res.json()
      if (!res.ok) {
        setSubmitError(`> ERROR: ${(data.error ?? 'SERVER_ERROR').replace(/_/g, ' ')}`)
        return
      }
      setContent('')
      setColorTag('default')
      setSubmitOk(true)
      setTimeout(() => setSubmitOk(false), 3000)
      setNotes(prev => [data.note, ...prev])
    } catch {
      setSubmitError('> ERROR: NETWORK_FAILURE')
    } finally {
      setSubmitting(false)
    }
  }, [content, colorTag])

  const charCount = content.length

  return (
    <div className="feedback-layout">
      {/* ── Composer ─────────────────────────────────────────────────── */}
      <section className="feedback-composer meetings-panel" aria-label="Submit feedback">
        <div className="meetings-win-chrome">
          <span className="portal-chrome-dot portal-dot-red" />
          <span className="portal-chrome-dot portal-dot-yellow" />
          <span className="portal-chrome-dot portal-dot-green" />
          <span className="meetings-win-title">NEW_NOTE.cfg</span>
        </div>
        <div className="meetings-win-body">
          {/* Textarea */}
          <div className="meetings-field">
            <label className="meetings-label" htmlFor="feedback-content">
              <span className="portal-prompt">&gt;</span> YOUR MESSAGE
            </label>
            <textarea
              id="feedback-content"
              className="meetings-textarea feedback-textarea"
              value={content}
              onChange={e => setContent(e.target.value)}
              placeholder="> Type your feedback, questions, or requests here..."
              rows={5}
              maxLength={2000}
            />
            <span className="feedback-charcount">
              {charCount} / 2000
            </span>
          </div>

          {/* Color swatches */}
          <div className="meetings-field">
            <label className="meetings-label">
              <span className="portal-prompt">&gt;</span> TAG COLOR
            </label>
            <div className="swatch-row">
              {COLOR_SWATCHES.map(({ tag, label, hex }) => (
                <button
                  key={tag}
                  className={`swatch-btn ${colorTag === tag ? 'swatch-btn--active' : ''}`}
                  style={{ '--swatch-color': hex } as React.CSSProperties}
                  onClick={() => setColorTag(tag)}
                  aria-pressed={colorTag === tag}
                  aria-label={`Color tag: ${label}`}
                  title={label}
                >
                  <span className="swatch-dot" />
                  <span className="swatch-label">{label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Feedback */}
          {submitError && <p className="meetings-error" role="alert">{submitError}</p>}
          {submitOk && (
            <p className="meetings-success" role="status">
              &gt; NOTE_SUBMITTED — THANK YOU
            </p>
          )}

          <button
            className="meetings-submit-btn"
            onClick={handleSubmit}
            disabled={submitting}
            id="feedback-submit-btn"
          >
            {submitting ? '[ SUBMITTING... ]' : '[ SUBMIT_NOTE → ]'}
          </button>
        </div>
      </section>

      {/* ── Notes log ────────────────────────────────────────────────── */}
      <section className="feedback-log meetings-panel" aria-label="Past feedback">
        <div className="meetings-win-chrome">
          <span className="portal-chrome-dot portal-dot-red" />
          <span className="portal-chrome-dot portal-dot-yellow" />
          <span className="portal-chrome-dot portal-dot-green" />
          <span className="meetings-win-title">FEEDBACK.log</span>
        </div>
        <div className="meetings-win-body meetings-log-body">
          {listLoading ? (
            <div className="portal-loading-state">
              <span className="portal-prompt">&gt;</span>
              <span>LOADING NOTES</span>
              <span className="portal-dots-anim" />
            </div>
          ) : listError ? (
            <p className="meetings-error">{listError}</p>
          ) : notes.length === 0 ? (
            <div className="meetings-empty">
              <p className="portal-prompt-line portal-muted">
                <span className="portal-prompt">&gt;</span> NO FEEDBACK SUBMITTED YET
              </p>
            </div>
          ) : (
            <div className="note-list">
              {notes.map(n => <NoteCard key={n.id} note={n} />)}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
