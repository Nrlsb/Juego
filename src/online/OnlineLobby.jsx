import { useEffect, useState } from 'react';
import { Check, Copy, Crown, LogOut, Play, QrCode, User } from 'lucide-react';
import {
  Card,
  CardBody,
  CardHeader,
  CardSubtitle,
  CardTitle,
} from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { CountryFlag } from '../games/dt-liga/components/ClubCrest';
import { loadFutbolIndex } from '../games/dt-liga/data/leagueLoader';
import { RoomQrModal } from './RoomQrModal';
import './OnlineLobby.css';

const ONLINE_GAMES = [
  { id: 'tutti-frutti', title: 'Tutti Frutti', players: '2–6 jug.', min: 2, max: 6 },
  { id: 'quien-soy', title: '¿Quién Soy?', players: '2–8 jug.', min: 2, max: 8 },
  { id: 'el-impostor', title: 'El Impostor', players: '3–10 jug.', min: 3, max: 10 },
  { id: 'adivina-pelicula', title: 'Películas y Series', players: '2–8 jug.', min: 2, max: 8 },
  { id: 'adivina-futbolista', title: 'Adiviná el Futbolista', players: '2–8 jug.', min: 2, max: 8 },
  { id: 'monopoly', title: 'Monopoly', players: '2–4 jug.', min: 2, max: 4 },
  { id: 'dt-liga', title: 'DT de Liga', players: '2–8 jug.', min: 2, max: 8 },
];

