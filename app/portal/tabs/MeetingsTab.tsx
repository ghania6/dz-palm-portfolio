'use client'

import { useState, useEffect, useCallback } from 'react'

// ─── Types ────────────────────────────────────────────────────────────────────

interface Meeting {
  id: string
  requested_date: string   // YYYY-MM-DD
  requested_time: string   // HH:MM:SS
  status: 'pending' | 'confirmed' | 'declined' | 'done'
  notes: string | null
  created_at: string
}

// ─── Constants ────────────────────────────────────────────────────────────────

const TIME_SLOTS = ['09:00', '11:00', '14:00', '16:00']

const STATUS_META: Record<
  Meeting['status'],
  { label: string; className: string }
> = {
  pending:   { label: 'PENDING',   className: 'meeting-status--pending' },
  confirmed: { label: 'CONFIRMED', className: 'meeting-status--confirmed' },
  declined:  { label: 'DECLINED',  className: 'meeting-status--declined' },
  done:      { label: 'DONE',      className: 'meeting-status--done' },
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(iso: string): string {
  // iso = YYYY-MM-DD
  const [y, m, d] = iso.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  return date.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).toUpperCase()
}

function formatTime(hms: string): string {
  return hms.slice(0, 5) // HH:MM
}

/** Returns an array of calendar days for the given month.
 *  Each entry: { date: Date, iso: string, disabled: boolean }
 */
function buildCalendarDays(year: number, month: number) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const firstDay = new Date(year, month, 1)
  const lastDay  = new Date(year, month + 1, 0)

  // Pad start (Mon=0 ... Sun=6 in ISO week)
  const startPad = (firstDay.getDay() + 6) % 7 // Mon-based

  const days: Array<{ date: Date; iso: string; disabled: boolean } | null> = []
  for (let i = 0; i < startPad; i++) days.push(null) // empty cells

  for (let d = 1; d <= lastDay.getDate(); d++) {
    const date = new Date(year, month, d)
    const dow = date.getDay() // 0=Sun, 5=Fri, 6=Sat
    const isWeekend = dow === 0 || dow === 5 || dow === 6
    const isPast = date < today

    const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    days.push({ date, iso, disabled: isWeekend || isPast })
  }

  return days
}

const MONTH_NAMES = [
  'JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE',
  'JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER',
]
const DAY_LABELS = ['MON','TUE','WED','THU','FRI','SAT','SUN']

// ─── Mini Calendar ────────────────────────────────────────────────────────────

function CalendarLegend() {
  return (
    <div className="cal-legend" aria-label="Calendar legend">
      <span className="cal-legend-item">
        <span className="cal-legend-dot cal-legend-dot--available" />
        Available
      </span>
      <span className="cal-legend-item">
        <span className="cal-legend-dot cal-legend-dot--pending" />
        Pending
      </span>
      <span className="cal-legend-item">
        <span className="cal-legend-dot cal-legend-dot--confirmed" />
        Booked
      </span>
    </div>
  )
}

