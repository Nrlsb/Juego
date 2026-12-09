import { DollarSign, Repeat, ShieldAlert } from 'lucide-react';
import { Modal } from '../../../components/ui/Modal';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { POS_LABELS, ROLE_META } from '../engine/constants.js';

function getMoraleLabel(morale) {
  if (morale >= 85) return { text: 'Excelente', variant: 'success' };
  if (morale >= 68) return { text: 'Buena', variant: 'felt' };
  if (morale >= 50) return { text: 'Normal', variant: 'default' };
  return { text: 'Baja', variant: 'warn' };
}

export function PlayerDetailModal({
  isOpen,
  onClose,
  player,
  clubName = '',
  isOwnClub = false,
  marketOpen = false,
  onSellPlayer,
  onLoanOutPlayer,
  sellFee = 0,
  loanFee = 0,
}) {
  if (!player) {
    return <Modal isOpen={false} onClose={onClose} title="" />;
  }

  const roleCode = player.role || POS_LABELS[player.pos];
  const roleLabel = ROLE_META[roleCode]?.label || POS_LABELS[player.pos] || player.pos;
  const stats = player.stats || {};
  const sStats = player.seasonStats || {
    apps: 0,
    goals: 0,
    assists: 0,
    yellow: 0,
    red: 0,
    cleanSheets: 0,
    ratingSum: 0,
  };
  const avgRating =
    sStats.apps > 0 ? (sStats.ratingSum / Math.max(1, sStats.apps)).toFixed(1) : '-';
  const moraleInfo = getMoraleLabel(player.morale ?? 76);

  const attrRows = [
    { key: 'pac', label: 'Ritmo (RIT)', val: Number(stats.pac ?? player.ovr) },
    { key: 'sho', label: 'Tiro (TIR)', val: Number(stats.sho ?? player.ovr) },
    { key: 'pas', label: 'Pase (PAS)', val: Number(stats.pas ?? player.ovr) },
    { key: 'dri', label: 'Regate (REG)', val: Number(stats.dri ?? player.ovr) },
    { key: 'def', label: 'Defensa (DEF)', val: Number(stats.def ?? player.ovr) },
    { key: 'phy', label: 'Físico (FIS)', val: Number(stats.phy ?? player.ovr) },
  ];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={player.name}>
      <div className="dt-player-modal">
        <div className="dt-player-modal__head">
          <div className="dt-player-modal__badges">
            <Badge variant="felt">{roleCode} · {roleLabel}</Badge>
            <Badge variant="gold">OVR {player.ovr} / Pot {player.pot}</Badge>
            {player.isYouth && <Badge variant="success">Cantera</Badge>}
            {player.loanInfo?.isLoanIn && (
              <Badge variant="warn">A préstamo (de {player.loanInfo.originClubName})</Badge>
            )}
          </div>
          <p className="dt-muted">
            {clubName ? `${clubName} · ` : ''}
            {player.age} años · Nac: {player.nat || 'INT'} · Valor:{' '}
            <strong>€{(player.value || 0).toFixed(1)}M</strong> · Salario:{' '}
            <strong>€{((player.wage || 0.05) * 1000).toFixed(0)}k/mes</strong>
          </p>
        </div>

        {(player.injuredRounds > 0 || player.suspendedRounds > 0) && (
          <div className="dt-alert" style={{ marginBottom: '12px' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <ShieldAlert size={16} />
              {player.injuredRounds > 0
                ? `Lesionado (${player.injuredRounds} fecha${player.injuredRounds === 1 ? '' : 's'} restantes).`
                : `Suspendido (${player.suspendedRounds} fecha${player.suspendedRounds === 1 ? '' : 's'} restantes).`}
            </span>
          </div>
        )}

        <div className="dt-player-modal__state">
          <div>
            <span className="dt-label">Energía física</span>
            <strong className="mono-num">{Math.round(player.stamina ?? 100)}%</strong>
          </div>
          <div>
            <span className="dt-label">Moral</span>
            <Badge variant={moraleInfo.variant}>
              {moraleInfo.text} ({Math.round(player.morale ?? 76)}%)
            </Badge>
          </div>
          <div>
            <span className="dt-label">Acumulación amarillas</span>
            <strong className="mono-num">{player.yellowCards || 0} / 5</strong>
          </div>
        </div>

        <h4 className="dt-subhead">Atributos Técnicos y Físicos</h4>
        <div className="dt-attr-grid">
          {attrRows.map((row) => {
            const tierClass =
              row.val >= 80 ? 'is-high' : row.val >= 68 ? 'is-mid' : 'is-low';
            return (
              <div key={row.key} className="dt-attr-row">
                <div className="dt-attr-row__top">
                  <span>{row.label}</span>
                  <strong className="mono-num">{row.val}</strong>
                </div>
                <div className="dt-attr-bar">
                  <div
                    className={`dt-attr-fill ${tierClass}`}
                    style={{ width: `${Math.min(100, Math.max(15, row.val))}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <h4 className="dt-subhead">Rendimiento en Temporada</h4>
        <div className="dt-stat-chips">
          <div className="dt-stat-chip">
            <span>PJ</span>
            <strong>{sStats.apps}</strong>
          </div>
          <div className="dt-stat-chip">
            <span>Goles</span>
            <strong>{sStats.goals}</strong>
          </div>
          <div className="dt-stat-chip">
            <span>Asist.</span>
            <strong>{sStats.assists}</strong>
          </div>
          <div className="dt-stat-chip">
            <span>Nota Media</span>
            <strong>{avgRating}</strong>
          </div>
          <div className="dt-stat-chip">
            <span>Tarjetas</span>
            <strong>
              {sStats.yellow}A / {sStats.red}R
            </strong>
          </div>
          {player.pos === 'GK' && (
            <div className="dt-stat-chip">
              <span>Vallas Inv.</span>
              <strong>{sStats.cleanSheets || 0}</strong>
            </div>
          )}
        </div>

        {isOwnClub && marketOpen && !player.loanInfo?.isLoanIn && (
          <div className="dt-player-modal__actions">
            {onSellPlayer && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  onSellPlayer(player);
                  onClose();
                }}
              >
                <DollarSign size={15} />
                <span>Vender (€{sellFee.toFixed(1)}M)</span>
              </Button>
            )}
            {onLoanOutPlayer && (
              <Button
                variant="gold"
                size="sm"
                onClick={() => {
                  onLoanOutPlayer(player);
                  onClose();
                }}
              >
                <Repeat size={15} />
                <span>Ceder a préstamo (+€{loanFee.toFixed(1)}M)</span>
              </Button>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