const FALLBACK_DT_COUNTRIES = [
  { code: 'arg', name: 'Argentina', flag: '🇦🇷' },
  { code: 'bra', name: 'Brasil', flag: '🇧🇷' },
  { code: 'mex', name: 'México', flag: '🇲🇽' },
  { code: 'col', name: 'Colombia', flag: '🇨🇴' },
  { code: 'chi', name: 'Chile', flag: '🇨🇱' },
  { code: 'usa', name: 'EE. UU.', flag: '🇺🇸' },
  { code: 'eng', name: 'Inglaterra', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿' },
  { code: 'esp', name: 'España', flag: '🇪🇸' },
  { code: 'ita', name: 'Italia', flag: '🇮🇹' },
  { code: 'ger', name: 'Alemania', flag: '🇩🇪' },
  { code: 'fra', name: 'Francia', flag: '🇫🇷' },
  { code: 'ned', name: 'Países Bajos', flag: '🇳🇱' },
  { code: 'sco', name: 'Escocia', flag: '🏴󠁧󠁢󠁳󠁣󠁴󠁿' },
];

export function OnlineLobby({
  room,
  myPlayerId,
  onlinePlayerIds = [],
  notice,
  onUpdateConfig,
  onStartGame,
  onLeaveRoom,
}) {
  const [copied, setCopied] = useState(false);
  const [isQrOpen, setIsQrOpen] = useState(false);
  const [dtCountries, setDtCountries] = useState(FALLBACK_DT_COUNTRIES);
  const isHost = room.hostId === myPlayerId;

  useEffect(() => {
    loadFutbolIndex()
      .then((idx) => {
        if (idx?.countries?.length) setDtCountries(idx.countries);
      })
      .catch(() => {});
  }, []);
  const activeGameMeta =
    ONLINE_GAMES.find((g) => g.id === room.gameId) || ONLINE_GAMES[0];
  const currentConfig = room.configs?.[room.gameId] || {};
  const minPlayers = activeGameMeta.min || 2;

  const canStart =
    isHost &&
    room.players.length >= minPlayers &&
    room.players.length <= activeGameMeta.max;

  const handleCopyInvite = async () => {
    const url = `${window.location.origin}${window.location.pathname}?sala=${room.code}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback silencioso si el navegador restringe clipboard
    }
  };

  return (
    <div className="online-lobby">
      <Card variant="felt" className="online-lobby__hero">
        <div className="online-lobby__code-box">
          <Badge variant="gold">Sala online abierta</Badge>
          <div className="online-lobby__code" aria-label={`Código de sala ${room.code}`}>
            {room.code}
          </div>
          <p style={{ color: 'var(--ink-on-dark-muted)' }}>
            Compartí este código o el enlace para que tus amigos entren desde sus
            dispositivos.
          </p>
        </div>

        <div className="online-lobby__share">
          <Button variant="gold" size="md" onClick={() => setIsQrOpen(true)}>
            <QrCode size={17} />
            <span>Código QR</span>
          </Button>
          <Button variant="secondary" size="md" onClick={handleCopyInvite}>
            {copied ? <Check size={17} /> : <Copy size={17} />}
            <span>{copied ? '¡Link copiado!' : 'Copiar link'}</span>
          </Button>
          <Button variant="danger" size="md" onClick={onLeaveRoom}>
            <LogOut size={17} />
            <span>Salir</span>
          </Button>
        </div>
      </Card>

      <RoomQrModal
        isOpen={isQrOpen}
        onClose={() => setIsQrOpen(false)}
        roomCode={room.code}
      />

      {notice && (
        <div className="online-panel__error" role="status">
          {notice}
        </div>
      )}

      <div className="online-lobby__grid">
        <Card>
          <CardHeader>
            <div className="online-lobby__head">
              <div>
                <CardTitle>Conectados</CardTitle>
                <CardSubtitle>
                  Mínimo {minPlayers} jugadores · Máximo {activeGameMeta.max} para{' '}
                  {activeGameMeta.title}
                </CardSubtitle>
              </div>
              <Badge variant="felt">
                {room.players.length}/{activeGameMeta.max}
              </Badge>
            </div>
          </CardHeader>
          <CardBody>
            <ul className="online-lobby__players" role="list">
              {room.players.map((p) => {
                const isLive =
                  p.id === myPlayerId || onlinePlayerIds.includes(p.id);
                return (
                  <li key={p.id} className="online-lobby__player">
                    <span className="online-lobby__player-left">
                      <span
                        className={`online-presence-dot ${isLive ? 'is-online' : ''}`}
                        title={isLive ? 'Conectado ahora' : 'Desconectado o en pausa'}
                        aria-label={isLive ? 'Conectado' : 'Sin conexión activa'}
                      />
                      {p.isHost ? (
                        <Crown size={17} aria-hidden="true" />
                      ) : (
                        <User size={17} aria-hidden="true" />
                      )}
                      <span>{p.name}</span>
                    </span>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      {p.isHost && <Badge variant="gold">Anfitrión</Badge>}
                      {p.id === myPlayerId && <Badge variant="success">Vos</Badge>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Elegir juego de la sala</CardTitle>
            <CardSubtitle>
              {isHost
                ? 'Como anfitrión elegís el juego y cuándo empezar.'
                : 'Esperando a que el anfitrión elija el juego y comience la partida.'}
            </CardSubtitle>
          </CardHeader>
          <CardBody>
            <div className="online-lobby__games">
              {ONLINE_GAMES.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  disabled={!isHost}
                  className={`online-lobby__game-btn ${
                    room.gameId === g.id ? 'is-active' : ''
                  }`}
                  onClick={() => onUpdateConfig({ gameId: g.id })}
                >
                  <span className="online-lobby__game-title">{g.title}</span>
                  <span className="online-lobby__game-meta">{g.players}</span>
                </button>
              ))}
            </div>

            {room.gameId === 'tutti-frutti' && (
              <div className="online-lobby__options">
                <div className="online-lobby__opt-group">
                  <span className="online-lobby__opt-label">Rondas</span>
                  <div className="online-lobby__pills">
                    {[3, 5, 8].map((r) => (
                      <button
                        key={r}
                        type="button"
                        disabled={!isHost}
                        className={`online-lobby__pill ${
                          currentConfig.rounds === r ? 'is-active' : ''
                        }`}
                        onClick={() =>
                          onUpdateConfig({ configPatch: { rounds: r } })
                        }
                      >
                        {r} rondas
                      </button>
                    ))}
                  </div>
                </div>

                <div className="online-lobby__opt-group">
                  <span className="online-lobby__opt-label">Tiempo por ronda</span>
                  <div className="online-lobby__pills">
                    {[45, 60, 90].map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        disabled={!isHost}
                        className={`online-lobby__pill ${
                          currentConfig.turnSeconds === sec ? 'is-active' : ''
                        }`}
                        onClick={() =>
                          onUpdateConfig({ configPatch: { turnSeconds: sec } })
                        }
                      >
                        {sec}s
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {room.gameId === 'quien-soy' && (
              <div className="online-lobby__options">
                <div className="online-lobby__opt-group">
                  <span className="online-lobby__opt-label">Vueltas por jugador</span>
                  <div className="online-lobby__pills">
                    {[1, 2].map((r) => (
                      <button
                        key={r}
                        type="button"
                        disabled={!isHost}
                        className={`online-lobby__pill ${
                          currentConfig.roundsPerPlayer === r ? 'is-active' : ''
                        }`}
                        onClick={() =>
                          onUpdateConfig({ configPatch: { roundsPerPlayer: r } })
                        }
                      >
                        {r} {r === 1 ? 'vuelta' : 'vueltas'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {room.gameId === 'adivina-pelicula' && (
              <div className="online-lobby__options">
                <div className="online-lobby__opt-group">
                  <span className="online-lobby__opt-label">Contenido</span>
                  <div className="online-lobby__pills">
                    {[
                      { v: 'all', l: 'Películas y Series' },
                      { v: 'movie', l: 'Solo Películas' },
                      { v: 'series', l: 'Solo Series' },
                    ].map((opt) => (
                      <button
                        key={opt.v}
                        type="button"
                        disabled={!isHost}
                        className={`online-lobby__pill ${
                          (currentConfig.mediaType || 'all') === opt.v
                            ? 'is-active'
                            : ''
                        }`}
                        onClick={() =>
                          onUpdateConfig({ configPatch: { mediaType: opt.v } })
                        }
                      >
                        {opt.l}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="online-lobby__opt-group">
                  <span className="online-lobby__opt-label">Cantidad de rondas</span>
                  <div className="online-lobby__pills">
                    {[5, 8, 10].map((r) => (
                      <button
                        key={r}
                        type="button"
                        disabled={!isHost}
                        className={`online-lobby__pill ${
                          currentConfig.rounds === r ? 'is-active' : ''
                        }`}
                        onClick={() =>
                          onUpdateConfig({ configPatch: { rounds: r } })
                        }
                      >
                        {r} títulos
                      </button>
                    ))}
                  </div>
                </div>

                <div className="online-lobby__opt-group">
                  <span className="online-lobby__opt-label">Modo de respuesta</span>
                  <div className="online-lobby__pills">
                    {[
                      { v: 'text', l: 'Escribir título' },
                      { v: 'choices', l: '4 Opciones' },
                    ].map((opt) => (
                      <button
                        key={opt.v}
                        type="button"
                        disabled={!isHost}
                        className={`online-lobby__pill ${
                          currentConfig.answerMode === opt.v ? 'is-active' : ''
                        }`}
                        onClick={() =>
                          onUpdateConfig({ configPatch: { answerMode: opt.v } })
                        }
                      >
                        {opt.l}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="online-lobby__opt-group">
                  <span className="online-lobby__opt-label">Época</span>
                  <div className="online-lobby__pills">
                    {[
                      { v: 'all', l: 'Todas' },
                      { v: 'recent', l: 'Actuales (2020+)' },
                      { v: 'classic', l: 'Clásicas' },
                    ].map((opt) => (
                      <button
                        key={opt.v}
                        type="button"
                        disabled={!isHost}
                        className={`online-lobby__pill ${
                          (currentConfig.era || 'all') === opt.v ? 'is-active' : ''
                        }`}
                        onClick={() =>
                          onUpdateConfig({ configPatch: { era: opt.v } })
                        }
                      >
                        {opt.l}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {room.gameId === 'monopoly' && (
              <div className="online-lobby__options">
                <div className="online-lobby__opt-group">
                  <span className="online-lobby__opt-label">Dinero inicial</span>
                  <div className="online-lobby__pills">
                    {[1200, 1500].map((m) => (
                      <button
                        key={m}
                        type="button"
                        disabled={!isHost}
                        className={`online-lobby__pill ${
                          currentConfig.startingMoney === m ? 'is-active' : ''
                        }`}
                        onClick={() =>
                          onUpdateConfig({ configPatch: { startingMoney: m } })
                        }
                      >
                        ${m}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="online-lobby__opt-group">
                  <span className="online-lobby__opt-label">Duración</span>
                  <div className="online-lobby__pills">
                    {[
                      { v: 15, l: '15 vueltas' },
                      { v: 20, l: '20 vueltas' },
                      { v: 0, l: 'Hasta bancarrota' },
                    ].map((opt) => (
                      <button
                        key={opt.v}
                        type="button"
                        disabled={!isHost}
                        className={`online-lobby__pill ${
                          currentConfig.maxRounds === opt.v ? 'is-active' : ''
                        }`}
                        onClick={() =>
                          onUpdateConfig({ configPatch: { maxRounds: opt.v } })
                        }
                      >
                        {opt.l}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {room.gameId === 'dt-liga' && (
              <div className="online-lobby__options">
                <div className="online-lobby__opt-group">
                  <span className="online-lobby__opt-label">País</span>
                  <div className="online-lobby__pills">
                    {dtCountries.map((c) => (
                      <button
                        key={c.code}
                        type="button"
                        disabled={!isHost}
                        className={`online-lobby__pill ${
                          (currentConfig.countryCode || 'arg') === c.code
                            ? 'is-active'
                            : ''
                        }`}
                        onClick={() =>
                          onUpdateConfig({ configPatch: { countryCode: c.code } })
                        }
                      >
                        <CountryFlag code={c.code} flag={c.flag} size={16} />{' '}
                        <span>{c.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="online-lobby__opt-group">
                  <span className="online-lobby__opt-label">División</span>
                  <div className="online-lobby__pills">
                    {[
                      { v: 1, l: '1ª División' },
                      { v: 2, l: '2ª División' },
                    ].map((opt) => (
                      <button
                        key={opt.v}
                        type="button"
                        disabled={!isHost}
                        className={`online-lobby__pill ${
                          (currentConfig.tier || 1) === opt.v ? 'is-active' : ''
                        }`}
                        onClick={() =>
                          onUpdateConfig({ configPatch: { tier: opt.v } })
                        }
                      >
                        {opt.l}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="online-lobby__opt-group">
                  <span className="online-lobby__opt-label">Formato</span>
                  <div className="online-lobby__pills">
                    {[
                      { v: true, l: 'Ida y Vuelta' },
                      { v: false, l: 'Solo Ida (Rápida)' },
                    ].map((opt) => (
                      <button
                        key={String(opt.v)}
                        type="button"
                        disabled={!isHost}
                        className={`online-lobby__pill ${
                          (currentConfig.doubleLeg ?? true) === opt.v
                            ? 'is-active'
                            : ''
                        }`}
                        onClick={() =>
                          onUpdateConfig({ configPatch: { doubleLeg: opt.v } })
                        }
                      >
                        {opt.l}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {room.gameId === 'el-impostor' && (
              <div className="online-lobby__options">
                <div className="online-lobby__opt-group">
                  <span className="online-lobby__opt-label">Impostores</span>
                  <div className="online-lobby__pills">
                    {[1, 2].map((count) => (
                      <button
                        key={count}
                        type="button"
                        disabled={!isHost}
                        className={`online-lobby__pill ${
                          (currentConfig.impostorsCount || 1) === count
                            ? 'is-active'
                            : ''
                        }`}
                        onClick={() =>
                          onUpdateConfig({ configPatch: { impostorsCount: count } })
                        }
                      >
                        {count} {count === 1 ? 'impostor' : 'impostores'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="online-lobby__opt-group">
                  <span className="online-lobby__opt-label">Pista de categoría al impostor</span>
                  <div className="online-lobby__pills">
                    {[
                      { v: true, l: 'Sí, mostrar categoría' },
                      { v: false, l: 'No (modo difícil)' },
                    ].map((opt) => (
                      <button
                        key={String(opt.v)}
                        type="button"
                        disabled={!isHost}
                        className={`online-lobby__pill ${
                          (currentConfig.showCategoryToImpostor ?? true) === opt.v
                            ? 'is-active'
                            : ''
                        }`}
                        onClick={() =>
                          onUpdateConfig({
                            configPatch: { showCategoryToImpostor: opt.v },
                          })
                        }
                      >
                        {opt.l}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {room.gameId === 'adivina-futbolista' && (
              <div className="online-lobby__options">
                <div className="online-lobby__opt-group">
                  <span className="online-lobby__opt-label">Rondas</span>
                  <div className="online-lobby__pills">
                    {[3, 5, 8].map((r) => (
                      <button
                        key={r}
                        type="button"
                        disabled={!isHost}
                        className={`online-lobby__pill ${
                          (currentConfig.rounds || 5) === r ? 'is-active' : ''
                        }`}
                        onClick={() =>
                          onUpdateConfig({ configPatch: { rounds: r } })
                        }
                      >
                        {r} futbolistas
                      </button>
                    ))}
                  </div>
                </div>

                <div className="online-lobby__opt-group">
                  <span className="online-lobby__opt-label">Región de ligas</span>
                  <div className="online-lobby__pills">
                    {[
                      { v: 'all', l: 'Todas (13 países)' },
                      { v: 'america', l: 'América' },
                      { v: 'europe', l: 'Europa' },
                    ].map((opt) => (
                      <button
                        key={opt.v}
                        type="button"
                        disabled={!isHost}
                        className={`online-lobby__pill ${
                          (currentConfig.region || 'all') === opt.v
                            ? 'is-active'
                            : ''
                        }`}
                        onClick={() =>
                          onUpdateConfig({ configPatch: { region: opt.v } })
                        }
                      >
                        {opt.l}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="online-lobby__footer">
              {room.players.length < minPlayers ? (
                <Badge variant="warn">
                  Esperando al menos {minPlayers} jugadores...
                </Badge>
              ) : room.players.length > activeGameMeta.max ? (
                <Badge variant="danger">
                  Demasiados jugadores para {activeGameMeta.title} (máx.{' '}
                  {activeGameMeta.max})
                </Badge>
              ) : (
                <Badge variant="success">Sala lista para empezar</Badge>
              )}

              {isHost && (
                <Button
                  variant="primary"
                  size="lg"
                  disabled={!canStart}
                  onClick={onStartGame}
                >
                  <Play size={19} />
                  <span>Empezar {activeGameMeta.title}</span>
                </Button>
              )}
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
