import {
  Bot,
  Calendar,
  Clock,
  Dices,
  Play,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { Card, CardBody, CardFooter } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { OnlinePanel } from '../online/OnlinePanel';
import './HubHome.css';

export function HubHome({
  games,
  onSelectGame,
  initialRoomCode = '',
  defaultPlayerName = '',
  savedRooms = [],
  onlineError = '',
  isConnectingOnline = false,
  onCreateOnlineRoom,
  onJoinOnlineRoom,
  onRejoinSavedRoom,
}) {
  const playableGames = games.filter((g) => g.status === 'playable');
  const upcomingGames = games.filter((g) => g.status !== 'playable');

  return (
    <div className="hub-home">
      <section className="hub-hero" aria-label="Bienvenida al Salón La Mesa">
        <div>
          <div className="hub-hero__eyebrow">
            <Badge variant="gold">
              <Sparkles size={13} aria-hidden="true" />
              <span>Salón de juegos de mesa</span>
            </Badge>
          </div>
          <h1 className="hub-hero__title">
            Tu mesa lista para jugar de a dos o en grupo.
          </h1>
          <p className="hub-hero__desc">
            Elegí un juego, sumá a tus amigos en el mismo dispositivo con{' '}
            <strong>Pasa y juega</strong>, conectate por QR en salas online o probá el{' '}
            <strong>Reto Diario</strong> de fútbol.
          </p>
        </div>

        <div className="hub-hero__highlights">
          <div className="hub-highlight-tile">
            <div className="hub-highlight-tile__icon" aria-hidden="true">
              <ShieldCheck size={18} />
            </div>
            <div>
              <h3>Modo Pasa y Juega</h3>
              <p>Pantallas de privacidad automáticas entre turnos para que nadie espíe.</p>
            </div>
          </div>

          <div className="hub-highlight-tile">
            <div className="hub-highlight-tile__icon" aria-hidden="true">
              <Bot size={18} />
            </div>
            <div>
              <h3>Bots listos en español</h3>
              <p>Jugá solo o completá la mesa con Bots en 3 niveles de dificultad.</p>
            </div>
          </div>

          <div className="hub-highlight-tile">
            <div className="hub-highlight-tile__icon" aria-hidden="true">
              <Dices size={18} />
            </div>
            <div>
              <h3>Catálogo modular</h3>
              <p>7 juegos completos listos para jugar local u online con Supabase.</p>
            </div>
          </div>
        </div>
      </section>

      <div className="hub-daily-banner">
        <div>
          <Badge variant="gold">
            <Calendar size={13} aria-hidden="true" />
            <span>Desafío del Día · Ranking Global</span>
          </Badge>
          <h2 className="hub-daily-banner__title">Futbolista del Día</h2>
          <p className="hub-daily-banner__sub">
            Descubrí al jugador secreto de hoy entre 13 ligas reales en 6 intentos y
            compartí tus resultados por WhatsApp.
          </p>
        </div>
        <Button
          variant="primary"
          size="lg"
          onClick={() => onSelectGame('adivina-futbolista')}
        >
          <Play size={18} />
          <span>Jugar Reto Diario</span>
        </Button>
      </div>

      <OnlinePanel
        initialRoomCode={initialRoomCode}
        defaultPlayerName={defaultPlayerName}
        savedRooms={savedRooms}
        errorMessage={onlineError}
        isBusy={isConnectingOnline}
        onCreateRoom={onCreateOnlineRoom}
        onJoinRoom={onJoinOnlineRoom}
        onRejoinSavedRoom={onRejoinSavedRoom}
      />

      <section aria-labelledby="hub-playable-heading">
        <div className="hub-section__header">
          <h2 id="hub-playable-heading" className="hub-section__title">
            Disponibles en la mesa
          </h2>
          <span className="hub-section__caption">
            {playableGames.length}{' '}
            {playableGames.length === 1 ? 'juego listo' : 'juegos listos'}
          </span>
        </div>

        <div className="hub-games-grid">
          {playableGames.map((game) => (
            <Card key={game.id} className="hub-game-card">
              <CardBody>
                <div className="hub-game-card__top">
                  <Badge variant="success">{game.tag}</Badge>
                  {game.supportsBots && <Badge variant="gold">Con Bots IA</Badge>}
                </div>

                <h3 className="hub-game-card__title">{game.title}</h3>
                <p className="hub-game-card__subtitle">{game.subtitle}</p>

                <div className="hub-game-card__meta">
                  <span className="hub-meta-pill">
                    <Users size={15} aria-hidden="true" />
                    <span>{game.players}</span>
                  </span>
                  <span className="hub-meta-pill">
                    <Clock size={15} aria-hidden="true" />
                    <span>{game.duration}</span>
                  </span>
                </div>
              </CardBody>
              <CardFooter className="hub-game-card__footer">
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  onClick={() => onSelectGame(game.id)}
                >
                  <Play size={19} />
                  <span>Abrir {game.title}</span>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      </section>

      {upcomingGames.length > 0 && (
        <section aria-labelledby="hub-upcoming-heading">
          <div className="hub-section__header">
            <h2 id="hub-upcoming-heading" className="hub-section__title">
              Estantería · Próximos juegos
            </h2>
            <span className="hub-section__caption">
              Listos para incorporar en próximas etapas
            </span>
          </div>

          <div className="hub-games-grid">
            {upcomingGames.map((game) => (
              <Card
                key={game.id}
                variant="subtle"
                className="hub-game-card hub-game-card--soon"
              >
                <CardBody>
                  <div className="hub-game-card__top">
                    <Badge variant="default">{game.tag}</Badge>
                    {game.supportsBots && <Badge variant="felt">Incluirá Bots</Badge>}
                  </div>

                  <h3 className="hub-game-card__title">{game.title}</h3>
                  <p className="hub-game-card__subtitle">{game.subtitle}</p>

                  <div className="hub-game-card__meta">
                    <span className="hub-meta-pill">
                      <Users size={15} aria-hidden="true" />
                      <span>{game.players}</span>
                    </span>
                    <span className="hub-meta-pill">
                      <Clock size={15} aria-hidden="true" />
                      <span>{game.duration}</span>
                    </span>
                  </div>
                </CardBody>
                <CardFooter className="hub-game-card__footer">
                  <Button variant="secondary" size="md" fullWidth disabled>
                    Próximamente disponible
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
