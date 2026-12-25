-- Randodo, base « randodo-photos » (D1, juridiction UE) : les fichiers des photos publiées avec les avis.
-- Photos réduites et réenregistrées sur le téléphone avant l'envoi : aucune donnée EXIF (position, appareil, heure).
CREATE TABLE IF NOT EXISTS blobs (
  id TEXT PRIMARY KEY,
  full BLOB NOT NULL,   -- 1280 pixels au plus
  thumb BLOB NOT NULL   -- vignette de 480 pixels au plus
);
