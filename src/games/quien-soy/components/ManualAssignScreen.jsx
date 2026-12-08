import { useState } from 'react';
import { ArrowRight, Lock, Sparkles } from 'lucide-react';
import {
  Card,
  CardBody,
  CardHeader,
  CardSubtitle,
  CardTitle,
} from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { PassDeviceScreen } from '../../../components/PassDeviceScreen/PassDeviceScreen';
import { CHARACTER_CATEGORIES, CHARACTERS } from '../data/characters';

export function ManualAssignScreen({ pairs, onComplete }) {
  const [stepIdx, setStepIdx] = useState(0);
  const [unlocked, setUnlocked] = useState(false);
  const [customName, setCustomName] = useState('');
  const [categoryLabel, setCategoryLabel] = useState('Personalizado');
  const [assignedCards, setAssignedCards] = useState({});

  const currentPair = pairs[stepIdx];
  if (!currentPair) return null;

  if (!unlocked) {
    return (
      <PassDeviceScreen
        playerName={currentPair.author.name}
        roundLabel={`Tarjeta ${stepIdx + 1} de ${pairs.length}`}
        contextBadge={`Para: ${currentPair.target.name}`}
        hint={`Vas a escribir el personaje secreto que tendrá que adivinar ${currentPair.target.name}. ¡Que no mire la pantalla!`}
        buttonLabel={`Soy ${currentPair.author.name}, escribir tarjeta`}
        onReady={() => setUnlocked(true)}
      />
    );
  }

  const handleSuggest = () => {
    const sample = CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)];
    const catObj = CHARACTER_CATEGORIES.find((c) => c.id === sample.category);
    setCustomName(sample.name);
    setCategoryLabel(catObj ? catObj.label : 'Del mazo');
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = customName.trim();
    if (!trimmed) return;

    const card = {
      id: `manual_${currentPair.key}_${Date.now()}`,
      name: trimmed,
      categoryLabel,
      hints: [],
      isManual: true,
    };

    const nextAssigned = {
      ...assignedCards,
      [currentPair.key]: card,
    };

    if (stepIdx + 1 < pairs.length) {
      setAssignedCards(nextAssigned);
      setCustomName('');
      setCategoryLabel('Personalizado');
      setUnlocked(false);
      setStepIdx((prev) => prev + 1);
    } else {
      onComplete(nextAssigned);
    }
  };

  return (
    <div className="qs-center-stage">
      <Card>
        <CardHeader>
          <div className="qs-section-head">
            <div>
              <CardTitle>Asignación secreta</CardTitle>
              <CardSubtitle>
                {currentPair.author.name} elige el personaje de{' '}
                <strong>{currentPair.target.name}</strong>.
              </CardSubtitle>
            </div>
            <Badge variant="felt">
              {stepIdx + 1}/{pairs.length}
            </Badge>
          </div>
        </CardHeader>
        <CardBody>
          <form className="qs-manual-form" onSubmit={handleSubmit}>
            <div className="qs-field-block">
              <label htmlFor="manual-character-input" className="qs-field-label">
                Personaje o cosa secreta
              </label>
              <input
                id="manual-character-input"
                type="text"
                autoFocus
                autoComplete="off"
                maxLength={40}
                className="qs-input qs-input--lg"
                value={customName}
                placeholder="Ej: Lionel Messi, Mafalda, Un tenedor..."
                onChange={(e) => setCustomName(e.target.value)}
              />
            </div>

            <div className="qs-field-block">
              <label htmlFor="manual-category-input" className="qs-field-label">
                Categoría orientativa (opcional)
              </label>
              <input
                id="manual-category-input"
                type="text"
                maxLength={28}
                className="qs-input"
                value={categoryLabel}
                placeholder="Ej: Deportes, Ficción, Objeto..."
                onChange={(e) => setCategoryLabel(e.target.value)}
              />
            </div>

            <p className="qs-manual-tip">
              No hace falta escribir pistas: durante el turno podrán marcar si dieron
              pistas en voz alta.
            </p>

            <div className="qs-manual-actions">
              <Button type="button" variant="secondary" size="md" onClick={handleSuggest}>
                <Sparkles size={16} />
                <span>Sugerir del mazo</span>
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={!customName.trim()}
              >
                <Lock size={17} />
                <span>Guardar en secreto</span>
                <ArrowRight size={18} />
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
