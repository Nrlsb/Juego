import { Building2, Coins, Home, ShieldAlert } from 'lucide-react';
import { Modal } from '../../../components/ui/Modal';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { COLOR_GROUPS } from '../data/board';
import {
  canBuildHouse,
  canMortgage,
  canSellHouse,
  canUnmortgage,
  getHouseCost,
  getMortgageValue,
  getUnmortgageCost,
  hasColorMonopoly,
  isOwnableSpace,
} from '../engine/rules';
import { BuildingIcons, PropertyDeedArt } from './MonopolyArt';

export function PropertyModal({
  space,
  propertiesState,
  players,
  currentPlayer,
  canManageNow,
  onClose,
  onBuildHouse,
  onSellHouse,
  onMortgage,
  onUnmortgage,
}) {
  if (!space) return null;

  const prop = propertiesState[space.id];
  const owner = prop?.ownerId
    ? players.find((p) => p.id === prop.ownerId)
    : null;
  const groupInfo = space.group ? COLOR_GROUPS[space.group] : null;
  const isOwnerActive =
    canManageNow &&
    currentPlayer &&
    currentPlayer.type === 'human' &&
    owner?.id === currentPlayer.id;

  const ownable = isOwnableSpace(space);
  const houses = prop?.houses || 0;
  const hasMonopoly =
    owner && space.type === 'street'
      ? hasColorMonopoly(owner.id, space.group, propertiesState)
      : false;

  const houseCost = getHouseCost(space);
  const mortgageVal = getMortgageValue(space);
  const unmortgageCost = getUnmortgageCost(space);

  return (
    <Modal isOpen={Boolean(space)} onClose={onClose} title={space.name}>
      <div className="mp-prop-modal">
        <PropertyDeedArt space={space} />

        {groupInfo && (
          <div
            className="mp-prop-banner"
            style={{ backgroundColor: groupInfo.hex }}
          >
            <span>Grupo {groupInfo.name}</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <BuildingIcons houses={houses} />
              {hasMonopoly && <Badge variant="gold">Monopolio completo</Badge>}
            </div>
          </div>
        )}

        {!ownable && (
          <div className="mp-prop-info">
            <p>
              {space.type === 'go' &&
                'Casilla de Salida: cada vez que pasás o caés aquí cobrás $200.'}
              {space.type === 'jail' &&
                'Cárcel / Visitas: si solo caés aquí, estás de visita. Si te envían preso, necesitás sacar dobles, pagar $50 o usar un pase libre.'}
              {space.type === 'free_parking' &&
                'Estacionamiento Libre: si el pozo está activado, quien cae aquí se lleva todo lo recaudado en multas e impuestos.'}
              {space.type === 'go_to_jail' &&
                'Te envía directo a la Cárcel sin pasar por la Salida ni cobrar $200.'}
              {space.type === 'tax' &&
                `Impuesto de la ciudad: al caer aquí pagás $${space.amount}.`}
              {space.type === 'chance' &&
                `Casilla de ${space.name}: robás una tarjeta sorpresa con premio, multa o movimiento.`}
            </p>
          </div>
        )}

        {ownable && (
          <>
            <div className="mp-prop-meta-row">
              <Badge variant="gold">Precio: ${space.price}</Badge>
              {owner ? (
                <Badge variant="felt">Dueño: {owner.name}</Badge>
              ) : (
                <Badge variant="success">Disponible para comprar</Badge>
              )}
              {prop?.mortgaged && <Badge variant="danger">Hipotecada</Badge>}
            </div>

            {space.type === 'street' && (
              <div className="mp-rent-table">
                <h4>Tabla de alquileres</h4>
                <ul>
                  <li className={houses === 0 && !hasMonopoly ? 'is-current' : ''}>
                    <span>Alquiler base</span>
                    <strong className="mono-num">${space.rents[0]}</strong>
                  </li>
                  <li className={houses === 0 && hasMonopoly ? 'is-current' : ''}>
                    <span>Con color completo (sin casas)</span>
                    <strong className="mono-num">${space.rents[0] * 2}</strong>
                  </li>
                  {[1, 2, 3, 4].map((n) => (
                    <li key={n} className={houses === n ? 'is-current' : ''}>
                      <span>
                        Con {n} {n === 1 ? 'casa' : 'casas'}
                      </span>
                      <strong className="mono-num">${space.rents[n]}</strong>
                    </li>
                  ))}
                  <li className={houses === 5 ? 'is-current' : ''}>
                    <span>Con Hotel</span>
                    <strong className="mono-num">${space.rents[5]}</strong>
                  </li>
                </ul>
                <p className="mp-prop-subnote">
                  Costo por casa / hotel: <strong className="mono-num">${houseCost}</strong> ·
                  Valor hipoteca: <strong className="mono-num">${mortgageVal}</strong>
                </p>
              </div>
            )}

            {space.type === 'station' && (
              <div className="mp-rent-table">
                <h4>Alquiler según estaciones</h4>
                <ul>
                  <li>
                    <span>1 estación</span>
                    <strong className="mono-num">$25</strong>
                  </li>
                  <li>
                    <span>2 estaciones</span>
                    <strong className="mono-num">$50</strong>
                  </li>
                  <li>
                    <span>3 estaciones</span>
                    <strong className="mono-num">$100</strong>
                  </li>
                  <li>
                    <span>4 estaciones</span>
                    <strong className="mono-num">$200</strong>
                  </li>
                </ul>
              </div>
            )}

            {space.type === 'utility' && (
              <div className="mp-rent-table">
                <h4>Alquiler según dados</h4>
                <ul>
                  <li>
                    <span>1 servicio</span>
                    <strong>4 × suma de dados</strong>
                  </li>
                  <li>
                    <span>2 servicios</span>
                    <strong>10 × suma de dados</strong>
                  </li>
                </ul>
              </div>
            )}

            {isOwnerActive && (
              <div className="mp-prop-manage">
                <h4>Gestionar tu propiedad</h4>
                <div className="mp-prop-manage__btns">
                  {space.type === 'street' && (
                    <>
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={!canBuildHouse(currentPlayer, space.id, propertiesState)}
                        onClick={() => onBuildHouse(space.id)}
                      >
                        <Building2 size={15} />
                        <span>
                          {houses === 4 ? `Hotel ($${houseCost})` : `Construir casa ($${houseCost})`}
                        </span>
                      </Button>

                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={!canSellHouse(currentPlayer, space.id, propertiesState)}
                        onClick={() => onSellHouse(space.id)}
                      >
                        <Home size={15} />
                        <span>Vender casa (+${Math.floor(houseCost / 2)})</span>
                      </Button>
                    </>
                  )}

                  {!prop?.mortgaged ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={!canMortgage(currentPlayer, space.id, propertiesState)}
                      onClick={() => onMortgage(space.id)}
                    >
                      <ShieldAlert size={15} />
                      <span>Hipotecar (+${mortgageVal})</span>
                    </Button>
                  ) : (
                    <Button
                      variant="felt"
                      size="sm"
                      disabled={!canUnmortgage(currentPlayer, space.id, propertiesState)}
                      onClick={() => onUnmortgage(space.id)}
                    >
                      <Coins size={15} />
                      <span>Levantar hipoteca (-${unmortgageCost})</span>
                    </Button>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}
