import { EyeOff, ArrowRight } from 'lucide-react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import './PassDeviceScreen.css';

export function PassDeviceScreen({
  playerName,
  roundLabel,
  contextBadge,
  hint = 'Asegurate de que nadie más esté mirando la pantalla antes de empezar.',
  buttonLabel = 'Ya tengo el dispositivo, empezar turno',
  onReady,
}) {
  return (
    <div className="pass-screen">
      <Card className="pass-screen__card">
        <div className="pass-screen__shield" aria-hidden="true">
          <EyeOff size={30} />
        </div>

        {(roundLabel || contextBadge) && (
          <div className="pass-screen__meta">
            {roundLabel && <Badge variant="felt">{roundLabel}</Badge>}
            {contextBadge && <Badge variant="gold">{contextBadge}</Badge>}
          </div>
        )}

        <p className="pass-screen__eyebrow">Pasale el dispositivo a</p>
        <h2 className="pass-screen__player">{playerName}</h2>
        <p className="pass-screen__hint">{hint}</p>

        <Button variant="primary" size="lg" fullWidth onClick={onReady}>
          <span>{buttonLabel}</span>
          <ArrowRight size={20} />
        </Button>
      </Card>
    </div>
  );
}
