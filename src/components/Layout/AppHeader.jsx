import { ArrowLeft, HelpCircle, Volume2, VolumeX } from 'lucide-react';
import './AppHeader.css';

export function AppHeader({
  activeGame,
  onBackToHub,
  onOpenRules,
  isMuted,
  onToggleMute,
}) {
  return (
    <header className="app-header">
      <div className="app-header__inner">
        <div className="app-header__brand-group">
          <button
            type="button"
            className="app-header__brand"
            onClick={activeGame ? onBackToHub : undefined}
            aria-label={activeGame ? 'Volver al Salón La Mesa' : 'La Mesa — Salón de Juegos'}
          >
            <span className="app-header__logo" aria-hidden="true">
              M
            </span>
            <span className="app-header__titles">
              <span className="app-header__name">
                {activeGame ? activeGame.title : 'La Mesa'}
              </span>
              <span className="app-header__tagline">
                {activeGame
                  ? 'Salón de Juegos · En partida'
                  : 'Salón de juegos de mesa y party'}
              </span>
            </span>
          </button>
        </div>

        <nav className="app-header__actions" aria-label="Acciones del salón">
          {activeGame && (
            <button
              type="button"
              className="app-header__icon-btn"
              onClick={onBackToHub}
              aria-label="Volver al Salón"
            >
              <ArrowLeft size={18} />
              <span className="app-header__btn-label">Volver al Salón</span>
            </button>
          )}

          {activeGame && (
            <button
              type="button"
              className="app-header__icon-btn"
              onClick={onOpenRules}
              aria-label="Cómo jugar"
            >
              <HelpCircle size={18} />
              <span className="app-header__btn-label">Cómo jugar</span>
            </button>
          )}

          <button
            type="button"
            className="app-header__icon-btn"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Activar sonidos' : 'Silenciar sonidos'}
            aria-pressed={isMuted}
          >
            {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            <span className="app-header__btn-label">
              {isMuted ? 'Silencio' : 'Sonido'}
            </span>
          </button>
        </nav>
      </div>
    </header>
  );
}
