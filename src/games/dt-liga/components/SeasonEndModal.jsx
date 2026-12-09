import { Award, Briefcase, Play, TrendingDown, TrendingUp, Trophy } from 'lucide-react';
import { Card, CardBody, CardHeader, CardSubtitle, CardTitle } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { ClubCrest } from './ClubCrest';

export function SeasonEndModal({
  career,
  onPlayUserPlayoffMatch,
  onSimPlayoffStage,
  onFinalizeSeason,
  onStartNextSeason,
  onAcceptJobOffer,
}) {
  const playoff = career.playoff;
  const summary = career.seasonSummary;
  const t2Clubs = career.tier2.clubs;

  const clubName = (id) =>
    t2Clubs.find((c) => c.id === id)?.name ||
    career.tier1.clubs.find((c) => c.id === id)?.name ||
    id;

  const userPlayoffMatch = (() => {
    if (!playoff || playoff.stage === 'done') return null;
    if (playoff.stage === 'semis') {
      return playoff.semis.find(
        (m) => !m.played && (m.homeId === career.userClubId || m.awayId === career.userClubId)
      );
    }
    if (playoff.stage === 'final' && playoff.final && !playoff.final.played) {
      if (
        playoff.final.homeId === career.userClubId ||
        playoff.final.awayId === career.userClubId
      ) {
        return playoff.final;
      }
    }
    return null;
  })();

  if (playoff && playoff.stage !== 'done' && !summary) {
    return (
      <Card>
        <CardHeader>
          <div className="dt-row-between">
            <div>
              <CardTitle>Reducido por el Ascenso · {career.tier2.name}</CardTitle>
              <CardSubtitle>
                Eliminación directa a partido único. Si hay empate en 90&apos;, hay alargue y
                penales.
              </CardSubtitle>
            </div>
            <Badge variant="gold">
              {playoff.stage === 'semis' ? 'Semifinales' : 'Final por el Ascenso'}
            </Badge>
          </div>
        </CardHeader>
        <CardBody>
          <div className="dt-playoff-bracket">
            <div className="dt-playoff-col">
              <h4>Semifinales</h4>
              {playoff.semis.map((sf) => (
                <div key={sf.id} className="dt-playoff-match">
                  <span>{clubName(sf.homeId)}</span>
                  <strong className="mono-num">
                    {sf.played ? `${sf.homeGoals} - ${sf.awayGoals}` : 'vs'}
                  </strong>
                  <span>{clubName(sf.awayId)}</span>
                  {sf.penalties && (
                    <small className="dt-muted">
                      (Pen. {sf.penalties.home}-{sf.penalties.away})
                    </small>
                  )}
                </div>
              ))}
            </div>

            {playoff.final && (
              <div className="dt-playoff-col">
                <h4>Final</h4>
                <div className="dt-playoff-match">
                  <span>{clubName(playoff.final.homeId)}</span>
                  <strong className="mono-num">
                    {playoff.final.played
                      ? `${playoff.final.homeGoals} - ${playoff.final.awayGoals}`
                      : 'vs'}
                  </strong>
                  <span>{clubName(playoff.final.awayId)}</span>
                </div>
              </div>
            )}
          </div>

          <div className="dt-playoff-actions">
            {userPlayoffMatch ? (
              <Button
                variant="primary"
                size="lg"
                onClick={() => onPlayUserPlayoffMatch(userPlayoffMatch)}
              >
                <Play size={18} />
                <span>
                  Jugar tu partido ({playoff.stage === 'semis' ? 'Semifinal' : 'Final'})
                </span>
              </Button>
            ) : (
              <Button variant="primary" size="lg" onClick={onSimPlayoffStage}>
                <span>
                  Simular {playoff.stage === 'semis' ? 'Semifinales' : 'Final'} del Reducido
                </span>
              </Button>
            )}
          </div>
        </CardBody>
      </Card>
    );
  }

  if (!summary) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Temporada regular finalizada</CardTitle>
          <CardSubtitle>Cerrá el balance de la temporada y revisá ascensos y descensos.</CardSubtitle>
        </CardHeader>
        <CardBody>
          <Button variant="primary" size="lg" onClick={onFinalizeSeason}>
            <Award size={18} />
            <span>Ver Balance de Temporada {career.seasonYear}</span>
          </Button>
        </CardBody>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="dt-row-between">
          <div>
            <CardTitle>
              Balance Temporada {summary.seasonYear} · {career.countryFlag} {career.countryName}
            </CardTitle>
            <CardSubtitle>
              Tu posición: #{summary.userPos} ({summary.userPoints} pts) · Premio recibido: +€
              {summary.prizeMoney.toFixed(1)}M
              {summary.sponsorBonus > 0 ? ` (incluye +€${summary.sponsorBonus.toFixed(1)}M sponsor)` : ''}
            </CardSubtitle>
          </div>
          <Badge variant={summary.objectiveMet ? 'success' : 'warn'}>
            {summary.objectiveMet ? 'Objetivo cumplido' : 'Objetivo no cumplido'}
          </Badge>
        </div>
      </CardHeader>
      <CardBody>
        <div className="dt-summary-grid">
          <div className="dt-summary-box">
            <Trophy size={20} />
            <div>
              <span>Campeón {career.tier1.name}</span>
              <strong>
                {summary.t1Champion?.name} ({summary.t1Champion?.pts} pts)
              </strong>
              {summary.t1TopScorer && (
                <small>
                  Goleador: {summary.t1TopScorer.name} ({summary.t1TopScorer.goals})
                </small>
              )}
            </div>
          </div>

          <div className="dt-summary-box">
            <Award size={20} />
            <div>
              <span>Campeón {career.tier2.name}</span>
              <strong>
                {summary.t2Champion?.name} ({summary.t2Champion?.pts} pts)
              </strong>
              {summary.t2TopScorer && (
                <small>
                  Goleador: {summary.t2TopScorer.name} ({summary.t2TopScorer.goals})
                </small>
              )}
            </div>
          </div>

          <div className="dt-summary-box dt-summary-box--up">
            <TrendingUp size={20} />
            <div>
              <span>Ascienden a {career.tier1.name}</span>
              <strong>{summary.promotedClubs.map((c) => c.name).join(', ')}</strong>
            </div>
          </div>

          <div className="dt-summary-box dt-summary-box--down">
            <TrendingDown size={20} />
            <div>
              <span>Descienden a {career.tier2.name}</span>
              <strong>{summary.relegatedClubs.map((c) => c.name).join(', ')}</strong>
            </div>
          </div>

          {summary.cupChampions?.national && (
            <div className="dt-summary-box">
              <Award size={20} />
              <div>
                <span>{summary.cupChampions.national.name}</span>
                <strong>{summary.cupChampions.national.champion || 'En curso'}</strong>
              </div>
            </div>
          )}

          {summary.cupChampions?.continentalMain && (
            <div className="dt-summary-box">
              <Trophy size={20} />
              <div>
                <span>{summary.cupChampions.continentalMain.name}</span>
                <strong>{summary.cupChampions.continentalMain.champion || 'En curso'}</strong>
              </div>
            </div>
          )}

          {summary.cupChampions?.continentalSecondary && (
            <div className="dt-summary-box">
              <Trophy size={20} />
              <div>
                <span>{summary.cupChampions.continentalSecondary.name}</span>
                <strong>
                  {summary.cupChampions.continentalSecondary.champion || 'En curso'}
                </strong>
              </div>
            </div>
          )}

          {summary.cupChampions?.continentalTertiary && (
            <div className="dt-summary-box">
              <Trophy size={20} />
              <div>
                <span>{summary.cupChampions.continentalTertiary.name}</span>
                <strong>
                  {summary.cupChampions.continentalTertiary.champion || 'En curso'}
                </strong>
              </div>
            </div>
          )}
        </div>

        {summary.worldCupChampions?.length > 0 && (
          <div className="dt-job-offers-section">
            <h4 className="dt-subhead">Campeones Internacionales del Mundo</h4>
            <div className="dt-summary-grid">
              {summary.worldCupChampions.map((wc) => (
                <div key={wc.key} className="dt-summary-box">
                  <Trophy size={18} />
                  <div>
                    <span>
                      {wc.name} ({wc.region})
                    </span>
                    <strong>{wc.champion || 'En curso'}</strong>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {summary.jobOffers?.length > 0 && onAcceptJobOffer && (
          <div className="dt-job-offers-section">
            <h4 className="dt-subhead">
              <Briefcase size={14} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
              Ofertas de otros clubes para tu carrera
            </h4>
            <div className="dt-job-offers-grid">
              {summary.jobOffers.map((offer) => (
                <div key={offer.id} className="dt-job-offer-card">
                  <div className="dt-job-offer-card__head">
                    <ClubCrest
                      logo={offer.clubLogo}
                      colors={offer.clubColors}
                      shortName={offer.clubShort}
                      size={36}
                    />
                    <div>
                      <strong>{offer.clubName}</strong>
                      <span>
                        {offer.countryFlag} {offer.leagueName}
                      </span>
                    </div>
                  </div>
                  <div className="dt-job-offer-card__meta mono-num">
                    <span>OVR {offer.clubOvr}</span>
                    <span>Caja €{Number(offer.clubBudget || 0).toFixed(1)}M</span>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    fullWidth
                    onClick={() => onAcceptJobOffer(offer)}
                  >
                    Asumir en este club
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="dt-playoff-actions">
          <Button variant="primary" size="lg" onClick={onStartNextSeason}>
            <Play size={18} />
            <span>Seguir e Iniciar Temporada {career.seasonYear + 1}</span>
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}
