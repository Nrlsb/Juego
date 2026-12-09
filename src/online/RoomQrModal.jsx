import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy } from 'lucide-react';
import { Modal } from '../components/ui/Modal';
import { Button } from '../components/ui/Button';

export function RoomQrModal({ isOpen, onClose, roomCode }) {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const inviteUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}?sala=${roomCode}`
      : '';

  useEffect(() => {
    if (!isOpen || !inviteUrl) return;
    let active = true;
    QRCode.toDataURL(inviteUrl, {
      width: 260,
      margin: 2,
      color: {
        dark: '#183A30',
        light: '#FAF6EE',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [isOpen, inviteUrl]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignorar si clipboard está bloqueado
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Unirse a la sala ${roomCode}`}>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '1rem',
          textAlign: 'center',
        }}
      >
        <p style={{ margin: 0, color: 'var(--ink-secondary)', fontSize: '0.94rem' }}>
          Escaneá este código con la cámara de cualquier celular para entrar
          directo a la mesa.
        </p>

        {qrDataUrl ? (
          <img
            src={qrDataUrl}
            alt={`Código QR para entrar a la sala ${roomCode}`}
            width={240}
            height={240}
            style={{
              borderRadius: '16px',
              border: '3px solid var(--border-ink)',
              boxShadow: 'var(--shadow-token)',
            }}
          />
        ) : (
          <div style={{ padding: '2rem', color: 'var(--ink-secondary)' }}>
            Generando código QR...
          </div>
        )}

        <div
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '1.75rem',
            fontWeight: 700,
            letterSpacing: '0.18em',
            color: 'var(--bg-felt)',
          }}
        >
          {roomCode}
        </div>

        <Button variant="primary" size="md" onClick={handleCopy}>
          {copied ? <Check size={17} /> : <Copy size={17} />}
          <span>{copied ? '¡Link copiado!' : 'Copiar enlace de invitación'}</span>
        </Button>
      </div>
    </Modal>
  );
}
