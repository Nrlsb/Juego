import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  Calendar,
  Check,
  DollarSign,
  Download,
  FastForward,
  Globe,
  Home,
  Newspaper,
  Play,
  RefreshCw,
  Save,
  Search,
  Shield,
  ShoppingBag,
  Trophy,
  Users,
} from 'lucide-react';
import { Card, CardBody, CardHeader, CardSubtitle, CardTitle } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { ClubSelector } from './components/ClubSelector';
import { ClubCrest, CountryFlag } from './components/ClubCrest';
import { PitchView } from './components/PitchView';
import { LiveMatchView } from './components/LiveMatchView';
import { SeasonEndModal } from './components/SeasonEndModal';
import { CupBracketView } from './components/CupBracketView';
import { WorldHubView } from './components/WorldHubView';
import {
  FORMATION_IDS,
  FORMATIONS,
  MENTALITIES,
  POS_LABELS,
  PRESSING_STYLES,
  ROLE_FILTER_GROUPS,
  ROLE_META,
  ROLE_ORDER,
} from './engine/constants.js';
import {
  autoPickLineup,
  calculateClubRatings,
  ensureCareerPlayerRoles,
} from './engine/squadBuilder.js';
import {
  applyMatchResultToDivision,
  createLiveMatch,
  simulateInstantMatch,
} from './engine/matchEngine.js';
import {
  getPendingUserCupMatch,
  playOrSimCupRound,
} from './engine/cupEngine.js';
import {
  applyBuyTransfer,
  applySellTransfer,
  canStartPlayoff,
  computeLeaders,
  computeStandings,
  createCareerState,
  createPromotionPlayoff,
  ensureCareerCups,
  ensureCareerWorld,
  evaluateTransferOffer,
  generateSellOffer,
  getDivisionByTier,
  isTransferWindowOpen,
  resolveEndOfSeason,
  simulateBackgroundMatchesForRound,
  simulatePlayoffStage,
  startNextSeason,
} from './engine/leagueEngine.js';
import {
  deleteCareerById,
  exportCareerToJsonFile,
  listSavedCareers,
  loadAllCountriesData,
  loadCareerById,
  loadContinentClubsPool,
  loadCountryData,
  loadFutbolIndex,
  parseImportedCareerJson,
  saveCareerProgress,
} from './data/leagueLoader';
import './DtLigaGame.css';

