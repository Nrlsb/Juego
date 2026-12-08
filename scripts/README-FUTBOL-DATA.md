# Cómo importar datos reales masivos para **DT de Liga**

El juego ya viene listo para jugar con **12 países y 24 divisiones** (1ª y 2ª División de América y Europa) en `public/data/futbol/`.

Si querés reemplazar o ampliar los planteles con los **18.000+ a 50.000+ jugadores reales completos** (incluyendo más ligas europeas como Países Bajos, Bélgica, Turquía o Escocia), seguí estos pasos:

---

## 1. Descargar los datasets gratuitos (sin API keys)

### Opción A — Atributos y OVR completos (EA FC 25 / FC 26)
* Kaggle: buscá `v1shalsb/eafc26-player-database` o `ismailoksuz/fc-26-fifa-26-player-data`
* GitHub (JSON ya procesado): `ismailoksuz/EAFC26-DataHub`

Descargá el archivo `players.csv` (o `.json`) y guardalo en `data-raw/players.csv`.

### Opción B — Brasil + Segundas Divisiones de América completas (Transfermarkt)
* Kaggle: `davidcariboo/player-scores` (*Football Data from Transfermarkt*)
* GitHub: `dcaribou/transfermarkt-datasets`

Descomprimí los CSVs (`clubs.csv`, `players.csv`) dentro de `data-raw/tm/`.

---

## 2. Ejecutar el importador

Podés usar una fuente sola o **combinar ambas** (Transfermarkt llena Brasil y ligas sudamericanas, y EA FC pisa con sus atributos detallados donde tiene licencia):

```powershell
# Solo EA FC:
npm run import:futbol -- --eafc data-raw/players.csv

# Solo Transfermarkt:
npm run import:futbol -- --transfermarkt data-raw/tm

# Combinado (recomendado):
npm run import:futbol -- --transfermarkt data-raw/tm --eafc data-raw/players.csv
```

El script regenerará automáticamente los JSON en `public/data/futbol/countries/` y actualizará `public/data/futbol/index.json` sin tocar el resto del código.
