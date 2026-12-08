import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  EyeOff,
  Flame,
  HelpCircle,
  Lightbulb,
  Lock,
  Send,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import {
  Card,
  CardBody,
  CardHeader,
  CardSubtitle,
  CardTitle,
} from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import {
  CHARACTER_CATEGORIES,
  SOLO_QUESTION_GROUPS,
  SOLO_QUESTIONS,
} from '../data/characters';
import {
  buildMaskedName,
  buildMultipleChoiceOptions,
  calculateSoloPoints,
  evaluateSoloQuestion,
  isCorrectGuess,
} from '../engine/matching';
import { playBasta, playReveal, playTick } from '../../../lib/sound';

export function SoloTurnScreen({
  card,
  cardIndex,
  totalCards,
  allCharacters = [],
  answerMode = 'text',
  hideCategory = false,
  currentStreak = 0,
  onCardComplete,
}) {
  const maxAttempts = answerMode === 'choices' ? 2 : 3;

  const [askedQuestions, setAskedQuestions] = useState({});
  const [activeGroup, setActiveGroup] = useState('all');
  const [hintsUsed, setHintsUsed] = useState(0);
  const [guessText, setGuessText] = useState('');
  const [attemptsLeft, setAttemptsLeft] = useState(maxAttempts);
  const [wrongChoiceIds, setWrongChoiceIds] = useState([]);
  const [feedback, setFeedback] = useState('');
  const [resolved, setResolved] = useState(null);

  const categoryLabel =
    CHARACTER_CATEGORIES.find((c) => c.id === card.category)?.label || 'Misterio';

  const allHints = useMemo(() => {
    const written = (card.hints || []).map((text, idx) => ({
      label: `Pista ${idx + 1}`,
      text,
      isMasked: false,
    }));
    written.push({
      label: 'Letras del nombre',
      text: buildMaskedName(card.name),
      isMasked: true,
    });
    return written;
  }, [card]);

  const choices = useMemo(
    () =>
      answerMode === 'choices'
        ? buildMultipleChoiceOptions(card, allCharacters, 4)
        : [],
    [answerMode, card, allCharacters]
  );

  const pointsPreview = calculateSoloPoints({
    guessed: true,
    hintsUsed,
    hiddenCategory: hideCategory,
    streakBefore: currentStreak,
  });

  const askedCount = Object.keys(askedQuestions).length;
  const yesAnswers = SOLO_QUESTIONS.filter((q) => askedQuestions[q.id] === true);
  const noAnswers = SOLO_QUESTIONS.filter((q) => askedQuestions[q.id] === false);

  const handleAskQuestion = (question) => {
    if (resolved || askedQuestions[question.id] !== undefined) return;
    playTick();
    const answer = evaluateSoloQuestion(question, card);
    setAskedQuestions((prev) => ({
      ...prev,
      [question.id]: answer,
    }));
  };

  const resolveWin = () => {
    const breakdown = calculateSoloPoints({
      guessed: true,
      hintsUsed,
      hiddenCategory: hideCategory,
      streakBefore: currentStreak,
    });
    playReveal();
    setResolved({
      guessed: true,
      points: breakdown.total,
      breakdown,
    });
  };

  const resolveLoss = () => {
    playBasta();
    setResolved({
      guessed: false,
      points: 0,
      breakdown: { total: 0, base: 0, mysteryBonus: 0, streakBonus: 0 },
    });
  };

  const handleGuessSubmit = (event) => {
    event.preventDefault();
    if (resolved || !guessText.trim()) return;

    if (isCorrectGuess(guessText, card)) {
      resolveWin();
      return;
    }

    const nextAttempts = attemptsLeft - 1;
    setAttemptsLeft(nextAttempts);
    const attempted = guessText.trim();
    setGuessText('');

    if (nextAttempts <= 0) {
      resolveLoss();
    } else {
      playTick();
      setFeedback(
        `No era "${attempted}". Te ${
          nextAttempts === 1 ? 'queda 1 intento' : `quedan ${nextAttempts} intentos`
        }.`
      );
    }
  };

  const handleChoicePick = (option) => {
    if (resolved || wrongChoiceIds.includes(option.id)) return;

    if (option.id === card.id) {
      resolveWin();
      return;
    }

    const nextAttempts = attemptsLeft - 1;
    setWrongChoiceIds((prev) => [...prev, option.id]);
    setAttemptsLeft(nextAttempts);

    if (nextAttempts <= 0) {
      resolveLoss();
    } else {
      playTick();
      setFeedback(
        `No era "${option.name}". Te queda ${nextAttempts} ${
          nextAttempts === 1 ? 'intento' : 'intentos'
        }.`
      );
    }
  };

  const handleGiveUp = () => {
    if (resolved) return;
    resolveLoss();
  };

  if (resolved) {
    return (
      <div className="qs-center-stage">
        <Card className="qs-result-card">
          <div className="qs-meta-row">
            <Badge variant={resolved.guessed ? 'success' : 'danger'}>
              {resolved.guessed ? (
                <>
                  <Check size={14} aria-hidden="true" />
                  <span>¡Correcto!</span>
                </>
              ) : (
                <>
                  <XCircle size={14} aria-hidden="true" />
                  <span>Sin acierto</span>
                </>
              )}
            </Badge>
            <Badge variant="gold">+{resolved.points} pts</Badge>
            {resolved.guessed && resolved.breakdown?.mysteryBonus > 0 && (
              <Badge variant="felt">+{resolved.breakdown.mysteryBonus} Misterio</Badge>
            )}
            {resolved.guessed && resolved.breakdown?.streakBonus > 0 && (
              <Badge variant="gold">
                <Flame size={13} aria-hidden="true" />
                <span>+{resolved.breakdown.streakBonus} Racha</span>
              </Badge>
            )}
          </div>

          <p className="qs-eyebrow">El personaje secreto era:</p>
          <h2 className="qs-big-name">{card.name}</h2>
          <p className="qs-privacy-hint">
            Categoría: <strong>{categoryLabel}</strong> · Preguntas hechas:{' '}
            <strong className="mono-num">{askedCount}</strong> · Pistas usadas:{' '}
            <strong className="mono-num">{hintsUsed}</strong>
          </p>

          {(card.hints || []).length > 0 && (
            <ul className="qs-result-hints" aria-label="Pistas del personaje">
              {card.hints.map((hint, idx) => (
                <li key={idx}>
                  <strong>Pista {idx + 1}:</strong> {hint}
                </li>
              ))}
            </ul>
          )}

          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={() =>
              onCardComplete({
                cardName: card.name,
                categoryLabel,
                guessed: resolved.guessed,
                points: resolved.points,
                questionsAsked: askedCount,
                hintsUsed,
              })
            }
          >
            <span>
              {cardIndex + 1 < totalCards
                ? 'Siguiente personaje'
                : 'Ver resultado final'}
            </span>
            <ArrowRight size={19} />
          </Button>
        </Card>
      </div>
    );
  }

  const groupsToRender =
    activeGroup === 'all'
      ? SOLO_QUESTION_GROUPS
      : SOLO_QUESTION_GROUPS.filter((g) => g.id === activeGroup);

  return (
    <div className="qs-solo-wrap">
      <Card variant="felt" className="qs-solo-mystery-banner">
        <div className="qs-solo-mystery-banner__inner">
          <div>
            <div className="qs-meta-row" style={{ justifyContent: 'flex-start' }}>
              <Badge variant="gold">
                Tarjeta {cardIndex + 1} de {totalCards}
              </Badge>
              {hideCategory ? (
                <Badge variant="default">
                  <EyeOff size={13} aria-hidden="true" />
                  <span>Categoría oculta · Misterio (+20 pts)</span>
                </Badge>
              ) : (
                <Badge variant="default">Categoría: {categoryLabel}</Badge>
              )}
              <Badge variant="success">En juego: {pointsPreview.total} pts</Badge>
              {currentStreak >= 2 && (
                <Badge variant="gold">
                  <Flame size={13} aria-hidden="true" />
                  <span>Racha x{currentStreak} (+10 pts)</span>
                </Badge>
              )}
            </div>
            <h2 className="qs-solo-mystery-title">¿Quién soy?</h2>
            <p className="qs-solo-mystery-sub">
              Hacé preguntas de Sí o No gratis para ir descartando opciones, o destrabá
              pistas progresivas cuando necesites un empujón.
            </p>
          </div>
          <div className="qs-solo-qmark" aria-hidden="true">
            ?
          </div>
        </div>
      </Card>

      <div className="qs-solo-grid">
        <Card>
          <CardHeader>
            <div className="qs-section-head">
              <div>
                <CardTitle>Preguntas de Sí o No</CardTitle>
                <CardSubtitle>
                  Consultá gratis todas las que quieras para deducir el personaje.
                </CardSubtitle>
              </div>
              <Badge variant="felt">
                <span className="mono-num">
                  {askedCount}/{SOLO_QUESTIONS.length}
                </span>
              </Badge>
            </div>
          </CardHeader>
          <CardBody>
            {askedCount > 0 && (
              <div className="qs-deduction-strip" aria-live="polite">
                <span className="qs-deduction-title">Lo que ya sabés:</span>
                <div className="qs-deduction-pills">
                  {yesAnswers.map((q) => (
                    <span key={q.id} className="qs-deduction-pill is-yes">
                      <Check size={12} aria-hidden="true" />
                      <span>{q.shortLabel}</span>
                    </span>
                  ))}
                  {noAnswers.map((q) => (
                    <span key={q.id} className="qs-deduction-pill is-no">
                      <X size={12} aria-hidden="true" />
                      <span>No {q.shortLabel.toLowerCase()}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="qs-q-tabs" role="tablist" aria-label="Filtrar preguntas">
              <button
                type="button"
                role="tab"
                aria-selected={activeGroup === 'all'}
                className={`qs-q-tab ${activeGroup === 'all' ? 'is-active' : ''}`}
                onClick={() => setActiveGroup('all')}
              >
                Todas ({SOLO_QUESTIONS.length})
              </button>
              {SOLO_QUESTION_GROUPS.map((group) => {
                const groupQs = SOLO_QUESTIONS.filter((q) => q.group === group.id);
                const groupAsked = groupQs.filter(
                  (q) => askedQuestions[q.id] !== undefined
                ).length;
                return (
                  <button
                    key={group.id}
                    type="button"
                    role="tab"
                    aria-selected={activeGroup === group.id}
                    className={`qs-q-tab ${activeGroup === group.id ? 'is-active' : ''}`}
                    onClick={() => setActiveGroup(group.id)}
                  >
                    {group.label}
                    {groupAsked > 0 ? ` (${groupAsked}/${groupQs.length})` : ''}
                  </button>
                );
              })}
            </div>

            <div className="qs-q-groups-wrap">
              {groupsToRender.map((group) => {
                const groupQuestions = SOLO_QUESTIONS.filter((q) => q.group === group.id);
                return (
                  <div key={group.id} className="qs-q-group-block">
                    {activeGroup === 'all' && (
                      <h4 className="qs-q-group-title">{group.label}</h4>
                    )}
                    <div className="qs-questions-grid">
                      {groupQuestions.map((q) => {
                        const answer = askedQuestions[q.id];
                        const isAsked = answer !== undefined;

                        return (
                          <button
                            key={q.id}
                            type="button"
                            disabled={isAsked}
                            className={`qs-question-btn ${
                              isAsked ? (answer ? 'is-yes' : 'is-no') : ''
                            }`}
                            onClick={() => handleAskQuestion(q)}
                          >
                            <span className="qs-question-btn__text">{q.label}</span>
                            {isAsked && (
                              <Badge variant={answer ? 'success' : 'danger'}>
                                {answer ? (
                                  <>
                                    <Check size={13} aria-hidden="true" />
                                    <span>SÍ</span>
                                  </>
                                ) : (
                                  <>
                                    <X size={13} aria-hidden="true" />
                                    <span>NO</span>
                                  </>
                                )}
                              </Badge>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardBody>
        </Card>

        <div className="qs-setup-side">
          <Card>
            <CardHeader>
              <div className="qs-section-head">
                <div>
                  <CardTitle>Pistas progresivas</CardTitle>
                  <CardSubtitle>
                    Cada pista destrabada resta 20 pts del puntaje base.
                  </CardSubtitle>
                </div>
                <Badge variant="success">En juego: {pointsPreview.total} pts</Badge>
              </div>
            </CardHeader>
            <CardBody>
              <div className="qs-hints-head">
                <div className="qs-hint-pips" aria-label={`${hintsUsed} de ${allHints.length} pistas usadas`}>
                  {allHints.map((_, idx) => (
                    <span
                      key={idx}
                      className={`qs-hint-pip ${idx < hintsUsed ? 'is-used' : ''}`}
                    />
                  ))}
                  <span className="qs-hint-pips-text mono-num">
                    {hintsUsed}/{allHints.length}
                  </span>
                </div>

                <Button
                  variant="secondary"
                  size="sm"
                  disabled={hintsUsed >= allHints.length}
                  onClick={() => {
                    playTick();
                    setHintsUsed((prev) => Math.min(allHints.length, prev + 1));
                  }}
                >
                  <HelpCircle size={15} />
                  <span>
                    {hintsUsed >= allHints.length
                      ? 'Todas visibles'
                      : 'Pedir pista (-20 pts)'}
                  </span>
                </Button>
              </div>

              <div className="qs-hints-stack">
                {allHints.map((hint, idx) => {
                  const unlocked = idx < hintsUsed;
                  return (
                    <div
                      key={hint.label}
                      className={`qs-hint-row ${unlocked ? 'is-unlocked' : 'is-locked'}`}
                    >
                      <div className="qs-hint-row__head">
                        <span className="qs-hint-row__label">
                          {unlocked ? (
                            <Lightbulb size={14} aria-hidden="true" />
                          ) : (
                            <Lock size={14} aria-hidden="true" />
                          )}
                          <span>{hint.label}</span>
                        </span>
                        {!unlocked && (
                          <span className="qs-hint-row__locked-tag">Bloqueada</span>
                        )}
                      </div>
                      {unlocked && (
                        <p
                          className={
                            hint.isMasked
                              ? 'qs-masked-name mono-num'
                              : 'qs-hint-row__text'
                          }
                        >
                          {hint.text}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <div className="qs-section-head">
                <div>
                  <CardTitle>Arriesgar respuesta</CardTitle>
                  <CardSubtitle>
                    {answerMode === 'choices'
                      ? 'Elegí quién es entre las 4 opciones.'
                      : 'No hace falta escribir tildes ni mayúsculas exactas.'}
                  </CardSubtitle>
                </div>
                <Badge variant={attemptsLeft === 1 ? 'danger' : 'gold'}>
                  {attemptsLeft} {attemptsLeft === 1 ? 'intento' : 'intentos'}
                </Badge>
              </div>
            </CardHeader>
            <CardBody>
              {answerMode === 'choices' ? (
                <div className="qs-guess-form">
                  <div className="qs-choices-grid">
                    {choices.map((opt) => {
                      const isWrong = wrongChoiceIds.includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={isWrong}
                          className={`qs-choice-btn ${isWrong ? 'is-wrong' : ''}`}
                          onClick={() => handleChoicePick(opt)}
                        >
                          <Sparkles size={15} aria-hidden="true" />
                          <span>{opt.name}</span>
                        </button>
                      );
                    })}
                  </div>
                  {feedback && (
                    <p className="qs-guess-feedback" role="alert">
                      {feedback}
                    </p>
                  )}
                  <div className="qs-guess-actions">
                    <Button type="button" variant="ghost" onClick={handleGiveUp}>
                      Me rindo
                    </Button>
                  </div>
                </div>
              ) : (
                <form className="qs-guess-form" onSubmit={handleGuessSubmit}>
                  <label htmlFor="solo-guess-input" className="sr-only">
                    Escribí tu respuesta
                  </label>
                  <input
                    id="solo-guess-input"
                    type="text"
                    autoComplete="off"
                    className="qs-input qs-input--lg"
                    value={guessText}
                    placeholder="Escribí el nombre..."
                    onChange={(e) => setGuessText(e.target.value)}
                  />
                  {feedback && (
                    <p className="qs-guess-feedback" role="alert">
                      {feedback}
                    </p>
                  )}
                  <div className="qs-guess-actions">
                    <Button type="button" variant="ghost" onClick={handleGiveUp}>
                      Me rindo
                    </Button>
                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      disabled={!guessText.trim()}
                    >
                      <Send size={17} />
                      <span>Adivinar</span>
                    </Button>
                  </div>
                </form>
              )}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
