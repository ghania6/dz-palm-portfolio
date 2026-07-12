'use client'

// ─── Static content ───────────────────────────────────────────────────────────

const LAST_UPDATED = 'JULY 2026'

const SECTIONS = [
  {
    id: 'scope',
    heading: '01 // SCOPE_OF_WORK',
    body: [
      'This agreement covers all deliverables explicitly described in the project brief and any subsequent written amendments agreed upon by both parties. Work that falls outside the defined scope — including additional design rounds, new feature requests, or platform changes — will be scoped and quoted separately before commencement.',
      'The client is responsible for providing all necessary materials (copy, assets, brand guidelines, access credentials) within five (5) business days of project kick-off, or as otherwise agreed. Delays in material delivery may result in a corresponding adjustment to the project timeline at no penalty to the studio.',
    ],
  },
  {
    id: 'revisions',
    heading: '02 // REVISION_POLICY',
    body: [
      'Each project phase includes a defined number of revision rounds as specified in the project brief. A revision round consists of one consolidated set of feedback gathered and submitted by the client, covering a single deliverable or phase.',
      'Revisions must be submitted in writing via this portal. Verbal or informal feedback (e.g. via messaging apps) will not be acted upon until formalised here. Revision requests submitted after a phase has been signed off will be treated as new scope.',
      'Structural or directional changes made after design approval (i.e. changes to layout, information architecture, or core functionality) are not considered revisions and will be scoped and billed as additional work.',
    ],
  },
  {
    id: 'payment',
    heading: '03 // PAYMENT_TERMS',
    body: [
      'A 50% deposit is required before any work commences. The remaining balance is due upon delivery of the final files or upon project completion, whichever occurs first. Projects will not be publicly launched or final assets released until payment is received in full.',
      'Invoices are payable within 14 calendar days of issue. Late payments beyond 14 days will incur a 1.5% monthly interest charge. Persistent non-payment may result in suspension of the project and/or removal of deployed work until the outstanding balance is settled.',
      'All quoted prices are exclusive of any applicable taxes, third-party licensing fees, hosting, or subscription costs. These will be identified and communicated transparently prior to any such cost being incurred.',
    ],
  },
  {
    id: 'communication',
    heading: '04 // COMMUNICATION_&_CONFIDENTIALITY',
    body: [
      'All project communications should be directed through this client portal where possible, ensuring a clear, timestamped audit trail. Email is acceptable for urgent matters but should be followed up via the portal.',
      'The studio will treat all client materials, business information, and project details as strictly confidential and will not disclose them to any third party without prior written consent, except where required by law.',
      'The client agrees to keep all work-in-progress designs, code, and proprietary methodologies shared during the project confidential and not to share, replicate, or distribute them without written agreement.',
    ],
  },
  {
    id: 'timeline',
    heading: '05 // TIMELINE_EXPECTATIONS',
    body: [
      'Project timelines are estimated at kick-off based on the scope of work and the client\'s responsiveness. The studio cannot guarantee deadlines where the client has not provided timely feedback, approvals, or required materials.',
      'The studio will communicate proactively about any internal delays. If a deadline is at risk due to circumstances within the studio\'s control, the client will be notified at least 72 hours in advance with a revised schedule.',
      'A project may be placed on hold at the client\'s request, but no fewer than 5 business days\' notice is required. Projects on hold for more than 30 days may be subject to a re-engagement fee to account for context-switching and schedule reallocation.',
    ],
  },
  {
    id: 'ip',
    heading: '06 // INTELLECTUAL_PROPERTY',
    body: [
      'Upon receipt of final payment in full, the client receives full ownership and exclusive rights to all agreed final deliverables (design files, source code, creative assets) specific to their project.',
      'The studio retains the right to display all completed work in its portfolio, case studies, and marketing materials unless the client has explicitly requested confidentiality in writing prior to project completion.',
      'Any third-party assets (stock imagery, typefaces, plugins, open-source libraries) used within the project remain subject to their respective licenses. The studio will document and communicate all such dependencies.',
    ],
  },
]

// ─── Section component ────────────────────────────────────────────────────────

function TermsSection({
  section,
}: {
  section: (typeof SECTIONS)[number]
}) {
  return (
    <div className="terms-section" id={`terms-${section.id}`}>
      <h2 className="terms-heading">
        <span className="portal-prompt">&gt;</span> {section.heading}
      </h2>
      <div className="terms-body">
        {section.body.map((para, i) => (
          <p key={i} className="terms-para">
            {para}
          </p>
        ))}
      </div>
    </div>
  )
}

// ─── Main TermsTab ────────────────────────────────────────────────────────────

export default function TermsTab() {
  return (
    <div className="terms-layout">
      {/* Document header */}
      <div className="terms-doc-header meetings-panel">
        <div className="meetings-win-chrome">
          <span className="portal-chrome-dot portal-dot-red" />
          <span className="portal-chrome-dot portal-dot-yellow" />
          <span className="portal-chrome-dot portal-dot-green" />
          <span className="meetings-win-title">PROJECT_TERMS.doc</span>
        </div>
        <div className="terms-doc-meta">
          <p className="portal-prompt-line">
            <span className="portal-prompt">&gt;</span>{' '}
            <span className="terms-doc-title">DZ PALM — PROJECT TERMS &amp; CONDITIONS</span>
          </p>
          <p className="portal-prompt-line portal-muted">
            <span className="portal-prompt">&gt;</span> LAST UPDATED: {LAST_UPDATED}
          </p>
          <p className="portal-prompt-line portal-muted" style={{ marginTop: '0.25rem' }}>
            <span className="portal-prompt">&gt;</span>{' '}
            Please review the following terms that govern your project engagement.
            Contact us via the Feedback tab if you have any questions.
          </p>
        </div>
      </div>

      {/* Terms sections */}
      <div className="terms-content">
        {SECTIONS.map(s => (
          <TermsSection key={s.id} section={s} />
        ))}
      </div>

      {/* Footer note */}
      <div className="terms-footer-note portal-prompt-line portal-muted">
        <span className="portal-prompt">&gt;</span>{' '}
        These terms are subject to review before finalisation. Wording may be updated prior to project start.
        <span className="portal-cursor">_</span>
      </div>
    </div>
  )
}
