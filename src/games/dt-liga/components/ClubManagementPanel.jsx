import { Award, Briefcase, Search, Sparkles, TrendingUp, UserPlus } from 'lucide-react';
import { Card, CardBody, CardHeader, CardSubtitle, CardTitle } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { POS_LABELS, ROLE_META } from '../engine/constants.js';
import {
  TRAINING_MODES,
  getBoardStatusLabel,
  getClubWagePerRound,
  getSponsorOffers,
} from '../engine/careerExtrasEngine.js';

export function ClubManagementPanel({
  mode = 'academy', // 'academy' | 'finances'
  career,
  userClub,
  onSetTraining,
  onScoutYouth,
  onPromoteYouth,
  onSelectSponsor,
}) {
  if (mode === 'academy') {
    const lastScout = career.youthLastScoutRound ?? -10;
    const cooldownLeft = Math.max(0, 3 - ((career.currentRound || 0) - lastScout));
    const youthList = career.youthAcademy || [];
    const loanedOut = career.loanedOut || [];

    return (
      <div className="dt-mgmt-grid">
        <Card>
          <CardHeader>
            <div className="dt-row-between">
              <div>
                <CardTitle>Enfoque Semanal de Entrenamiento</CardTitle>
                <CardSubtitle>
                  Define la prioridad del cuerpo técnico entre fecha y fecha.
                </CardSubtitle>
              </div>
              <Badge variant="felt">
                Activo: {TRAINING_MODES[career.training]?.label || 'Equilibrado'}
              </Badge>
            </div>
          </CardHeader>
          <CardBody>
            <div className="dt-training-grid">
              {Object.values(TRAINING_MODES).map((t) => {
                const active = career.training === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    className={`dt-training-card ${active ? 'is-active' : ''}`}
                    onClick={() => onSetTraining(t.id)}
                  >
                    <div className="dt-row-between">
                      <strong>{t.label}</strong>
                      {active && <Badge variant="gold">En uso</Badge>}
                    </div>
                    <p>{t.desc}</p>
                  </button>
                );
              })}
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <div className="dt-row-between">
              <div>
                <CardTitle>Academia de Inferiores</CardTitle>
                <CardSubtitle>
                  Promové juveniles al plantel profesional o enviá ojeadores por nuevos talentos.
                </CardSubtitle>
              </div>
              <Button
                variant="gold"
                size="sm"
                disabled={cooldownLeft > 0}
                onClick={onScoutYouth}
              >
                <Search size={15} />
                <span>
                  {cooldownLeft > 0
                    ? `Ojeo disponible en ${cooldownLeft} f.`
                    : 'Otear juveniles (€0.5M)'}
                </span>
              </Button>
            </div>
          </CardHeader>
          <CardBody>
            {youthList.length === 0 ? (
              <p className="dt-muted">
                No quedan juveniles en esta camada. Enviá ojeadores para descubrir nuevos talentos.
              </p>
            ) : (
              <div className="dt-roster-list">
                {youthList.map((y) => (
                  <div key={y.id} className="dt-player-row">
                    <div className="dt-player-row__pick" style={{ cursor: 'default' }}>
                      <Badge
                        variant="felt"
                        title={ROLE_META[y.role]?.label || POS_LABELS[y.pos]}
                      >
                        {y.role || POS_LABELS[y.pos]}
                      </Badge>
                      <div className="dt-player-row__info">
                        <strong>{y.name}</strong>
                        <span>
                          {y.age} años · Potencial est. {y.potMin}-{y.potMax}
                        </span>
                      </div>
                      <span className="dt-ovr-pill mono-num">{y.ovr}</span>
                    </div>
                    <Button variant="felt" size="sm" onClick={() => onPromoteYouth(y.id)}>
                      <UserPlus size={14} />
                      <span>Subir a 1ª</span>
                    </Button>
                  </div>
                ))}
              </div>
            )}

            {loanedOut.length > 0 && (
              <>
                <h4 className="dt-subhead" style={{ marginTop: '18px' }}>
                  Jugadores cedidos a préstamo ({loanedOut.length})
                </h4>
                <div className="dt-roster-list">
                  {loanedOut.map((l) => (
                    <div key={l.id} className="dt-player-row">
                      <div className="dt-player-row__pick" style={{ cursor: 'default' }}>
                        <Badge variant="gold">{l.role || POS_LABELS[l.pos]}</Badge>
                        <div className="dt-player-row__info">
                          <strong>{l.name}</strong>
                          <span>
                            En {l.destClubName} · Vuelve en {l.returnSeason}
                          </span>
                        </div>
                        <span className="dt-ovr-pill mono-num">{l.ovr}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardBody>
        </Card>
      </div>
    );
  }

  // mode === 'finances'
  const board = career.board || { confidence: 65, streakWins: 0, streakUnbeaten: 0 };
  const statusInfo = getBoardStatusLabel(board.confidence ?? 65);
  const sponsors = getSponsorOffers(career);
  const activeSponsor = sponsors.find((s) => s.id === career.finances?.sponsorId) || null;
  const canPickSponsor = !activeSponsor || (career.currentRound || 0) < 3;
  const wagePerRound = getClubWagePerRound(userClub);
  const lastBreakdown = career.finances?.lastRoundBreakdown;
  const ledger = career.finances?.ledger || [];

  return (
    <div className="dt-mgmt-grid">
      <Card>
        <CardHeader>
          <div className="dt-row-between">
            <div>
              <CardTitle>Comisión Directiva</CardTitle>
              <CardSubtitle>Objetivo de temporada: {career.objective?.label}</CardSubtitle>
            </div>
            <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
          </div>
        </CardHeader>
        <CardBody>
          <div className="dt-confidence-box">
            <div className="dt-row-between">
              <span>Confianza en {career.managerName}</span>
              <strong className="mono-num">{Math.round(board.confidence ?? 65)}%</strong>
            </div>
            <div className="dt-confidence-track">
              <div
                className={`dt-confidence-fill is-${statusInfo.variant}`}
                style={{ width: `${Math.round(board.confidence ?? 65)}%` }}
              />
            </div>
            <div className="dt-stat-chips" style={{ marginTop: '12px' }}>
              <div className="dt-stat-chip">
                <span>Racha Victorias</span>
                <strong>{board.streakWins || 0}</strong>
              </div>
              <div className="dt-stat-chip">
                <span>Invicto</span>
                <strong>{board.streakUnbeaten || 0}</strong>
              </div>
              <div className="dt-stat-chip">
                <span>Títulos DT</span>
                <strong>
                  {Object.values(career.trophies || {}).reduce((a, b) => a + (b || 0), 0)}
                </strong>
              </div>
            </div>
          </div>

          <h4 className="dt-subhead" style={{ marginTop: '18px' }}>
            <Briefcase size={14} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
            Patrocinador Principal {activeSponsor ? `(${activeSponsor.name})` : ''}
          </h4>
          <div className="dt-sponsor-grid">
            {sponsors.map((sp) => {
              const isChosen = career.finances?.sponsorId === sp.id;
              return (
                <div key={sp.id} className={`dt-sponsor-card ${isChosen ? 'is-active' : ''}`}>
                  <div className="dt-row-between">
                    <strong>{sp.name}</strong>
                    <Badge variant={isChosen ? 'success' : 'default'}>{sp.tag}</Badge>
                  </div>
                  <p>{sp.desc}</p>
                  <div className="dt-sponsor-nums mono-num">
                    <span>Fijo/fecha: +€{sp.perRound.toFixed(2)}M</span>
                    <span>Victoria: +€{sp.winBonus.toFixed(2)}M</span>
                    <span>Objetivo: +€{sp.objectiveBonus.toFixed(1)}M</span>
                  </div>
                  {canPickSponsor && !isChosen && (
                    <Button
                      variant="felt"
                      size="sm"
                      fullWidth
                      onClick={() => onSelectSponsor(sp.id)}
                    >
                      <Award size={14} />
                      <span>Firmar contrato</span>
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <div className="dt-row-between">
            <div>
              <CardTitle>Finanzas del Club</CardTitle>
              <CardSubtitle>Salarios activos, ingresos de sponsor y flujo de caja.</CardSubtitle>
            </div>
            <Badge variant="gold">Caja: €{userClub.budget.toFixed(1)}M</Badge>
          </div>
        </CardHeader>
        <CardBody>
          <div className="dt-stat-chips" style={{ marginBottom: '14px' }}>
            <div className="dt-stat-chip">
              <span>Salarios / fecha</span>
              <strong>-€{wagePerRound.toFixed(2)}M</strong>
            </div>
            <div className="dt-stat-chip">
              <span>Último Sponsor</span>
              <strong>+€{(lastBreakdown?.sponsor || 0).toFixed(2)}M</strong>
            </div>
            <div className="dt-stat-chip">
              <span>Balance última f.</span>
              <strong>
                {(lastBreakdown?.net || 0) >= 0 ? '+' : ''}
                €{(lastBreakdown?.net || 0).toFixed(2)}M
              </strong>
            </div>
          </div>

          <h4 className="dt-subhead">
            <TrendingUp size={14} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
            Últimos Movimientos
          </h4>
          {ledger.length === 0 ? (
            <p className="dt-muted">Todavía no hay movimientos registrados esta temporada.</p>
          ) : (
            <ul className="dt-ledger-list" role="list">
              {ledger.slice(0, 12).map((item) => (
                <li key={item.id}>
                  <span>
                    <Sparkles size={12} style={{ marginRight: '6px', opacity: 0.6 }} />
                    {item.label}
                  </span>
                  <strong
                    className={`mono-num ${item.amount >= 0 ? 'is-pos' : 'is-neg'}`}
                  >
                    {item.amount >= 0 ? '+' : ''}€{item.amount.toFixed(2)}M
                  </strong>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
