import { useEffect, useRef, useState } from 'react';
import { Bot, KeyRound, Lock, User } from 'lucide-react';
import { Card, CardBody, CardHeader, CardTitle } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { BOARD_SPACES, COLOR_GROUPS } from '../data/board';
import { calculateNetWorth } from '../engine/rules';
import { TokenArtwork } from './MonopolyArt';

export function PlayerSidebar({
  players,
  currentPlayerIndex,
  propertiesState,
  eventLog,
  onSelectSpace,
}) {
  const prevMoneyRef = useRef({});
  const [deltas, setDeltas] = useState({});

  useEffect(() => {
    const newDeltas = {};
    let hasChanges = false;

    players.forEach((p) => {
      const prev = prevMoneyRef.current[p.id];
      if (prev !== undefined && prev !== p.money) {
        newDeltas[p.id] = {
          diff: p.money - prev,
          key: `${p.id}-${Date.now()}-${p.money}`,
        };
        hasChanges = true;
      }
      prevMoneyRef.current[p.id] = p.money;
    });

    if (!hasChanges) return undefined;

    setDeltas((prev) => ({ ...prev, ...newDeltas }));
    const timerId = window.setTimeout(() => {
      setDeltas((prev) => {
        const next = { ...prev };
        Object.keys(newDeltas).forEach((id) => {
          if (next[id]?.key === newDeltas[id].key) {
            delete next[id];
          }
        });
        return next;
      });
    }, 1250);

    return () => window.clearTimeout(timerId);
  }, [players]);

  return (
    <aside className="mp-sidebar" aria-label="Estado de jugadores y eventos">
      <div className="mp-players-stack">
        {players.map((player, idx) => {
          const isActive = idx === currentPlayerIndex && !player.bankrupt;
          const netWorth = calculateNetWorth(player, propertiesState);
          const ownedSpaces = BOARD_SPACES.filter(
            (sp) => propertiesState[sp.id]?.ownerId === player.id
          );
          const moneyDelta = deltas[player.id];

          return (
            <Card
              key={player.id}
              className={[
                'mp-player-card',
                isActive ? 'is-active' : '',
                player.bankrupt ? 'is-bankrupt' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <CardBody className="mp-player-card__body">
                <div className="mp-player-card__top">
                  <div className="mp-player-card__id">
                    <span
                      className="mp-setup-token"
                      style={{ backgroundColor: player.token.color }}
                      aria-hidden="true"
                    >
                      <TokenArtwork tokenId={player.token.id} size={18} />
                    </span>
                    <div>
                      <div className="mp-player-card__name">
                        <span>{player.name}</span>
                        {player.type === 'bot' ? (
                          <Bot size={14} aria-label="Bot" />
                        ) : (
                          <User size={14} aria-label="Humano" />
                        )}
                      </div>
                      <span className="mp-player-card__worth mono-num">
                        Patrimonio: ${netWorth}
                      </span>
                    </div>
                  </div>

                  <div className="mp-money-wrap">
                    <div className="mp-player-card__money mono-num">
                      ${player.money}
                    </div>
                    {moneyDelta && (
                      <span
                        key={moneyDelta.key}
                        className={`mp-money-delta mono-num ${
                          moneyDelta.diff >= 0 ? 'is-gain' : 'is-loss'
                        }`}
                      >
                        {moneyDelta.diff >= 0
                          ? `+$${moneyDelta.diff}`
                          : `-$${Math.abs(moneyDelta.diff)}`}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mp-player-card__badges">
                  {isActive && <Badge variant="gold">En turno</Badge>}
                  {player.inJail && (
                    <Badge variant="danger">
                      <Lock size={12} aria-hidden="true" />
                      <span>Preso ({player.jailTurns}/3)</span>
                    </Badge>
                  )}
                  {(player.jailFreeCards || 0) > 0 && (
                    <Badge variant="success">
                      <KeyRound size={12} aria-hidden="true" />
                      <span>Pase cárcel ({player.jailFreeCards})</span>
                    </Badge>
                  )}
                  {player.bankrupt && <Badge variant="danger">Bancarrota</Badge>}
                </div>

                {ownedSpaces.length > 0 && (
                  <div className="mp-owned-chips">
                    {ownedSpaces.map((sp) => {
                      const prop = propertiesState[sp.id];
                      const color =
                        sp.type === 'street'
                          ? COLOR_GROUPS[sp.group]?.hex
                          : '#575146';
                      return (
                        <button
                          key={sp.id}
                          type="button"
                          className={`mp-owned-chip ${prop?.mortgaged ? 'is-mortgaged' : ''}`}
                          onClick={() => onSelectSpace(sp.id)}
                          title={`Ver ${sp.name}`}
                        >
                          <span
                            className="mp-owned-chip__dot"
                            style={{ backgroundColor: color }}
                            aria-hidden="true"
                          />
                          <span>{sp.shortName}</span>
                          {(prop?.houses || 0) > 0 && (
                            <span className="mono-num">
                              ({prop.houses === 5 ? 'H' : prop.houses})
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </CardBody>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle as="h3">Bitácora de la ciudad</CardTitle>
        </CardHeader>
        <CardBody>
          <ul className="mp-log-list" role="log" aria-live="polite">
            {eventLog.map((entry, idx) => (
              <li key={idx} className="mp-log-item">
                {entry}
              </li>
            ))}
          </ul>
        </CardBody>
      </Card>
    </aside>
  );
}
