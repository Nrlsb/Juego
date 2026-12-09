import { useEffect, useState } from 'react';
import { LogIn, LogOut, Save, UserCheck, UserPlus } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import {
  saveDisplayName,
  signInWithEmail,
  signOutUser,
  signUpWithEmail,
} from '../../lib/authClient';
import './AuthModal.css';

export function AuthModal({
  isOpen,
  onClose,
  user,
  displayName,
  onAuthUpdated,
}) {
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nick, setNick] = useState(displayName || '');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  useEffect(() => {
    setNick(displayName || '');
    setErrorMsg('');
    setInfoMsg('');
  }, [displayName, isOpen]);

  const handleSubmitAuth = async (event) => {
    event.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setBusy(true);
    try {
      if (mode === 'login') {
        const next = await signInWithEmail(email, password);
        onAuthUpdated?.(next);
        onClose();
      } else {
        const res = await signUpWithEmail(email, password, nick);
        if (res.needsEmailConfirmation) {
          setInfoMsg(
            'Cuenta creada. Revisá tu correo para confirmar la dirección antes de iniciar sesión.'
          );
        } else {
          onAuthUpdated?.({ user: res.user, displayName: res.displayName });
          onClose();
        }
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Error de autenticación.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveNick = async (event) => {
    event.preventDefault();
    if (!user) return;
    setErrorMsg('');
    setInfoMsg('');
    setBusy(true);
    try {
      const saved = await saveDisplayName(user.id, nick);
      onAuthUpdated?.({ user, displayName: saved });
      setInfoMsg('Apodo actualizado.');
    } catch (err) {
      setErrorMsg(err?.message || 'No se pudo actualizar el apodo.');
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    try {
      await signOutUser();
      onAuthUpdated?.({ user: null, displayName: '' });
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={user ? 'Tu cuenta en La Mesa' : 'Cuenta de jugador'}
    >
      {user ? (
        <div className="auth-modal__body">
          <div className="auth-modal__profile-card">
            <Badge variant="success">
              <UserCheck size={14} aria-hidden="true" />
              <span>Sesión activa</span>
            </Badge>
            <p className="auth-modal__email">{user.email}</p>
            <p className="auth-modal__hint">
              Tus carreras privadas de <strong>DT de Liga</strong> y tus{' '}
              <strong>salas guardadas</strong> quedan vinculadas a esta cuenta.
            </p>
          </div>

          <form className="auth-modal__form" onSubmit={handleSaveNick}>
            <label htmlFor="auth-profile-nick" className="auth-modal__label">
              Tu apodo en la mesa
            </label>
            <input
              id="auth-profile-nick"
              type="text"
              maxLength={20}
              className="auth-modal__input"
              value={nick}
              placeholder="Ej: Martín"
              onChange={(e) => setNick(e.target.value)}
            />
            {errorMsg && <div className="auth-modal__error">{errorMsg}</div>}
            {infoMsg && <div className="auth-modal__info">{infoMsg}</div>}

            <div className="auth-modal__actions">
              <Button type="submit" variant="primary" disabled={busy || !nick.trim()}>
                <Save size={16} />
                <span>Guardar apodo</span>
              </Button>
              <Button
                type="button"
                variant="danger"
                disabled={busy}
                onClick={handleSignOut}
              >
                <LogOut size={16} />
                <span>Cerrar sesión</span>
              </Button>
            </div>
          </form>
        </div>
      ) : (
        <div className="auth-modal__body">
          <p className="auth-modal__hint">
            Opcional: iniciá sesión para guardar tus partidas privadas de{' '}
            <strong>DT de Liga</strong>, guardar salas online para otro día y
            recordar tu apodo.
          </p>

          <div className="auth-modal__tabs">
            <button
              type="button"
              className={`auth-modal__tab ${mode === 'login' ? 'is-active' : ''}`}
              onClick={() => {
                setMode('login');
                setErrorMsg('');
                setInfoMsg('');
              }}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              className={`auth-modal__tab ${mode === 'signup' ? 'is-active' : ''}`}
              onClick={() => {
                setMode('signup');
                setErrorMsg('');
                setInfoMsg('');
              }}
            >
              Crear cuenta
            </button>
          </div>

          <form className="auth-modal__form" onSubmit={handleSubmitAuth}>
            {mode === 'signup' && (
              <div className="auth-modal__field">
                <label htmlFor="auth-nick" className="auth-modal__label">
                  Apodo en la mesa
                </label>
                <input
                  id="auth-nick"
                  type="text"
                  maxLength={20}
                  className="auth-modal__input"
                  value={nick}
                  placeholder="Ej: Sofía"
                  onChange={(e) => setNick(e.target.value)}
                  required
                />
              </div>
            )}

            <div className="auth-modal__field">
              <label htmlFor="auth-email" className="auth-modal__label">
                Correo electrónico
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                className="auth-modal__input"
                value={email}
                placeholder="tu@correo.com"
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="auth-modal__field">
              <label htmlFor="auth-password" className="auth-modal__label">
                Contraseña (mín. 6 caracteres)
              </label>
              <input
                id="auth-password"
                type="password"
                minLength={6}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                className="auth-modal__input"
                value={password}
                placeholder="••••••"
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {errorMsg && <div className="auth-modal__error">{errorMsg}</div>}
            {infoMsg && <div className="auth-modal__info">{infoMsg}</div>}

            <Button type="submit" variant="primary" size="lg" fullWidth disabled={busy}>
              {mode === 'login' ? <LogIn size={17} /> : <UserPlus size={17} />}
              <span>
                {busy
                  ? 'Procesando...'
                  : mode === 'login'
                    ? 'Entrar'
                    : 'Crear mi cuenta'}
              </span>
            </Button>
          </form>
        </div>
      )}
    </Modal>
  );
}