export function DtLigaGame({ onBackToHub }) {
  const [savedCareers, setSavedCareers] = useState([]);
  const [isLoadingSaves, setIsLoadingSaves] = useState(true);
  const [saveStatus, setSaveStatus] = useState('idle'); // 'idle' | 'saving' | 'server' | 'browser' | 'error'
  const [career, setCareer] = useState(null);
  const [activeTab, setActiveTab] = useState('home'); // 'home' | 'squad' | 'table' | 'cups' | 'world' | 'market'
  const [worldSubTab, setWorldSubTab] = useState('leagues'); // 'leagues' | 'ranking' | 'transfers'
  const [isInitializingWorld, setIsInitializingWorld] = useState(false);
  const [tableTierView, setTableTierView] = useState(1);
  const [squadSort, setSquadSort] = useState('ovr'); // 'ovr' | 'fitness' | 'pos'
  const [selectedSlot, setSelectedSlot] = useState(null); // { id, index, role: 'starter'|'bench' }
  const [liveMatchContext, setLiveMatchContext] = useState(null); // { match, mode: 'league'|'playoff'|'cup', cupKey }
  const [notice, setNotice] = useState('');

  // Mercado global
  const [futbolIndex, setFutbolIndex] = useState(null);
  const [marketCountryCode, setMarketCountryCode] = useState('');
  const [marketTier, setMarketTier] = useState(1);
  const [marketCountryData, setMarketCountryData] = useState(null);
  const [marketSearch, setMarketSearch] = useState('');
  const [marketPosFilter, setMarketPosFilter] = useState('ALL');
  const [negotiationTarget, setNegotiationTarget] = useState(null);
  const [offerValue, setOfferValue] = useState('');
  const [negotiationFeedback, setNegotiationFeedback] = useState('');

  const refreshSavedList = () => {
    setIsLoadingSaves(true);
    listSavedCareers()
      .then((list) => {
        setSavedCareers(list);
        setIsLoadingSaves(false);
      })
      .catch(() => setIsLoadingSaves(false));
  };

  useEffect(() => {
    refreshSavedList();
    loadFutbolIndex()
      .then((idx) => setFutbolIndex(idx))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!career) return undefined;
    let active = true;
    setSaveStatus('saving');
    const timer = window.setTimeout(async () => {
      const res = await saveCareerProgress(career);
      if (!active) return;
      if (res.savedToServer) setSaveStatus('server');
      else if (res.savedToBrowser) setSaveStatus('browser');
      else setSaveStatus('error');
      const list = await listSavedCareers();
      if (active) setSavedCareers(list);
    }, 320);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [career]);

  useEffect(() => {
    if (!career) return;
    setTableTierView(career.userTier);
    setMarketCountryCode(career.countryCode);
    setMarketTier(career.userTier);
  }, [career?.id]);

  useEffect(() => {
    if (!marketCountryCode || !career) return;
    if (marketCountryCode === career.countryCode) {
      setMarketCountryData({ tier1: career.tier1, tier2: career.tier2 });
      return;
    }
    let active = true;
    loadCountryData(marketCountryCode)
      .then((data) => {
        if (active) setMarketCountryData(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [marketCountryCode, career]);

  useEffect(() => {
    if (!career || career.world) return undefined;
    let active = true;
    setIsInitializingWorld(true);
    loadAllCountriesData()
      .then((allCountriesData) => {
        if (!active || allCountriesData.length === 0) return;
        setCareer((prev) => {
          if (!prev || prev.world) return prev;
          const next = structuredClone(prev);
          ensureCareerWorld(next, allCountriesData);
          return next;
        });
      })
      .finally(() => {
        if (active) setIsInitializingWorld(false);
      });
    return () => {
      active = false;
    };
  }, [career?.id, career?.world]);

  const openWorldTab = (subTab = 'leagues') => {
    setWorldSubTab(subTab);
    setActiveTab('world');
  };

  const userDivision = useMemo(
    () => (career ? getDivisionByTier(career, career.userTier) : null),
    [career]
  );

  const userClub = useMemo(
    () => userDivision?.clubs.find((c) => c.id === career?.userClubId) || null,
    [userDivision, career?.userClubId]
  );

  const userStandings = useMemo(
    () => (userDivision ? computeStandings(userDivision.clubs, userDivision.fixtures) : []),
    [userDivision]
  );

  const viewedDivision = useMemo(
    () => (career ? getDivisionByTier(career, tableTierView) : null),
    [career, tableTierView]
  );

  const viewedStandings = useMemo(
    () => (viewedDivision ? computeStandings(viewedDivision.clubs, viewedDivision.fixtures) : []),
    [viewedDivision]
  );

  const viewedLeaders = useMemo(
    () => (viewedDivision ? computeLeaders(viewedDivision.clubs) : { scorers: [], assisters: [] }),
    [viewedDivision]
  );

  const nextUserFixture = useMemo(() => {
    if (!career || !userDivision) return null;
    const round = userDivision.fixtures[career.currentRound];
    if (!round) return null;
    return round.find(
      (m) => !m.played && (m.homeId === career.userClubId || m.awayId === career.userClubId)
    );
  }, [career, userDivision]);

  const nextOpponent = useMemo(() => {
    if (!nextUserFixture || !userDivision) return null;
    const oppId =
      nextUserFixture.homeId === career.userClubId
        ? nextUserFixture.awayId
        : nextUserFixture.homeId;
    return userDivision.clubs.find((c) => c.id === oppId) || null;
  }, [nextUserFixture, userDivision, career?.userClubId]);

  const seasonFinished = useMemo(() => {
    if (!career || !userDivision) return false;
    return career.currentRound >= userDivision.fixtures.length;
  }, [career, userDivision]);

  const marketOpen = useMemo(() => (career ? isTransferWindowOpen(career) : false), [career]);
  const pendingCupMatch = useMemo(() => (career ? getPendingUserCupMatch(career) : null), [career]);

  const handleStartCareer = async ({
    countryData,
    tier,
    clubId,
    managerName,
    doubleLeg,
    openMarket,
  }) => {
    const [continentClubsPool, allCountriesData] = await Promise.all([
      loadContinentClubsPool(countryData.continent, countryData.code),
      loadAllCountriesData(),
    ]);
    const newCareer = createCareerState({
      countryData,
      tier,
      clubId,
      managerName,
      doubleLeg,
      openMarket,
      continentClubsPool,
      allCountriesData,
    });
    setCareer(newCareer);
    setActiveTab('home');
    setNotice('');
  };

  const handleResumeCareer = async (saveMeta) => {
    const loaded = await loadCareerById(saveMeta.id);
    if (!loaded) {
      setNotice('No se pudo cargar esa partida.');
      return;
    }
    const cloned = structuredClone(loaded);
    ensureCareerPlayerRoles(cloned);
    if (!cloned.cups) {
      const pool = await loadContinentClubsPool(cloned.continent, cloned.countryCode);
      ensureCareerCups(cloned, pool);
    }
    if (!cloned.world || !Array.isArray(cloned.transfers)) {
      const allCountriesData = await loadAllCountriesData();
      ensureCareerWorld(cloned, allCountriesData);
    }
    setCareer(cloned);
    setActiveTab('home');
    setNotice('');
  };

  const handleDeleteCareer = async (id) => {
    await deleteCareerById(id);
    refreshSavedList();
  };

  const handleImportCareer = async (file) => {
    try {
      const text = await file.text();
      const imported = parseImportedCareerJson(text);
      ensureCareerPlayerRoles(imported);
      if (!imported.cups) {
        const pool = await loadContinentClubsPool(imported.continent, imported.countryCode);
        ensureCareerCups(imported, pool);
      }
      if (!imported.world || !Array.isArray(imported.transfers)) {
        const allCountriesData = await loadAllCountriesData();
        ensureCareerWorld(imported, allCountriesData);
      }
      await saveCareerProgress(imported);
      setCareer(imported);
      setActiveTab('home');
      setNotice('Partida importada y guardada correctamente.');
      refreshSavedList();
    } catch (err) {
      setNotice(err.message || 'No se pudo importar el archivo.');
    }
  };

  const handleManualSave = async () => {
    if (!career) return;
    setSaveStatus('saving');
    const res = await saveCareerProgress(career);
    if (res.savedToServer) {
      setSaveStatus('server');
      setNotice('Progreso guardado en tu PC (servidor local) y navegador.');
    } else if (res.savedToBrowser) {
      setSaveStatus('browser');
      setNotice('Progreso guardado en el navegador (IndexedDB).');
    } else {
      setSaveStatus('error');
      setNotice('No se pudo guardar automáticamente. Usá Exportar para descargar un respaldo.');
    }
    refreshSavedList();
  };

  const mutateUserClub = (mutator) => {
    setCareer((prev) => {
      const next = structuredClone(prev);
      const div = getDivisionByTier(next, next.userTier);
      const club = div.clubs.find((c) => c.id === next.userClubId);
      if (!club) return prev;
      mutator(club, next);
      club.ratings = calculateClubRatings(club);
      return next;
    });
  };

  const handleFormationChange = (formationId) => {
    mutateUserClub((club) => {
      club.tactics.formation = formationId;
      club.lineup = autoPickLineup(club.players, formationId);
    });
    setSelectedSlot(null);
  };

  const handleAutoLineup = (mode = 'ovr') => {
    mutateUserClub((club) => {
      club.lineup = autoPickLineup(club.players, club.tactics.formation, { mode });
    });
    setSelectedSlot(null);
    setNotice(
      mode === 'fitness'
        ? 'Se armó el 11 priorizando el mejor estado físico disponible.'
        : mode === 'mixed'
        ? 'Se armó un 11 equilibrado entre calidad (OVR) y estado físico.'
        : 'Se eligió automáticamente el mejor 11 por OVR.'
    );
  };

  const handleSelectLineupPlayer = (playerId, index, role) => {
    if (!selectedSlot) {
      setSelectedSlot({ id: playerId, index, role });
      return;
    }
    if (selectedSlot.id === playerId) {
      setSelectedSlot(null);
      return;
    }

    mutateUserClub((club) => {
      const starters = [...club.lineup.starters];
      const bench = [...club.lineup.bench];
      const a = selectedSlot;
      const b = { id: playerId, index, role };

      if (a.role === 'starter' && b.role === 'starter') {
        [starters[a.index], starters[b.index]] = [starters[b.index], starters[a.index]];
      } else if (a.role === 'starter' && b.role === 'bench') {
        starters[a.index] = b.id;
        bench[b.index] = a.id;
      } else if (a.role === 'bench' && b.role === 'starter') {
        starters[b.index] = a.id;
        bench[a.index] = b.id;
      } else if (a.role === 'starter' && b.role === 'reserve') {
        starters[a.index] = b.id;
      } else if (a.role === 'reserve' && b.role === 'starter') {
        starters[b.index] = a.id;
      } else if (a.role === 'bench' && b.role === 'reserve') {
        bench[a.index] = b.id;
      } else if (a.role === 'reserve' && b.role === 'bench') {
        bench[b.index] = a.id;
      }

      club.lineup.starters = starters;
      club.lineup.bench = bench;
    });
    setSelectedSlot(null);
  };

  const handlePlayNextMatchLive = () => {
    if (!nextUserFixture || !userDivision) return;
    const home = userDivision.clubs.find((c) => c.id === nextUserFixture.homeId);
    const away = userDivision.clubs.find((c) => c.id === nextUserFixture.awayId);
    if (!home || !away) return;

    const live = createLiveMatch(nextUserFixture, home, away, {
      isKnockout: false,
      userClubId: career.userClubId,
      autoSubsForUser: Boolean(career.autoSubs),
      label: `${userDivision.name} · Fecha ${career.currentRound + 1}`,
    });
    setLiveMatchContext({ match: live, mode: 'league' });
  };

  const handleQuickSimRound = () => {
    if (!career || !userDivision) return;
    setCareer((prev) => {
      const next = structuredClone(prev);
      simulateBackgroundMatchesForRound(next, null);
      if (canStartPlayoff(next) && !next.playoff) {
        const po = createPromotionPlayoff(next);
        if (po) {
          next.playoff = po;
        } else {
          resolveEndOfSeason(next);
        }
      }
      return next;
    });
    setNotice('Fecha simulada.');
  };

  const handleFinishLiveMatch = (finishedMatch) => {
    const mode = liveMatchContext?.mode || 'league';
    const cupKey = liveMatchContext?.cupKey;
    setCareer((prev) => {
      const next = structuredClone(prev);
      if (mode === 'league') {
        const div = getDivisionByTier(next, next.userTier);
        applyMatchResultToDivision(div, finishedMatch.fixtureId, finishedMatch);
        simulateBackgroundMatchesForRound(next, finishedMatch.fixtureId);
        if (canStartPlayoff(next) && !next.playoff) {
          const po = createPromotionPlayoff(next);
          if (po) {
            next.playoff = po;
          } else {
            resolveEndOfSeason(next);
          }
        }
      } else if (mode === 'playoff') {
        simulatePlayoffStage(next, finishedMatch);
        if (next.playoff?.stage === 'done') {
          resolveEndOfSeason(next);
        }
      } else if (mode === 'cup' && cupKey) {
        playOrSimCupRound(next, cupKey, finishedMatch);
      }
      return next;
    });
    setLiveMatchContext(null);
  };

  const handlePlayCupMatchLive = (cupKey, cupMatch) => {
    const cup = career?.cups?.[cupKey];
    if (!cup || !cupMatch) return;
    const home =
      career.tier1.clubs.find((c) => c.id === cupMatch.homeId) ||
      career.tier2.clubs.find((c) => c.id === cupMatch.homeId) ||
      cup.externalClubs?.find((c) => c.id === cupMatch.homeId);
    const away =
      career.tier1.clubs.find((c) => c.id === cupMatch.awayId) ||
      career.tier2.clubs.find((c) => c.id === cupMatch.awayId) ||
      cup.externalClubs?.find((c) => c.id === cupMatch.awayId);
    if (!home || !away) return;

    const live = createLiveMatch(cupMatch, home, away, {
      isKnockout: true,
      userClubId: career.userClubId,
      autoSubsForUser: Boolean(career.autoSubs),
      label: `${cup.name} · ${cup.stageNames[cup.stageIndex]}`,
    });
    setLiveMatchContext({ match: live, mode: 'cup', cupKey });
  };

  const handleSimCupRound = (cupKey) => {
    setCareer((prev) => {
      const next = structuredClone(prev);
      playOrSimCupRound(next, cupKey, null);
      return next;
    });
    setNotice('Ronda de copa simulada.');
  };

  const handlePlayUserPlayoffMatch = (poMatch) => {
    const home = career.tier2.clubs.find((c) => c.id === poMatch.homeId);
    const away = career.tier2.clubs.find((c) => c.id === poMatch.awayId);
    if (!home || !away) return;
    const live = createLiveMatch(poMatch, home, away, {
      isKnockout: true,
      userClubId: career.userClubId,
      autoSubsForUser: Boolean(career.autoSubs),
      label: `Reducido de Ascenso · ${career.playoff.stage === 'semis' ? 'Semifinal' : 'Final'}`,
    });
    setLiveMatchContext({ match: live, mode: 'playoff' });
  };

  const handleSimPlayoffStage = () => {
    setCareer((prev) => {
      const next = structuredClone(prev);
      simulatePlayoffStage(next, null);
      if (next.playoff?.stage === 'done') {
        resolveEndOfSeason(next);
      }
      return next;
    });
  };

  const handleFinalizeSeason = () => {
    setCareer((prev) => {
      const next = structuredClone(prev);
      resolveEndOfSeason(next);
      return next;
    });
  };

  const handleStartNextSeason = async () => {
    const pool = await loadContinentClubsPool(career.continent, career.countryCode);
    setCareer((prev) => {
      const next = structuredClone(prev);
      startNextSeason(next, pool);
      return next;
    });
    setActiveTab('home');
    setNotice('¡Comenzó la nueva temporada!');
  };

  const marketListings = useMemo(() => {
    if (!marketCountryData || !career) return [];
    const div = marketTier === 1 ? marketCountryData.tier1 : marketCountryData.tier2;
    if (!div) return [];
    const q = marketSearch.trim().toLowerCase();
    const list = [];

    for (const club of div.clubs) {
      if (club.id === career.userClubId) continue;
      for (const p of club.players) {
        if (marketPosFilter !== 'ALL') {
          if (ROLE_META[marketPosFilter]) {
            if (p.role !== marketPosFilter) continue;
          } else if (p.pos !== marketPosFilter) {
            continue;
          }
        }
        if (q && !p.name.toLowerCase().includes(q) && !club.name.toLowerCase().includes(q)) {
          continue;
        }
        list.push({
          player: p,
          club,
          countryName:
            futbolIndex?.countries?.find((c) => c.code === marketCountryCode)?.name ||
            career.countryName,
        });
      }
    }
    return list.sort((a, b) => b.player.ovr - a.player.ovr).slice(0, 60);
  }, [marketCountryData, marketTier, marketSearch, marketPosFilter, career, futbolIndex, marketCountryCode]);

  const openNegotiation = (item) => {
    setNegotiationTarget(item);
    setOfferValue(String(Math.round(item.player.value * 10.5) / 10));
    setNegotiationFeedback('');
  };

  const handleSendOffer = () => {
    if (!negotiationTarget || !userClub) return;
    const amount = Number(offerValue);
    if (!Number.isFinite(amount) || amount <= 0) {
      setNegotiationFeedback('Ingresá un monto válido.');
      return;
    }
    const res = evaluateTransferOffer({
      player: negotiationTarget.player,
      offerAmount: amount,
      buyerBudget: userClub.budget,
    });
    setNegotiationFeedback(res.message);

    if (res.status === 'accepted') {
      const sameCountry = marketCountryCode === career.countryCode;
      const sellerCountryMeta = futbolIndex?.countries?.find((c) => c.code === marketCountryCode);
      setCareer((prev) => {
        const next = structuredClone(prev);
        applyBuyTransfer(next, {
          buyerClubId: next.userClubId,
          sellerClubId: sameCountry ? negotiationTarget.club.id : null,
          player: { ...negotiationTarget.player, clubId: negotiationTarget.club.id },
          fee: res.fee,
          sellerCountryName: sameCountry ? null : negotiationTarget.countryName,
          sellerClubName: negotiationTarget.club.name,
          sellerClubShort: negotiationTarget.club.shortName,
          sellerCountryCode: marketCountryCode,
          sellerCountryFlag: sellerCountryMeta?.flag || '',
        });
        return next;
      });
      setNegotiationTarget(null);
      setNotice(res.message);
    } else if (res.status === 'counter' && res.counterFee) {
      setOfferValue(String(res.counterFee));
    }
  };

  const handleSellOwnPlayer = (player) => {
    if (!marketOpen) {
      setNotice('El mercado de pases está cerrado en esta fecha.');
      return;
    }
    const fee = generateSellOffer(player);
    setCareer((prev) => {
      const next = structuredClone(prev);
      const res = applySellTransfer(next, {
        clubId: next.userClubId,
        playerId: player.id,
        fee,
      });
      if (!res.ok) {
        setNotice(res.error);
        return prev;
      }
      setNotice(`Vendiste a ${player.name} por €${fee.toFixed(1)}M.`);
      return next;
    });
  };

  if (!career || !userClub) {
    return (
      <div className="dt-page">
        <ClubSelector
          savedCareers={savedCareers}
          isLoadingSaves={isLoadingSaves}
          onResumeCareer={handleResumeCareer}
          onDeleteCareer={handleDeleteCareer}
          onImportCareer={handleImportCareer}
          onStartCareer={handleStartCareer}
        />
      </div>
    );
  }

  if (liveMatchContext) {
    const round = userDivision.fixtures[career.currentRound] || [];
    const otherRoundMatches =
      liveMatchContext.mode === 'league'
        ? round
            .filter((m) => m.id !== liveMatchContext.match.fixtureId)
            .map((m) => {
              const h = userDivision.clubs.find((c) => c.id === m.homeId);
              const a = userDivision.clubs.find((c) => c.id === m.awayId);
              const sim = simulateInstantMatch(m, h, a, { isKnockout: false });
              return {
                id: m.id,
                homeName: h?.shortName || m.homeId,
                awayName: a?.shortName || m.awayId,
                homeGoals: sim.homeGoals,
                awayGoals: sim.awayGoals,
              };
            })
        : [];

    return (
      <div className="dt-page">
        <LiveMatchView
          initialLiveMatch={liveMatchContext.match}
          userClubId={career.userClubId}
          otherRoundMatches={otherRoundMatches}
          onToggleAutoSubs={(enabled) =>
            setCareer((prev) => ({ ...prev, autoSubs: Boolean(enabled) }))
          }
          onFinishMatch={handleFinishLiveMatch}
        />
      </div>
    );
  }

  const userStandingRow = userStandings.find((r) => r.clubId === career.userClubId);
  const starterIdSet = new Set(userClub.lineup.starters);
  const benchIdSet = new Set(userClub.lineup.bench);
  const playerMap = new Map(userClub.players.map((p) => [p.id, p]));
  const sortRoster = (list) =>
    [...list].sort((a, b) => {
      if (squadSort === 'fitness') return b.stamina - a.stamina || b.ovr - a.ovr;
      if (squadSort === 'mixed') {
        return (b.ovr * 0.65 + b.stamina * 0.35) - (a.ovr * 0.65 + a.stamina * 0.35);
      }
      if (squadSort === 'pos') {
        return (
          (ROLE_ORDER[a.role] ?? 99) - (ROLE_ORDER[b.role] ?? 99) ||
          b.ovr - a.ovr
        );
      }
      return b.ovr - a.ovr || b.stamina - a.stamina;
    });
  const benchPlayers = sortRoster(
    userClub.lineup.bench.map((id) => playerMap.get(id)).filter(Boolean)
  );
  const reservePlayers = sortRoster(
    userClub.players.filter((p) => !starterIdSet.has(p.id) && !benchIdSet.has(p.id))
  );

  return (
    <div className="dt-page">
      <div className="dt-topbar">
        <div className="dt-topbar__club">
          <ClubCrest
            logo={userClub.logo}
            colors={userClub.colors}
            shortName={userClub.shortName}
            size={44}
          />
          <div>
            <div className="dt-topbar__title-row">
              <h2>{userClub.name}</h2>
              <Badge variant="gold">
                <CountryFlag code={career.countryCode} flag={career.countryFlag} size={16} />
                <span>{userDivision.name}</span>
              </Badge>
            </div>
            <p className="dt-topbar__sub">
              DT: {career.managerName} · Temp. {career.seasonYear} · Posición #{userStandingRow?.pos || '-'} (
              {userStandingRow?.pts || 0} pts) · Caja: <strong>€{userClub.budget.toFixed(1)}M</strong>
            </p>
          </div>
        </div>

        <div className="dt-topbar__actions">
          <Badge
            variant={
              saveStatus === 'server'
                ? 'success'
                : saveStatus === 'browser'
                ? 'gold'
                : saveStatus === 'error'
                ? 'danger'
                : 'default'
            }
          >
            {saveStatus === 'server' && <Check size={13} />}
            <span>
              {saveStatus === 'saving'
                ? 'Guardando...'
                : saveStatus === 'server'
                ? 'Guardado en PC'
                : saveStatus === 'browser'
                ? 'Guardado local'
                : saveStatus === 'error'
                ? 'Error al guardar'
                : 'Auto-guardado'}
            </span>
          </Badge>
          <Button variant="felt" size="sm" onClick={handleManualSave}>
            <Save size={15} />
            <span>Guardar</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => exportCareerToJsonFile(career)}
            title="Descargar respaldo .json"
          >
            <Download size={15} />
            <span>Exportar</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setCareer(null);
              refreshSavedList();
            }}
          >
            <ArrowLeft size={15} />
            <span>Carreras</span>
          </Button>
          {onBackToHub && (
            <Button variant="secondary" size="sm" onClick={onBackToHub}>
              <Home size={15} />
              <span>Salón</span>
            </Button>
          )}
        </div>
      </div>

      <nav className="dt-tabs" aria-label="Secciones del club">
        {[
          { id: 'home', label: 'Inicio', icon: Calendar },
          { id: 'squad', label: 'Plantel y Táctica', icon: Users },
          { id: 'table', label: 'Tablas y Fixture', icon: Trophy },
          { id: 'cups', label: pendingCupMatch ? 'Copas (!)' : 'Copas', icon: Shield },
          { id: 'world', label: 'Mundo', icon: Globe },
          { id: 'market', label: 'Mercado Global', icon: ShoppingBag },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              className={`dt-tab ${activeTab === t.id ? 'is-active' : ''}`}
              onClick={() => setActiveTab(t.id)}
            >
              <Icon size={16} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </nav>

      {notice && (
        <div className="dt-alert" role="status">
          <span>{notice}</span>
          <button type="button" className="dt-alert__close" onClick={() => setNotice('')}>
            ×
          </button>
        </div>
      )}

      {activeTab === 'home' && (
        <div className="dt-home-grid">
          <div className="dt-home-main">
            {seasonFinished && !pendingCupMatch ? (
              <SeasonEndModal
                career={career}
                onPlayUserPlayoffMatch={handlePlayUserPlayoffMatch}
                onSimPlayoffStage={handleSimPlayoffStage}
                onFinalizeSeason={handleFinalizeSeason}
                onStartNextSeason={handleStartNextSeason}
              />
            ) : pendingCupMatch ? (
              <Card variant="felt">
                <CardHeader>
                  <div className="dt-row-between">
                    <div>
                      <Badge variant="gold">
                        {pendingCupMatch.cup.name} · {pendingCupMatch.stageLabel}
                      </Badge>
                      <CardTitle className="dt-on-dark-title">Partido de Copa</CardTitle>
                    </div>
                    <Badge variant="warn">Eliminación Directa</Badge>
                  </div>
                </CardHeader>
                <CardBody>
                  <div className="dt-next-match">
                    <div className="dt-next-match__sides">
                      <div className="dt-next-match__team">
                        <ClubCrest
                          logo={pendingCupMatch.homeClub?.logo}
                          colors={pendingCupMatch.homeClub?.colors}
                          shortName={pendingCupMatch.homeClub?.shortName}
                          size={48}
                        />
                        <strong>{pendingCupMatch.homeClub?.name}</strong>
                        <span>OVR {pendingCupMatch.homeClub?.ratings?.overall || pendingCupMatch.homeClub?.baseOvr} · Local</span>
                      </div>

                      <div className="dt-next-match__vs">VS</div>

                      <div className="dt-next-match__team">
                        <ClubCrest
                          logo={pendingCupMatch.awayClub?.logo}
                          colors={pendingCupMatch.awayClub?.colors}
                          shortName={pendingCupMatch.awayClub?.shortName}
                          size={48}
                        />
                        <strong>{pendingCupMatch.awayClub?.name}</strong>
                        <span>OVR {pendingCupMatch.awayClub?.ratings?.overall || pendingCupMatch.awayClub?.baseOvr} · Visitante</span>
                      </div>
                    </div>

                    <div className="dt-next-match__actions">
                      <Button
                        variant="primary"
                        size="lg"
                        onClick={() =>
                          handlePlayCupMatchLive(pendingCupMatch.cupKey, pendingCupMatch.match)
                        }
                      >
                        <Play size={18} />
                        <span>Jugar Copa en Vivo</span>
                      </Button>
                      <Button
                        variant="secondary"
                        size="md"
                        onClick={() => handleSimCupRound(pendingCupMatch.cupKey)}
                      >
                        <FastForward size={16} />
                        <span>Simular Ronda de Copa</span>
                      </Button>
                    </div>
                  </div>
                </CardBody>
              </Card>
            ) : (
              <Card variant="felt">
                <CardHeader>
                  <div className="dt-row-between">
                    <div>
                      <Badge variant="gold">
                        Fecha {career.currentRound + 1} de {userDivision.fixtures.length}
                      </Badge>
                      <CardTitle className="dt-on-dark-title">Próximo Partido</CardTitle>
                    </div>
                    <Badge variant={marketOpen ? 'success' : 'default'}>
                      {marketOpen ? 'Mercado Abierto' : 'Mercado Cerrado'}
                    </Badge>
                  </div>
                </CardHeader>
                <CardBody>
                  {nextUserFixture && nextOpponent ? (
                    <div className="dt-next-match">
                      <div className="dt-next-match__sides">
                        <div className="dt-next-match__team">
                          <ClubCrest
                            logo={
                              nextUserFixture.homeId === userClub.id
                                ? userClub.logo
                                : nextOpponent.logo
                            }
                            colors={
                              nextUserFixture.homeId === userClub.id
                                ? userClub.colors
                                : nextOpponent.colors
                            }
                            shortName={
                              nextUserFixture.homeId === userClub.id
                                ? userClub.shortName
                                : nextOpponent.shortName
                            }
                            size={48}
                          />
                          <strong>
                            {nextUserFixture.homeId === userClub.id
                              ? userClub.name
                              : nextOpponent.name}
                          </strong>
                          <span>
                            OVR{' '}
                            {nextUserFixture.homeId === userClub.id
                              ? userClub.ratings.overall
                              : nextOpponent.ratings.overall}{' '}
                            · Local
                          </span>
                        </div>

                        <div className="dt-next-match__vs">VS</div>

                        <div className="dt-next-match__team">
                          <ClubCrest
                            logo={
                              nextUserFixture.awayId === userClub.id
                                ? userClub.logo
                                : nextOpponent.logo
                            }
                            colors={
                              nextUserFixture.awayId === userClub.id
                                ? userClub.colors
                                : nextOpponent.colors
                            }
                            shortName={
                              nextUserFixture.awayId === userClub.id
                                ? userClub.shortName
                                : nextOpponent.shortName
                            }
                            size={48}
                          />
                          <strong>
                            {nextUserFixture.awayId === userClub.id
                              ? userClub.name
                              : nextOpponent.name}
                          </strong>
                          <span>
                            OVR{' '}
                            {nextUserFixture.awayId === userClub.id
                              ? userClub.ratings.overall
                              : nextOpponent.ratings.overall}{' '}
                            · Visitante
                          </span>
                        </div>
                      </div>

                      <div className="dt-next-match__actions">
                        <Button variant="primary" size="lg" onClick={handlePlayNextMatchLive}>
                          <Play size={18} />
                          <span>Jugar Partido en Vivo</span>
                        </Button>
                        <Button variant="secondary" size="md" onClick={handleQuickSimRound}>
                          <FastForward size={16} />
                          <span>Simular Fecha Rápido</span>
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <p>No hay partido pendiente en esta fecha.</p>
                  )}
                </CardBody>
              </Card>
            )}

            <Card>
              <CardHeader>
                <div className="dt-row-between">
                  <CardTitle>Tabla de {userDivision.name}</CardTitle>
                  <Badge variant="felt">Objetivo: {career.objective?.label}</Badge>
                </div>
              </CardHeader>
              <CardBody>
                <div className="dt-table-wrap">
                  <table className="dt-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Club</th>
                        <th>PJ</th>
                        <th>DG</th>
                        <th>Pts</th>
                      </tr>
                    </thead>
                    <tbody>
                      {userStandings.map((row) => (
                        <tr
                          key={row.clubId}
                          className={row.clubId === career.userClubId ? 'is-user' : ''}
                        >
                          <td className="mono-num">{row.pos}</td>
                          <td>
                            <span className="dt-table-club">
                              <ClubCrest
                                logo={row.logo}
                                colors={row.colors}
                                shortName={row.shortName}
                                size={22}
                              />
                              <span>{row.name}</span>
                            </span>
                          </td>
                          <td className="mono-num">{row.played}</td>
                          <td className="mono-num">{row.gd > 0 ? `+${row.gd}` : row.gd}</td>
                          <td className="mono-num">
                            <strong>{row.pts}</strong>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardBody>
            </Card>
          </div>

          <div className="dt-home-side">
            <Card>
              <CardHeader>
                <CardTitle>Estado del Plantel</CardTitle>
              </CardHeader>
              <CardBody>
                <div className="dt-stat-chips">
                  <div className="dt-stat-chip">
                    <span>OVR</span>
                    <strong>{userClub.ratings.overall}</strong>
                  </div>
                  <div className="dt-stat-chip">
                    <span>ATA</span>
                    <strong>{userClub.ratings.attack}</strong>
                  </div>
                  <div className="dt-stat-chip">
                    <span>MED</span>
                    <strong>{userClub.ratings.midfield}</strong>
                  </div>
                  <div className="dt-stat-chip">
                    <span>DEF</span>
                    <strong>{userClub.ratings.defense}</strong>
                  </div>
                  <div className="dt-stat-chip">
                    <span>QUÍM</span>
                    <strong>{userClub.ratings.chemistry}%</strong>
                  </div>
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardHeader>
                <div className="dt-row-between">
                  <CardTitle>Noticias de Liga</CardTitle>
                  <Newspaper size={18} />
                </div>
              </CardHeader>
              <CardBody>
                <ul className="dt-news-list" role="list">
                  {career.news.slice(0, 7).map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </CardBody>
            </Card>
          </div>
        </div>
      )}

      {activeTab === 'squad' && (
        <div className="dt-squad-grid">
          <Card>
            <CardHeader>
              <div className="dt-row-between">
                <div>
                  <CardTitle>Pizarra Táctica</CardTitle>
                  <CardSubtitle>
                    Tocá un jugador en la cancha y otro del banco/plantel para intercambiarlos.
                  </CardSubtitle>
                </div>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  <Button variant="secondary" size="sm" onClick={() => handleAutoLineup('ovr')}>
                    <RefreshCw size={15} />
                    <span>Mejor 11</span>
                  </Button>
                  <Button variant="gold" size="sm" onClick={() => handleAutoLineup('mixed')}>
                    <RefreshCw size={15} />
                    <span>Mixto</span>
                  </Button>
                  <Button variant="felt" size="sm" onClick={() => handleAutoLineup('fitness')}>
                    <RefreshCw size={15} />
                    <span>Por Físico</span>
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardBody>
              <div className="dt-tactics-controls">
                <label className="dt-field">
                  <span className="dt-label">Formación</span>
                  <select
                    className="dt-select"
                    value={userClub.tactics.formation}
                    onChange={(e) => handleFormationChange(e.target.value)}
                  >
                    {FORMATION_IDS.map((f) => (
                      <option key={f} value={f}>
                        {FORMATIONS[f].label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="dt-field">
                  <span className="dt-label">Mentalidad</span>
                  <select
                    className="dt-select"
                    value={userClub.tactics.mentality}
                    onChange={(e) =>
                      mutateUserClub((club) => {
                        club.tactics.mentality = e.target.value;
                      })
                    }
                  >
                    {Object.values(MENTALITIES).map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="dt-field">
                  <span className="dt-label">Presión</span>
                  <select
                    className="dt-select"
                    value={userClub.tactics.pressing}
                    onChange={(e) =>
                      mutateUserClub((club) => {
                        club.tactics.pressing = e.target.value;
                      })
                    }
                  >
                    {Object.values(PRESSING_STYLES).map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <PitchView
                club={userClub}
                selectedPlayerId={selectedSlot?.id || null}
                onSelectPlayer={handleSelectLineupPlayer}
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <div className="dt-row-between">
                <div>
                  <CardTitle>Suplentes y Plantel ({userClub.players.length})</CardTitle>
                  <CardSubtitle>
                    {selectedSlot
                      ? 'Ahora tocá el jugador de reemplazo para hacer el cambio.'
                      : 'Podés ordenar por estado físico para rotar a los más frescos.'}
                  </CardSubtitle>
                </div>
                <select
                  className="dt-select"
                  style={{ width: 'auto' }}
                  value={squadSort}
                  onChange={(e) => setSquadSort(e.target.value)}
                  aria-label="Ordenar plantel"
                >
                  <option value="ovr">Ordenar: Mejor OVR</option>
                  <option value="mixed">Ordenar: Mixto (OVR + Físico)</option>
                  <option value="fitness">Ordenar: Estado físico ↓</option>
                  <option value="pos">Ordenar: Posición</option>
                </select>
              </div>
            </CardHeader>
            <CardBody>
              <h4 className="dt-subhead">Banco de Suplentes (7)</h4>
              <div className="dt-roster-list">
                {benchPlayers.map((p, idx) => (
                  <div
                    key={p.id}
                    className={`dt-player-row ${selectedSlot?.id === p.id ? 'is-selected' : ''}`}
                  >
                    <button
                      type="button"
                      className="dt-player-row__pick"
                      onClick={() => handleSelectLineupPlayer(p.id, idx, 'bench')}
                    >
                      <Badge
                        variant="felt"
                        title={ROLE_META[p.role]?.label || POS_LABELS[p.pos]}
                      >
                        {p.role || POS_LABELS[p.pos]}
                      </Badge>
                      <div className="dt-player-row__info">
                        <strong>{p.name}</strong>
                        <span>
                          {p.age} años · €{p.value}M
                        </span>
                      </div>
                      <span
                        className={`dt-stam-pill mono-num ${
                          p.stamina >= 85 ? 'is-high' : p.stamina >= 65 ? 'is-mid' : 'is-low'
                        }`}
                      >
                        {p.stamina}%
                      </span>
                      <span className="dt-ovr-pill mono-num">{p.ovr}</span>
                    </button>
                  </div>
                ))}
              </div>

              <h4 className="dt-subhead">Reservas / No convocados ({reservePlayers.length})</h4>
              <div className="dt-roster-list">
                {reservePlayers.map((p) => {
                  const unavailable = p.suspendedRounds > 0 || p.injuredRounds > 0;
                  return (
                    <div
                      key={p.id}
                      className={`dt-player-row ${selectedSlot?.id === p.id ? 'is-selected' : ''}`}
                    >
                      <button
                        type="button"
                        className="dt-player-row__pick"
                        onClick={() => handleSelectLineupPlayer(p.id, -1, 'reserve')}
                      >
                        <Badge
                          variant={unavailable ? 'danger' : 'default'}
                          title={ROLE_META[p.role]?.label || POS_LABELS[p.pos]}
                        >
                          {p.role || POS_LABELS[p.pos]}
                        </Badge>
                        <div className="dt-player-row__info">
                          <strong>{p.name}</strong>
                          <span>
                            {p.injuredRounds > 0
                              ? `Lesionado (${p.injuredRounds} fechas)`
                              : p.suspendedRounds > 0
                              ? `Suspendido (${p.suspendedRounds} fechas)`
                              : `${p.age} años · €${p.value}M`}
                          </span>
                        </div>
                        <span
                          className={`dt-stam-pill mono-num ${
                            p.stamina >= 85 ? 'is-high' : p.stamina >= 65 ? 'is-mid' : 'is-low'
                          }`}
                        >
                          {p.stamina}%
                        </span>
                        <span className="dt-ovr-pill mono-num">{p.ovr}</span>
                      </button>
                      {marketOpen && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleSellOwnPlayer(p)}
                          title={`Vender por €${generateSellOffer(p).toFixed(1)}M`}
                        >
                          <DollarSign size={14} />
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardBody>
          </Card>
        </div>
      )}

      {activeTab === 'table' && viewedDivision && (
        <div className="dt-tables-layout">
          <Card>
            <CardHeader>
              <div className="dt-row-between">
                <div>
                  <CardTitle>{viewedDivision.name}</CardTitle>
                  <CardSubtitle>
                    {tableTierView === 1
                      ? `Top ${viewedDivision.continentalSpots || 4} Copas · Últimos ${
                          viewedDivision.relegationDirect || 2
                        } descienden`
                      : `1° asciende directo · Puestos ${
                          (viewedDivision.promotionDirect || 1) + 1
                        } al ${
                          (viewedDivision.promotionDirect || 1) +
                          (viewedDivision.promotionPlayoff || 4)
                        } juegan Reducido`}
                  </CardSubtitle>
                </div>
                <div className="dt-pill-group">
                  <button
                    type="button"
                    className={`dt-pill ${tableTierView === 1 ? 'is-active' : ''}`}
                    onClick={() => setTableTierView(1)}
                  >
                    <Trophy size={14} />
                    <span>1ª · {career.tier1.name}</span>
                  </button>
                  <button
                    type="button"
                    className={`dt-pill ${tableTierView === 2 ? 'is-active' : ''}`}
                    onClick={() => setTableTierView(2)}
                  >
                    <Shield size={14} />
                    <span>2ª · {career.tier2.name}</span>
                  </button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => openWorldTab('leagues')}
                  >
                    <Globe size={14} />
                    <span>Otras ligas</span>
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardBody>
              <div className="dt-table-wrap">
                <table className="dt-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Club</th>
                      <th>PJ</th>
                      <th>G</th>
                      <th>E</th>
                      <th>P</th>
                      <th>GF</th>
                      <th>GC</th>
                      <th>DG</th>
                      <th>Pts</th>
                      <th>Racha</th>
                    </tr>
                  </thead>
                  <tbody>
                    {viewedStandings.map((row) => {
                      const total = viewedStandings.length;
                      const zoneClass =
                        tableTierView === 1
                          ? row.pos <= (viewedDivision.continentalSpots || 4)
                            ? 'is-zone-up'
                            : row.pos > total - (viewedDivision.relegationDirect || 2)
                            ? 'is-zone-down'
                            : ''
                          : row.pos <= (viewedDivision.promotionDirect || 1)
                          ? 'is-zone-up'
                          : row.pos <=
                            (viewedDivision.promotionDirect || 1) +
                              (viewedDivision.promotionPlayoff || 4)
                          ? 'is-zone-playoff'
                          : '';

                      return (
                        <tr
                          key={row.clubId}
                          className={`${zoneClass} ${
                            row.clubId === career.userClubId ? 'is-user' : ''
                          }`}
                        >
                          <td className="mono-num">{row.pos}</td>
                          <td>
                            <span className="dt-table-club">
                              <ClubCrest
                                logo={row.logo}
                                colors={row.colors}
                                shortName={row.shortName}
                                size={22}
                              />
                              <span>{row.name}</span>
                            </span>
                          </td>
                          <td className="mono-num">{row.played}</td>
                          <td className="mono-num">{row.won}</td>
                          <td className="mono-num">{row.drawn}</td>
                          <td className="mono-num">{row.lost}</td>
                          <td className="mono-num">{row.gf}</td>
                          <td className="mono-num">{row.ga}</td>
                          <td className="mono-num">{row.gd > 0 ? `+${row.gd}` : row.gd}</td>
                          <td className="mono-num">
                            <strong>{row.pts}</strong>
                          </td>
                          <td>
                            <span className="dt-form-dots">
                              {row.form.map((f, i) => (
                                <span key={i} className={`dt-form-dot is-${f}`}>
                                  {f}
                                </span>
                              ))}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardBody>
          </Card>

          <div className="dt-leaders-grid">
            <Card>
              <CardHeader>
                <CardTitle>Goleadores</CardTitle>
              </CardHeader>
              <CardBody>
                {viewedLeaders.scorers.length === 0 ? (
                  <p className="dt-muted">Todavía no se registraron goles.</p>
                ) : (
                  <ul className="dt-leaders-list" role="list">
                    {viewedLeaders.scorers.slice(0, 8).map((p, i) => (
                      <li key={p.playerId}>
                        <span>
                          {i + 1}. <strong>{p.name}</strong> ({p.clubShort})
                        </span>
                        <Badge variant="gold">{p.goals} goles</Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </CardBody>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Asistidores</CardTitle>
              </CardHeader>
              <CardBody>
                {viewedLeaders.assisters.length === 0 ? (
                  <p className="dt-muted">Todavía no se registraron asistencias.</p>
                ) : (
                  <ul className="dt-leaders-list" role="list">
                    {viewedLeaders.assisters.slice(0, 8).map((p, i) => (
                      <li key={p.playerId}>
                        <span>
                          {i + 1}. <strong>{p.name}</strong> ({p.clubShort})
                        </span>
                        <Badge variant="felt">{p.assists} asist.</Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </CardBody>
            </Card>
          </div>
        </div>
      )}

      {activeTab === 'cups' && (
        <CupBracketView
          career={career}
          onPlayCupMatch={handlePlayCupMatchLive}
          onSimCupRound={handleSimCupRound}
        />
      )}

      {activeTab === 'world' && (
        <WorldHubView
          career={career}
          initialSubTab={worldSubTab}
          onSubTabChange={setWorldSubTab}
          isLoadingWorld={isInitializingWorld}
        />
      )}

      {activeTab === 'market' && (
        <div className="dt-market">
          <Card>
            <CardHeader>
              <div className="dt-row-between">
                <div>
                  <CardTitle>Mercado Global de Pases</CardTitle>
                  <CardSubtitle>
                    Buscá refuerzos en 1ª y 2ª División de cualquier país de América y Europa.
                  </CardSubtitle>
                </div>
                <div className="dt-pill-group">
                  <Badge variant={marketOpen ? 'success' : 'danger'}>
                    {marketOpen
                      ? `Ventana abierta · Caja €${userClub.budget.toFixed(1)}M`
                      : 'Ventana cerrada (abre al inicio y mitad de torneo)'}
                  </Badge>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => openWorldTab('transfers')}
                  >
                    <ArrowLeftRight size={14} />
                    <span>Tablero de fichajes ({(career.transfers || []).length})</span>
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardBody>
              <div className="dt-market-filters">
                <label className="dt-field">
                  <span className="dt-label">País</span>
                  <select
                    className="dt-select"
                    value={marketCountryCode}
                    onChange={(e) => setMarketCountryCode(e.target.value)}
                  >
                    {(futbolIndex?.countries || []).map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.flag} {c.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="dt-field">
                  <span className="dt-label">División</span>
                  <select
                    className="dt-select"
                    value={marketTier}
                    onChange={(e) => setMarketTier(Number(e.target.value))}
                  >
                    <option value={1}>1ª División</option>
                    <option value={2}>2ª División</option>
                  </select>
                </label>

                <label className="dt-field">
                  <span className="dt-label">Posición</span>
                  <select
                    className="dt-select"
                    value={marketPosFilter}
                    onChange={(e) => setMarketPosFilter(e.target.value)}
                  >
                    <option value="ALL">Todas las posiciones</option>
                    {ROLE_FILTER_GROUPS.map((grp) => (
                      <optgroup key={grp.label} label={grp.label}>
                        {grp.options.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </label>

                <label className="dt-field">
                  <span className="dt-label">Buscar jugador o club</span>
                  <div className="dt-search-wrap">
                    <Search size={15} />
                    <input
                      type="text"
                      className="dt-input"
                      placeholder="Ej: Messi, Yamal, River..."
                      value={marketSearch}
                      onChange={(e) => setMarketSearch(e.target.value)}
                    />
                  </div>
                </label>
              </div>

              <div className="dt-table-wrap">
                <table className="dt-table">
                  <thead>
                    <tr>
                      <th>Jugador</th>
                      <th>Pos</th>
                      <th>Edad</th>
                      <th>Club</th>
                      <th>OVR (Pot)</th>
                      <th>Valor</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {marketListings.map((item) => (
                      <tr key={`${item.club.id}-${item.player.id}`}>
                        <td>
                          <strong>{item.player.name}</strong>
                        </td>
                        <td>
                          <Badge
                            variant="felt"
                            title={ROLE_META[item.player.role]?.label || POS_LABELS[item.player.pos]}
                          >
                            {item.player.role || POS_LABELS[item.player.pos]}
                          </Badge>
                        </td>
                        <td className="mono-num">{item.player.age}</td>
                        <td>{item.club.name}</td>
                        <td className="mono-num">
                          <strong>{item.player.ovr}</strong> ({item.player.pot})
                        </td>
                        <td className="mono-num">€{item.player.value.toFixed(1)}M</td>
                        <td>
                          <Button
                            variant="primary"
                            size="sm"
                            disabled={!marketOpen}
                            onClick={() => openNegotiation(item)}
                          >
                            <ArrowLeftRight size={14} />
                            <span>Ofertar</span>
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardBody>
          </Card>
        </div>
      )}

      <Modal
        isOpen={Boolean(negotiationTarget)}
        onClose={() => setNegotiationTarget(null)}
        title={negotiationTarget ? `Negociar por ${negotiationTarget.player.name}` : ''}
      >
        {negotiationTarget && (
          <div className="dt-modal-prose">
            <p>
              <strong>Club actual:</strong> {negotiationTarget.club.name} ({negotiationTarget.countryName})
              <br />
              <strong>OVR / Potencial:</strong> {negotiationTarget.player.ovr} /{' '}
              {negotiationTarget.player.pot} · <strong>Edad:</strong> {negotiationTarget.player.age}
              <br />
              <strong>Valor de mercado:</strong> €{negotiationTarget.player.value.toFixed(1)}M ·{' '}
              <strong>Tu presupuesto:</strong> €{userClub.budget.toFixed(1)}M
            </p>
            <label className="dt-field">
              <span className="dt-label">Tu oferta en millones (€M)</span>
              <input
                type="number"
                step="0.1"
                min="0.2"
                className="dt-input"
                value={offerValue}
                onChange={(e) => setOfferValue(e.target.value)}
              />
            </label>
            {negotiationFeedback && (
              <div className="dt-alert" role="status">
                {negotiationFeedback}
              </div>
            )}
            <div className="dt-row-between">
              <Button variant="secondary" onClick={() => setNegotiationTarget(null)}>
                Cancelar
              </Button>
              <Button variant="primary" onClick={handleSendOffer}>
                Enviar Oferta
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
