import fs from 'node:fs';
import path from 'node:path';

const SAVES_DIR = path.resolve(process.cwd(), 'server/data/saves');

function ensureSavesDir() {
  fs.mkdirSync(SAVES_DIR, { recursive: true });
}

export function sanitizeSaveId(rawId) {
  const clean = String(rawId || '').trim();
  if (!/^[a-zA-Z0-9_-]{4,100}$/.test(clean)) return null;
  return clean;
}

export function extractCareerMeta(career) {
  const div = career.userTier === 1 ? career.tier1 : career.tier2;
  const club = div?.clubs?.find((c) => c.id === career.userClubId);
  return {
    id: career.id,
    managerName: career.managerName || 'DT',
    countryCode: career.countryCode,
    countryName: career.countryName,
    countryFlag: career.countryFlag,
    userTier: career.userTier,
    userClubId: career.userClubId,
    clubName: club?.name || career.userClubId,
    clubShortName: club?.shortName || 'CLB',
    clubLogo: club?.logo || null,
    clubColors: club?.colors || ['#183A30', '#E3A524'],
    divisionName: div?.name || '',
    seasonYear: career.seasonYear || 2026,
    currentRound: career.currentRound || 0,
    totalRounds: div?.fixtures?.length || 0,
    budget: club?.budget ?? 0,
    updatedAt: career.updatedAt || Date.now(),
    source: 'server',
  };
}

export function listServerSaves() {
  ensureSavesDir();
  const files = fs.readdirSync(SAVES_DIR).filter((f) => f.endsWith('.json'));
  const list = [];

  for (const file of files) {
    try {
      const raw = fs.readFileSync(path.join(SAVES_DIR, file), 'utf8');
      const career = JSON.parse(raw);
      if (career?.id && career?.userClubId) {
        list.push(extractCareerMeta(career));
      }
    } catch {
      // Ignorar archivo corrupto
    }
  }

  return list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

export function readServerSave(id) {
  const safeId = sanitizeSaveId(id);
  if (!safeId) return null;
  const filePath = path.join(SAVES_DIR, `${safeId}.json`);
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

export function writeServerSave(career) {
  if (!career || typeof career !== 'object') return null;
  const safeId = sanitizeSaveId(career.id);
  if (!safeId) return null;
  ensureSavesDir();

  const payload = {
    ...career,
    updatedAt: Number(career.updatedAt) || Date.now(),
  };

  const target = path.join(SAVES_DIR, `${safeId}.json`);
  const tmp = path.join(SAVES_DIR, `${safeId}.json.tmp`);
  fs.writeFileSync(tmp, JSON.stringify(payload), 'utf8');
  fs.renameSync(tmp, target);

  return extractCareerMeta(payload);
}

export function deleteServerSave(id) {
  const safeId = sanitizeSaveId(id);
  if (!safeId) return false;
  const target = path.join(SAVES_DIR, `${safeId}.json`);
  if (fs.existsSync(target)) {
    fs.unlinkSync(target);
    return true;
  }
  return false;
}