function TerminalCalendar({
  selected,
  onChange,
  meetings,
}: {
  selected: string | null
  onChange: (iso: string) => void
  meetings: Meeting[]
}) {
  const now = new Date()
  const [viewYear,  setViewYear]  = useState(now.getFullYear())
  const [viewMonth, setViewMonth] = useState(now.getMonth())
  const [hoveredDay, setHoveredDay] = useState<string | null>(null)

  const days = buildCalendarDays(viewYear, viewMonth)

  // Build lookup: date ISO → meeting(s)
  const meetingsByDate = new Map<string, Meeting[]>()
  for (const m of meetings) {
    const existing = meetingsByDate.get(m.requested_date) ?? []
    existing.push(m)
    meetingsByDate.set(m.requested_date, existing)
  }

  const prevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1) }
    else setViewMonth(m => m - 1)
  }
  const nextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1) }
    else setViewMonth(m => m + 1)
  }

  // Disable prev-month if it would go before current month
  const canGoPrev = !(viewYear === now.getFullYear() && viewMonth === now.getMonth())

  const MONTH_NAMES_FULL = [
    'January','February','March','April','May','June',
    'July','August','September','October','November','December',
  ]

  return (
    <div className="cal-root">
      {/* Month navigation */}
      <div className="cal-nav">
        <button
          className="cal-nav-btn"
          onClick={prevMonth}
          disabled={!canGoPrev}
          aria-label="Previous month"
        >
          ‹
        </button>
        <span className="cal-month-label">
          {MONTH_NAMES[viewMonth]} {viewYear}
        </span>
        <button className="cal-nav-btn" onClick={nextMonth} aria-label="Next month">
          ›
        </button>
      </div>

      {/* Day-of-week headers */}
      <div className="cal-grid">
        {DAY_LABELS.map((d) => (
          <div key={d} className="cal-dow">{d}</div>
        ))}

        {/* Day cells */}
        {days.map((day, i) => {
          if (day === null) {
            return <div key={`pad-${i}`} className="cal-cell cal-cell--empty" />
          }

          const dayMeetings = meetingsByDate.get(day.iso) ?? []
          const hasMeeting = dayMeetings.length > 0
          const activeMeeting = hasMeeting
            ? dayMeetings.find(m => m.status === 'pending' || m.status === 'confirmed')
            : null
          const meetingStatus = activeMeeting?.status ?? null
          const meetingTime = activeMeeting
            ? activeMeeting.requested_time.slice(0, 5)
            : null
          const isSelected = selected === day.iso
          const isHovered = hoveredDay === day.iso

          const monthName = MONTH_NAMES_FULL[viewMonth]
          const dayNum = day.date.getDate()
          const statusLabel = meetingStatus === 'pending'
            ? 'meeting pending'
            : meetingStatus === 'confirmed'
              ? 'meeting confirmed'
              : ''
          const ariaLabel = day.disabled
            ? `${monthName} ${dayNum}, ${viewYear} — unavailable`
            : hasMeeting
              ? `${monthName} ${dayNum}, ${viewYear} — ${statusLabel}`
              : `${monthName} ${dayNum}, ${viewYear} — available`

          return (
            <button
              key={day.iso}
              className={[
                'cal-cell',
                day.disabled ? 'cal-cell--disabled' : 'cal-cell--active',
                isSelected ? 'cal-cell--selected' : '',
                hasMeeting && !day.disabled ? `cal-cell--${meetingStatus}` : '',
              ].filter(Boolean).join(' ')}
              disabled={day.disabled}
              onClick={() => !day.disabled && onChange(day.iso)}
              onMouseEnter={() => setHoveredDay(day.iso)}
              onMouseLeave={() => setHoveredDay(null)}
              aria-label={ariaLabel}
              aria-pressed={isSelected}
            >
              {dayNum}
              {hasMeeting && !day.disabled && (
                <span className={`cal-dot cal-dot--${meetingStatus}`} aria-hidden="true" />
              )}
              {hasMeeting && isHovered && !day.disabled && (
                <span className="cal-tooltip" role="tooltip">
                  {meetingTime} — {meetingStatus?.toUpperCase()}
                </span>
              )}
            </button>
          )
        })}
      </div>

      <CalendarLegend />
    </div>
  )
}

// ─── Time Slot Chips ──────────────────────────────────────────────────────────

function TimeSlotPicker({
  selected,
  onChange,
}: {
  selected: string | null
  onChange: (t: string) => void
}) {
  return (
    <div className="timeslot-grid">
      {TIME_SLOTS.map((t) => (
        <button
          key={t}
          className={`timeslot-chip ${selected === t ? 'timeslot-chip--selected' : ''}`}
          onClick={() => onChange(t)}
          aria-pressed={selected === t}
        >
          {t}
        </button>
      ))}
    </div>
  )
}

// ─── Meeting Card ─────────────────────────────────────────────────────────────

function MeetingCard({ meeting }: { meeting: Meeting }) {
  const meta = STATUS_META[meeting.status]
  return (
    <div className="meeting-card">
      <div className="meeting-card-top">
        <div className="meeting-card-datetime">
          <span className="meeting-card-date">{formatDate(meeting.requested_date)}</span>
          <span className="meeting-card-time">{formatTime(meeting.requested_time)}</span>
        </div>
        <span className={`meeting-status ${meta.className}`}>{meta.label}</span>
      </div>
      {meeting.notes && (
        <p className="meeting-card-notes">
          <span className="portal-prompt">&gt;</span> {meeting.notes}
        </p>
      )}
    </div>
  )
}

// ─── Main MeetingsTab ─────────────────────────────────────────────────────────

