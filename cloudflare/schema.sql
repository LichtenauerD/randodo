-- Randodo, base « randodo » (D1, juridiction UE) : profils, cordées, sorties partagées, avis publics, signalements.
-- Aucune clé d'appareil n'est gardée en clair : seulement son empreinte SHA-256.
CREATE TABLE IF NOT EXISTS members (
  id TEXT PRIMARY KEY,            -- empreinte publique (12 caractères hexadécimaux)
  key_hash TEXT NOT NULL UNIQUE,  -- empreinte SHA-256 de la clé d'appareil
  who TEXT NOT NULL,              -- pseudo
  who_norm TEXT NOT NULL UNIQUE,  -- pseudo sans accents ni majuscules, pour l'unicité
  since TEXT NOT NULL,
  seen TEXT NOT NULL,
  terms TEXT NOT NULL DEFAULT '', -- version des conditions acceptées
  grade TEXT NOT NULL DEFAULT '',
  lieux INTEGER NOT NULL DEFAULT 0,
  faits TEXT NOT NULL DEFAULT '',
  banned TEXT                     -- motif si le membre est exclu
);

CREATE TABLE IF NOT EXISTS cordees (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,      -- code d'invitation
  owner TEXT NOT NULL,            -- chef de cordée
  created TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS cordee_members (
  cordee TEXT NOT NULL,
  member TEXT NOT NULL,
  joined TEXT NOT NULL,
  PRIMARY KEY (cordee, member)
);
CREATE INDEX IF NOT EXISTS cm_member ON cordee_members(member);

CREATE TABLE IF NOT EXISTS sorties (
  id TEXT PRIMARY KEY,
  member TEXT NOT NULL,
  local_id TEXT NOT NULL,         -- identifiant de la sortie dans l'historique du téléphone
  date TEXT,
  place_key TEXT,                 -- lieu de la carte Randodo (nom simplifié), si c'en est un
  place_name TEXT,
  lat REAL, lon REAL,
  title TEXT,
  km REAL, up REAL, minutes INTEGER, level TEXT,
  rating INTEGER,
  note TEXT,
  tags TEXT NOT NULL DEFAULT '',  -- état du sentier, séparé par des virgules
  share TEXT NOT NULL,            -- 'cordees' ou 'public'
  bravos INTEGER NOT NULL DEFAULT 0,
  created TEXT NOT NULL,
  updated TEXT NOT NULL,
  hidden TEXT,                    -- motif si la sortie est retirée par la modération
  UNIQUE (member, local_id)
);
CREATE INDEX IF NOT EXISTS s_member ON sorties(member, date);
CREATE INDEX IF NOT EXISTS s_public ON sorties(share, created);
CREATE INDEX IF NOT EXISTS s_place ON sorties(place_key, share);

CREATE TABLE IF NOT EXISTS photos (
  id TEXT PRIMARY KEY,            -- le fichier lui-même est dans la base « randodo-photos »
  sortie TEXT NOT NULL,
  member TEXT NOT NULL,
  w INTEGER NOT NULL, h INTEGER NOT NULL,
  bytes INTEGER NOT NULL,
  created TEXT NOT NULL,
  hidden TEXT
);
CREATE INDEX IF NOT EXISTS p_sortie ON photos(sortie);
CREATE INDEX IF NOT EXISTS p_member ON photos(member);

CREATE TABLE IF NOT EXISTS bravos (
  sortie TEXT NOT NULL,
  member TEXT NOT NULL,
  created TEXT NOT NULL,
  PRIMARY KEY (sortie, member)
);
CREATE INDEX IF NOT EXISTS b_member ON bravos(member);

CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,             -- 'sortie', 'photo' ou 'membre'
  target TEXT NOT NULL,
  author TEXT,                    -- membre visé
  reporter TEXT NOT NULL,
  reason TEXT NOT NULL,
  text TEXT,
  created TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ouvert',
  decided TEXT,
  UNIQUE (kind, target, reporter)
);
CREATE INDEX IF NOT EXISTS r_status ON reports(status, created);

-- Compteurs du jour par membre, pour limiter les abus (effacés au bout de deux jours).
CREATE TABLE IF NOT EXISTS usage (
  member TEXT NOT NULL,
  day TEXT NOT NULL,
  what TEXT NOT NULL,
  n INTEGER NOT NULL,
  PRIMARY KEY (member, day, what)
);

-- Messages envoyés depuis l'appli (« Un souci, une idée ? »), lus par l'administrateur dans l'appli.
-- Ni adresse IP ni identifiant d'appareil : prénom facultatif, version, type d'appareil. Effacés au bout d'un an.
CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  created TEXT NOT NULL,
  who TEXT NOT NULL DEFAULT '',
  version TEXT NOT NULL DEFAULT '',
  screen TEXT NOT NULL DEFAULT '',
  device TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL,
  lu INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS msg_created ON messages(created);

-- Compteur anonyme d'utilisateurs : empreinte d'un identifiant tiré au hasard par le téléphone (renouvelé chaque année).
-- Ni adresse IP ni lien avec un profil. Effacé 13 mois après la dernière visite.
CREATE TABLE IF NOT EXISTS pings (
  anon TEXT PRIMARY KEY,
  solo INTEGER NOT NULL DEFAULT 1,
  first TEXT NOT NULL,
  seen TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS ping_seen ON pings(seen);

-- Journal d'identification des contributions (art. 6 LCEN, décret n° 2021-1362) : 1 an, lu seulement sur réquisition judiciaire.
CREATE TABLE IF NOT EXISTS idlog (
  at TEXT NOT NULL,
  op TEXT NOT NULL,      -- creation, modification, suppression
  kind TEXT NOT NULL,    -- profil, cordee, sortie, photo
  target TEXT NOT NULL,
  member TEXT NOT NULL,
  who TEXT NOT NULL DEFAULT '',
  ip TEXT NOT NULL DEFAULT '',
  proto TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idlog_member ON idlog(member);
CREATE INDEX IF NOT EXISTS idlog_at ON idlog(at);
