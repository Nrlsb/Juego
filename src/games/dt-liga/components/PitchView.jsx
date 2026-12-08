import { AlertTriangle } from 'lucide-react';
import {
  FORMATIONS,
  POS_LABELS,
  ROLE_META,
  getRoleSlotCompatibility,
} from '../engine/constants.js';
import { getEffectiveSlotOvr } from '../engine/squadBuilder.js';

export function PitchView({ club, selectedPlayerId, onSelectPlayer }) {
  const formation = FORMATIONS[club.tactics?.formation] || FORMATIONS['4-3-3'];
  const playerMap = new Map(club.players.map((p) => [p.id, p]));
  const starters = club.lineup?.starters || [];

  return (
    <div className="dt-pitch" role="region" aria-label={`Cancha táctica ${formation.id}`}>
      <div className="dt-pitch__markings" aria-hidden="true">
        <div className="dt-pitch__half-line" />
        <div className="dt-pitch__center-circle" />
        <div className="dt-pitch__box dt-pitch__box--top" />
        <div className="dt-pitch__box dt-pitch__box--bottom" />
      </div>

      {formation.slots.map((slot, idx) => {
        const player = playerMap.get(starters[idx]);
        if (!player) return null;

        const compat = getRoleSlotCompatibility(player.role, player.pos, slot.role, slot.pos);
        const outOfPosition = compat < 0.85;
        const unavailable = player.suspendedRounds > 0 || player.injuredRounds > 0;
        const effOvr = Math.round(getEffectiveSlotOvr(player, slot.pos, slot.role));
        const isSelected = selectedPlayerId === player.id;
        const lastName = player.name.split(' ').slice(-1)[0];
        const naturalRole = player.role || POS_LABELS[player.pos];
        const roleLabel = ROLE_META[naturalRole]?.label || naturalRole;

        return (
          <button
            key={`${slot.role}-${idx}`}
            type="button"
            className={`dt-pitch__node ${isSelected ? 'is-selected' : ''} ${
              unavailable ? 'is-unavailable' : outOfPosition ? 'is-oob' : ''
            }`}
            style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
            onClick={() => onSelectPlayer(player.id, idx, 'starter')}
            title={`${player.name} (${naturalRole} · ${roleLabel}) en ${slot.role} · OVR ${player.ovr} · Energía ${player.stamina}%`}
          >
            <div className="dt-pitch__badge">
              <span className="dt-pitch__ovr">{effOvr}</span>
              <span className="dt-pitch__role">{slot.role}</span>
            </div>
            <span className="dt-pitch__name">{lastName}</span>
            <div className="dt-pitch__stam-row">
              <div className="dt-pitch__stam-track">
                <div
                  className={`dt-pitch__stam-fill ${
                    player.stamina < 60 ? 'is-low' : player.stamina < 80 ? 'is-mid' : ''
                  }`}
                  style={{ width: `${player.stamina}%` }}
                />
              </div>
              <span className="dt-pitch__stam-pct mono-num">{player.stamina}%</span>
            </div>
            {(unavailable || outOfPosition) && (
              <span className="dt-pitch__warn" aria-label="Alerta de alineación">
                <AlertTriangle size={11} />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