export default function MeetingsTab() {
  const [meetings, setMeetings]         = useState<Meeting[]>([])
  const [listLoading, setListLoading]   = useState(true)
  const [listError, setListError]       = useState<string | null>(null)

  // Form state
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [selectedTime, setSelectedTime] = useState<string | null>(null)
  const [notes, setNotes]               = useState('')
  const [submitting, setSubmitting]     = useState(false)
  const [submitError, setSubmitError]   = useState<string | null>(null)
  const [submitSuccess, setSubmitSuccess] = useState(false)

  // Fetch meetings on mount
  const fetchMeetings = useCallback(async () => {
    setListLoading(true)
    setListError(null)
    try {
      const res = await fetch('/api/portal/meetings')
      if (!res.ok) throw new Error('FETCH_FAILED')
      const { meetings: data } = await res.json()
      setMeetings(data)
    } catch {
      setListError('> ERROR: COULD NOT LOAD MEETINGS')
    } finally {
      setListLoading(false)
    }
  }, [])

  useEffect(() => { fetchMeetings() }, [fetchMeetings])

  // Submit handler
  const handleSubmit = useCallback(async () => {
    setSubmitError(null)
    if (!selectedDate) { setSubmitError('> ERROR: SELECT A DATE'); return }
    if (!selectedTime) { setSubmitError('> ERROR: SELECT A TIME SLOT'); return }

    setSubmitting(true)
    try {
      const res = await fetch('/api/portal/meetings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: selectedDate, time: selectedTime, notes }),
      })
      const data = await res.json()
      if (!res.ok) {
        const msg = data.error ?? 'SERVER_ERROR'
        setSubmitError(`> ERROR: ${msg.replace(/_/g, ' ')}`)
        return
      }
      // Success — reset form and refresh list
      setSelectedDate(null)
      setSelectedTime(null)
      setNotes('')
      setSubmitSuccess(true)
      setTimeout(() => setSubmitSuccess(false), 3000)
      setMeetings(prev => [...prev, data.meeting].sort((a, b) =>
        a.requested_date.localeCompare(b.requested_date) ||
        a.requested_time.localeCompare(b.requested_time)
      ))
    } catch {
      setSubmitError('> ERROR: NETWORK_FAILURE')
    } finally {
      setSubmitting(false)
    }
  }, [selectedDate, selectedTime, notes])

  return (
    <div className="meetings-layout">
      {/* ── LEFT: Request form ───────────────────────────────────────── */}
      <section className="meetings-panel" aria-label="Request a meeting">
        {/* Terminal window chrome */}
        <div className="meetings-win-chrome">
          <span className="portal-chrome-dot portal-dot-red" />
          <span className="portal-chrome-dot portal-dot-yellow" />
          <span className="portal-chrome-dot portal-dot-green" />
          <span className="meetings-win-title">REQUEST_MEETING.cfg</span>
        </div>

        <div className="meetings-win-body">
          {/* Calendar */}
          <div className="meetings-field">
            <label className="meetings-label">
              <span className="portal-prompt">&gt;</span> SELECT DATE
            </label>
            <TerminalCalendar
              selected={selectedDate}
              onChange={setSelectedDate}
              meetings={meetings}
            />
          </div>

          {/* Time slots */}
          <div className="meetings-field">
            <label className="meetings-label">
              <span className="portal-prompt">&gt;</span> SELECT TIME SLOT
            </label>
            <TimeSlotPicker
              selected={selectedTime}
              onChange={setSelectedTime}
            />
          </div>

          {/* Notes */}
          <div className="meetings-field">
            <label className="meetings-label" htmlFor="meeting-notes">
              <span className="portal-prompt">&gt;</span> WHAT&apos;S THIS ABOUT?
              <span className="meetings-optional">(OPTIONAL)</span>
            </label>
            <textarea
              id="meeting-notes"
              className="meetings-textarea"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="> Add a brief note..."
              rows={3}
              maxLength={500}
            />
          </div>

          {/* Error / success feedback */}
          {submitError && (
            <p className="meetings-error" role="alert">{submitError}</p>
          )}
          {submitSuccess && (
            <p className="meetings-success" role="status">
              &gt; MEETING_REQUEST_SUBMITTED — AWAITING CONFIRMATION
            </p>
          )}

          {/* Submit */}
          <button
            className="meetings-submit-btn"
            onClick={handleSubmit}
            disabled={submitting}
            id="meetings-submit-btn"
          >
            {submitting ? '[ SUBMITTING... ]' : '[ REQUEST_MEETING → ]'}
          </button>
        </div>
      </section>

      {/* ── RIGHT: Upcoming meetings ──────────────────────────────────── */}
      <section className="meetings-panel" aria-label="Upcoming meetings">
        <div className="meetings-win-chrome">
          <span className="portal-chrome-dot portal-dot-red" />
          <span className="portal-chrome-dot portal-dot-yellow" />
          <span className="portal-chrome-dot portal-dot-green" />
          <span className="meetings-win-title">UPCOMING.log</span>
        </div>

        <div className="meetings-win-body meetings-log-body">
          {listLoading ? (
            <div className="portal-loading-state">
              <span className="portal-prompt">&gt;</span>
              <span>LOADING MEETINGS</span>
              <span className="portal-dots-anim" />
            </div>
          ) : listError ? (
            <p className="meetings-error">{listError}</p>
          ) : meetings.length === 0 ? (
            <div className="meetings-empty">
              <p className="portal-prompt-line portal-muted">
                <span className="portal-prompt">&gt;</span>{' '}
                NO MEETINGS SCHEDULED YET
              </p>
              <p className="portal-prompt-line portal-muted" style={{ marginTop: '0.4rem' }}>
                <span className="portal-prompt">&gt;</span>{' '}
                Use the form on the left to request one.
              </p>
            </div>
          ) : (
            <div className="meeting-list">
              {meetings.map(m => (
                <MeetingCard key={m.id} meeting={m} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
