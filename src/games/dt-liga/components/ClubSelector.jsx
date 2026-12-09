import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Database,
  FolderOpen,
  Globe,
  HardDrive,
  Play,
  Search,
  Shield,
  Trash2,
  Trophy,
  Upload,
} from 'lucide-react';
import { Card, CardBody, CardHeader, CardSubtitle, CardTitle } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { ClubCrest, CountryFlag } from './ClubCrest';
import { loadCountryData, loadFutbolIndex } from '../data/leagueLoader';

export function ClubSelector({
  savedCareers,
  isLoadingSaves = false,
  onResumeCareer,
  onDeleteCareer,
  onImportCareer,
  onStartCareer,
}) {
  const fileInputRef = useRef(null);
  const [indexData, setIndexData] = useState(null);
  const [continent, setContinent] = useState('all');
  const [selectedCountryCode, setSelectedCountryCode] = useState('arg');
  const [selectedTier, setSelectedTier] = useState(1);
  const [countryData, setCountryData] = useState(null);
  const [selectedClubId, setSelectedClubId] = useState('');
  const [clubSearch, setClubSearch] = useState('');
  const [managerName, setManagerName] = useState('Director Técnico');
  const [doubleLeg, setDoubleLeg] = useState(true);
  const [userTouchedDoubleLeg, setUserTouchedDoubleLeg] = useState(false);
  const [openMarket, setOpenMarket] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showDataModal, setShowDataModal] = useState(false);

  useEffect(() => {
    let active = true;
    loadFutbolIndex()
      .then((idx) => {
        if (!active) return;
        setIndexData(idx);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedCountryCode) return;
    let active = true;
    setLoading(true);
    loadCountryData(selectedCountryCode)
      .then((data) => {
        if (!active) return;
        setCountryData(data);
        const div = selectedTier === 1 ? data.tier1 : data.tier2;
        setSelectedClubId(div.clubs[0]?.id || '');
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedCountryCode]);

  const filteredCountries = useMemo(() => {
    if (!indexData?.countries) return [];
    if (continent === 'all') return indexData.countries;
    return indexData.countries.filter((c) => c.continent === continent);
  }, [indexData, continent]);

  const activeDivision = useMemo(() => {
    if (!countryData) return null;
    return selectedTier === 1 ? countryData.tier1 : countryData.tier2;
  }, [countryData, selectedTier]);

  const filteredClubs = useMemo(() => {
    if (!activeDivision?.clubs) return [];
    const q = clubSearch.trim().toLowerCase();
    if (!q) return activeDivision.clubs;
    return activeDivision.clubs.filter(
      (c) => c.name.toLowerCase().includes(q) || c.shortName.toLowerCase().includes(q)
    );
  }, [activeDivision, clubSearch]);

  useEffect(() => {
    if (!activeDivision) return;
    if (!activeDivision.clubs.some((c) => c.id === selectedClubId)) {
      setSelectedClubId(activeDivision.clubs[0]?.id || '');
    }
    if (!userTouchedDoubleLeg) {
      setDoubleLeg(activeDivision.clubs.length <= 22);
    }
  }, [activeDivision, selectedClubId, userTouchedDoubleLeg]);

  const selectedClub = useMemo(
    () => activeDivision?.clubs.find((c) => c.id === selectedClubId) || null,
    [activeDivision, selectedClubId]
  );

  const handleContinentChange = (next) => {
    setContinent(next);
    if (!indexData?.countries) return;
    const list =
      next === 'all'
        ? indexData.countries
        : indexData.countries.filter((c) => c.continent === next);
    if (list.length > 0 && !list.some((c) => c.code === selectedCountryCode)) {
      setSelectedCountryCode(list[0].code);
    }
  };

  return (
    <div className="dt-setup">
      <Card variant="felt" className="dt-setup__hero">
        <div className="dt-setup__hero-main">
          <div>
            <Badge variant="gold">Simulador de Liga · 1ª y 2ª División</Badge>
            <h1 className="dt-setup__title">DT de Liga</h1>
            <p className="dt-setup__subtitle">
              Elegí un club real de América o Europa en Primera o Segunda División, armá tu
              táctica, negociá fichajes y llevá al equipo a la gloria o al ascenso.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file && onImportCareer) onImportCareer(file);
                e.target.value = '';
              }}
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={16} />
              <span>Importar partida (.json)</span>
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setShowDataModal(true)}>
              <Database size={16} />
              <span>Importar CSVs reales</span>
            </Button>
          </div>
        </div>
      </Card>

      {(isLoadingSaves || savedCareers.length > 0) && (
        <Card>
          <CardHeader>
            <div className="dt-row-between">
              <div>
                <CardTitle>Carreras guardadas</CardTitle>
                <CardSubtitle>
                  Se guardan automáticamente en tu PC (servidor local) y en IndexedDB del
                  navegador.
                </CardSubtitle>
              </div>
              <Badge variant="felt">
                <FolderOpen size={13} />
                <span>{savedCareers.length} guardadas</span>
              </Badge>
            </div>
          </CardHeader>
          <CardBody>
            {isLoadingSaves && savedCareers.length === 0 ? (
              <p className="dt-muted">Buscando partidas guardadas...</p>
            ) : (
              <div className="dt-saves-grid">
                {savedCareers.map((save) => {
                  const isOnServer = save.source === 'server' || save.source === 'both';
                  return (
                    <div key={save.id} className="dt-save-card">
                      <div className="dt-save-card__head">
                        <ClubCrest
                          logo={save.clubLogo}
                          colors={save.clubColors}
                          shortName={save.clubShortName}
                          size={38}
                        />
                        <div className="dt-save-card__info">
                          <strong className="dt-inline-flag">
                            <CountryFlag
                              code={save.countryCode}
                              flag={save.countryFlag}
                              size={18}
                            />
                            <span>{save.clubName}</span>
                          </strong>
                          <span>
                            {save.divisionName} · Temp. {save.seasonYear} · Fecha{' '}
                            {save.currentRound}/{save.totalRounds} · €
                            {Number(save.budget || 0).toFixed(1)}M
                          </span>
                        </div>
                      </div>
                      <div className="dt-row-between">
                        <Badge variant={isOnServer ? 'success' : 'warn'}>
                          <HardDrive size={12} />
                          <span>{isOnServer ? 'Guardado en PC' : 'Solo navegador'}</span>
                        </Badge>
                        <div className="dt-save-card__actions">
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => onResumeCareer(save)}
                          >
                            <Play size={15} />
                            <span>Continuar</span>
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => onDeleteCareer(save.id)}
                            aria-label={`Borrar carrera con ${save.clubName}`}
                          >
                            <Trash2 size={15} />
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardBody>
        </Card>
      )}

      {error && (
        <div className="dt-alert dt-alert--danger" role="alert">
          {error}
        </div>
      )}

      <div className="dt-setup__grid">
        <Card>
          <CardHeader>
            <div className="dt-row-between">
              <div>
                <CardTitle>1. País y División</CardTitle>
                <CardSubtitle>
                  América y Europa con Primera y Segunda División conectadas por ascensos y
                  descensos.
                </CardSubtitle>
              </div>
              <div className="dt-pill-group">
                {[
                  { id: 'all', label: 'Todos' },
                  { id: 'america', label: 'América' },
                  { id: 'europe', label: 'Europa' },
                ].map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={`dt-pill ${continent === c.id ? 'is-active' : ''}`}
                    onClick={() => handleContinentChange(c.id)}
                  >
                    <Globe size={13} />
                    <span>{c.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardBody>
            <div className="dt-country-grid">
              {filteredCountries.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  className={`dt-country-btn ${
                    selectedCountryCode === c.code ? 'is-active' : ''
                  }`}
                  onClick={() => {
                    setSelectedCountryCode(c.code);
                    setClubSearch('');
                  }}
                >
                  <CountryFlag code={c.code} flag={c.flag} size={24} />
                  <div className="dt-country-btn__text">
                    <strong>{c.name}</strong>
                    <span>
                      {c.tier1.name} / {c.tier2.name}
                    </span>
                  </div>
                </button>
              ))}
            </div>

            {countryData && (
              <div className="dt-tier-switcher">
                <button
                  type="button"
                  className={`dt-tier-btn ${selectedTier === 1 ? 'is-active' : ''}`}
                  onClick={() => setSelectedTier(1)}
                >
                  <Trophy size={16} />
                  <div>
                    <strong>1ª División · {countryData.tier1.name}</strong>
                    <span>{countryData.tier1.clubs.length} clubes reales</span>
                  </div>
                </button>
                <button
                  type="button"
                  className={`dt-tier-btn ${selectedTier === 2 ? 'is-active' : ''}`}
                  onClick={() => setSelectedTier(2)}
                >
                  <Shield size={16} />
                  <div>
                    <strong>2ª División · {countryData.tier2.name}</strong>
                    <span>{countryData.tier2.clubs.length} clubes reales · Ascenso y Reducido</span>
                  </div>
                </button>
              </div>
            )}

            {loading ? (
              <p className="dt-muted">Cargando clubes y planteles...</p>
            ) : (
              <>
                <div className="dt-club-search">
                  <Search size={15} />
                  <input
                    type="text"
                    className="dt-input"
                    placeholder={`Buscar entre los ${activeDivision?.clubs?.length || 0} clubes de ${activeDivision?.name || 'la liga'}...`}
                    value={clubSearch}
                    onChange={(e) => setClubSearch(e.target.value)}
                  />
                </div>
                <div className="dt-clubs-grid">
                  {filteredClubs.map((club) => (
                    <button
                      key={club.id}
                      type="button"
                      className={`dt-club-card ${
                        selectedClubId === club.id ? 'is-active' : ''
                      }`}
                      onClick={() => setSelectedClubId(club.id)}
                    >
                      <ClubCrest
                        logo={club.logo}
                        colors={club.colors}
                        shortName={club.shortName}
                        size={40}
                      />
                      <div className="dt-club-card__info">
                        <strong>{club.name}</strong>
                        <span>
                          OVR {club.ratings.overall} · €{club.budget.toFixed(1)}M
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>2. Tu Club y Reglas</CardTitle>
            <CardSubtitle>Ajustá el formato antes de firmar contrato.</CardSubtitle>
          </CardHeader>
          <CardBody>
            {selectedClub && (
              <div className="dt-preview-club">
                <div className="dt-preview-club__head">
                  <ClubCrest
                    logo={selectedClub.logo}
                    colors={selectedClub.colors}
                    shortName={selectedClub.shortName}
                    size={54}
                  />
                  <div>
                    <h3>{selectedClub.name}</h3>
                    <p className="dt-inline-flag">
                      <CountryFlag
                        code={countryData?.code}
                        flag={countryData?.flag}
                        size={17}
                      />
                      <span>
                        {activeDivision?.name} · {selectedClub.stadium}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="dt-stat-chips">
                  <div className="dt-stat-chip">
                    <span>OVR</span>
                    <strong>{selectedClub.ratings.overall}</strong>
                  </div>
                  <div className="dt-stat-chip">
                    <span>ATA</span>
                    <strong>{selectedClub.ratings.attack}</strong>
                  </div>
                  <div className="dt-stat-chip">
                    <span>MED</span>
                    <strong>{selectedClub.ratings.midfield}</strong>
                  </div>
                  <div className="dt-stat-chip">
                    <span>DEF</span>
                    <strong>{selectedClub.ratings.defense}</strong>
                  </div>
                  <div className="dt-stat-chip">
                    <span>CAJA</span>
                    <strong>€{selectedClub.budget}M</strong>
                  </div>
                </div>

                <div className="dt-preview-stars">
                  <span className="dt-label">Figuras del plantel:</span>
                  <div className="dt-star-list">
                    {[...selectedClub.players]
                      .sort((a, b) => b.ovr - a.ovr)
                      .slice(0, 4)
                      .map((p) => (
                        <Badge key={p.id} variant="gold">
                          {p.name} ({p.ovr})
                        </Badge>
                      ))}
                  </div>
                </div>
              </div>
            )}

            <div className="dt-form-stack">
              <label className="dt-field">
                <span className="dt-label">Tu nombre de DT</span>
                <input
                  type="text"
                  maxLength={24}
                  className="dt-input"
                  value={managerName}
                  onChange={(e) => setManagerName(e.target.value)}
                />
              </label>

              <div className="dt-field">
                <span className="dt-label">
                  Duración del torneo (
                  {activeDivision
                    ? `${
                        doubleLeg
                          ? (activeDivision.clubs.length - (activeDivision.clubs.length % 2 === 0 ? 1 : 0)) * 2
                          : activeDivision.clubs.length - (activeDivision.clubs.length % 2 === 0 ? 1 : 0)
                      } fechas`
                    : ''}
                  )
                </span>
                <div className="dt-pill-group">
                  <button
                    type="button"
                    className={`dt-pill ${doubleLeg ? 'is-active' : ''}`}
                    onClick={() => {
                      setUserTouchedDoubleLeg(true);
                      setDoubleLeg(true);
                    }}
                  >
                    Ida y Vuelta
                  </button>
                  <button
                    type="button"
                    className={`dt-pill ${!doubleLeg ? 'is-active' : ''}`}
                    onClick={() => {
                      setUserTouchedDoubleLeg(true);
                      setDoubleLeg(false);
                    }}
                  >
                    Solo Ida (Rápida)
                  </button>
                </div>
              </div>

              <div className="dt-field">
                <span className="dt-label">Mercado de pases</span>
                <div className="dt-pill-group">
                  <button
                    type="button"
                    className={`dt-pill ${!openMarket ? 'is-active' : ''}`}
                    onClick={() => setOpenMarket(false)}
                  >
                    Ventanas reales
                  </button>
                  <button
                    type="button"
                    className={`dt-pill ${openMarket ? 'is-active' : ''}`}
                    onClick={() => setOpenMarket(true)}
                  >
                    Siempre abierto
                  </button>
                </div>
              </div>

              <Button
                variant="primary"
                size="lg"
                fullWidth
                disabled={!countryData || !selectedClub}
                onClick={() =>
                  onStartCareer({
                    countryData,
                    tier: selectedTier,
                    clubId: selectedClub.id,
                    managerName,
                    doubleLeg,
                    openMarket,
                  })
                }
              >
                <span>Asumir como DT</span>
                <ArrowRight size={18} />
              </Button>
            </div>
          </CardBody>
        </Card>
      </div>

      <Modal
        isOpen={showDataModal}
        onClose={() => setShowDataModal(false)}
        title="Cómo cargar bases masivas reales (EA FC / Transfermarkt)"
      >
        <div className="dt-modal-prose">
          <p>
            El juego ya incluye <strong>13 países (26 ligas: 1ª y 2ª División)</strong> de
            América y Europa listos para jugar. Si querés ampliar los planteles con los{' '}
            <strong>18.000+ jugadores reales completos</strong> de EA FC 25/26 y Transfermarkt:
          </p>
          <ol>
            <li>
              Descargá el CSV de Kaggle (por ejemplo <code>eafc26-player-database</code> o{' '}
              <code>player-scores</code> de Transfermarkt) y guardalo en{' '}
              <code>data-raw/</code>.
            </li>
            <li>
              Ejecutá el importador incluido:
              <pre className="dt-code">
                npm run import:futbol -- --eafc data-raw/players.csv
              </pre>
            </li>
            <li>
              Podés revisar la guía completa en{' '}
              <code>scripts/README-FUTBOL-DATA.md</code>.
            </li>
          </ol>
          <Button variant="primary" onClick={() => setShowDataModal(false)}>
            Entendido
          </Button>
        </div>
      </Modal>
    </div>
  );
}
