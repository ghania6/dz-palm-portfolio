'use client';

import React, { useEffect, useRef, useState } from 'react';

interface ClientPortalModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ClientPortalModal({ isOpen, onClose }: ClientPortalModalProps) {
  const [code, setCode] = useState('');
  const [terminalMsg, setTerminalMsg] = useState('');
  const [msgColor, setMsgColor] = useState('');
  const [loading, setLoading] = useState(false);
  const [isError, setIsError] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const dotIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      setTimeout(() => inputRef.current?.focus(), 150);
    } else {
      document.body.style.overflow = '';
      setCode('');
      setTerminalMsg('');
      setMsgColor('');
      setIsError(false);
      setLoading(false);
      if (dotIntervalRef.current) clearInterval(dotIntervalRef.current);
    }

    return () => {
      document.body.style.overflow = '';
      if (dotIntervalRef.current) clearInterval(dotIntervalRef.current);
    };
  }, [isOpen]);

  // Handle URL login parameter checking on load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('login') === 'required') {
      // Auto-open modal
      onClose(); // In React architecture, we will let parent handle opening
      // Let's trigger a custom event or let the page handle it.
      // We can also dispatch a custom event or check window level.
      (window as any).triggerPortalOpen?.();

      const cleanUrl = window.location.pathname;
      window.history.replaceState({}, document.title, cleanUrl);
    }
  }, [onClose]);

  // Formatting input: XXXX-XXXX
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value.toUpperCase();
    val = val.replace(/[^A-Z0-9]/g, ''); // strip non-alphanumeric

    if (val.length > 4) {
      val = val.substring(0, 4) + '-' + val.substring(4, 8);
    }

    setCode(val);
  };

  const handleAuthError = () => {
    setMsgColor('#ff5f57');
    setTerminalMsg('> ERROR: ACCESS_CODE_INVALID');
    setIsError(true);
    if (navigator.vibrate) navigator.vibrate(200);
    setCode('');
    inputRef.current?.focus();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code) return;

    setIsError(false);
    setTerminalMsg('');
    setLoading(true);

    // Verifying text animation
    let dots = 0;
    setMsgColor('rgba(255, 255, 255, 0.6)');
    setTerminalMsg('> VERIFYING');
    
    if (dotIntervalRef.current) clearInterval(dotIntervalRef.current);
    dotIntervalRef.current = setInterval(() => {
      dots = (dots + 1) % 4;
      setTerminalMsg('> VERIFYING' + '.'.repeat(dots));
    }, 300);

    try {
      const res = await fetch('/api/portal/auth', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ code }),
      });

      const data = await res.json();

      setLoading(false);
      if (dotIntervalRef.current) clearInterval(dotIntervalRef.current);

      if (res.ok && data.success) {
        setMsgColor('#28c840');
        setTerminalMsg('> ACCESS_GRANTED');
        setTimeout(() => {
          window.location.href = data.redirect || '/portal';
        }, 800);
      } else {
        handleAuthError();
      }
    } catch (err) {
      setLoading(false);
      if (dotIntervalRef.current) clearInterval(dotIntervalRef.current);
      handleAuthError();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      id="clientPortalModal"
      className="portal-modal-overlay active"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="ide-card portal-modal-card">
        <div className="ide-topbar">
          <span className="ide-dot dot-red" style={{ cursor: 'pointer' }} onClick={onClose}></span>
          <span className="ide-dot dot-yellow"></span>
          <span className="ide-dot dot-green"></span>
          <span className="ide-filename">CLIENT_AUTH.sys</span>
          <span className="ide-system-light">
            <span className="pulsating-dot"></span>
          </span>
        </div>
        <div className="ide-body" style={{ padding: '30px 24px', position: 'relative', fontFamily: 'var(--font-mono), monospace' }}>
          <div className="ide-scan-line"></div>
          <div className="scan-texture"></div>

          <form id="portalAuthForm" style={{ display: 'flex', flexDirection: 'column', gap: '20px', margin: 0 }} onSubmit={handleSubmit}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label htmlFor="portalAccessCode" style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.85rem', letterSpacing: '1px' }}>
                &gt; ENTER ACCESS CODE_
              </label>
              <input
                ref={inputRef}
                type="text"
                id="portalAccessCode"
                placeholder="XXXX-XXXX"
                required
                autoComplete="off"
                spellCheck="false"
                maxLength={9}
                value={code}
                onChange={handleInputChange}
                disabled={loading}
                className={isError ? 'portal-input-error' : ''}
                style={{
                  background: 'rgba(0,0,0,0.5)',
                  border: '1px solid rgba(255, 69, 0, 0.3)',
                  padding: '12px 16px',
                  color: '#fff',
                  fontFamily: 'var(--font-mono), monospace',
                  fontSize: '1.2rem',
                  letterSpacing: '2px',
                  textTransform: 'uppercase',
                  textAlign: 'center',
                  borderRadius: '4px',
                  outline: 'none',
                  transition: 'border-color 0.3s, box-shadow 0.3s',
                  boxSizing: 'border-box',
                  width: '100%',
                }}
              />
            </div>

            <button
              type="submit"
              id="portalSubmitBtn"
              className="cta-brutalist"
              disabled={loading}
              style={{
                background: 'white',
                color: 'black',
                border: '2px solid white',
                padding: '12px',
                fontFamily: 'var(--font-mono), monospace',
                fontWeight: 'bold',
                cursor: 'pointer',
                textAlign: 'center',
                width: '100%',
                transition: 'background 0.3s, color 0.3s',
              }}
            >
              [ VERIFY → ]
            </button>

            {/* Terminal message output */}
            <div
              id="portalTerminalMsg"
              style={{
                minHeight: '24px',
                fontSize: '0.9rem',
                fontFamily: 'var(--font-mono), monospace',
                letterSpacing: '1px',
                marginTop: '4px',
                color: msgColor,
              }}
            >
              {terminalMsg}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
