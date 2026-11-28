// ── USGS Earthquake Live Feed ──
// Fetches significant earthquakes from the last 24h via USGS GeoJSON API

export async function fetchEarthquakes(signal) {
  const res = await fetch(
    "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson",
    { signal },
  );
  if (!res.ok) throw new Error(`USGS request failed (${res.status})`);
  const data = await res.json();
  if (!Array.isArray(data.features)) throw new Error("Invalid USGS response");

  const records = data.features.map(f => ({
    lat: f.geometry.coordinates[1],
    lng: f.geometry.coordinates[0],
    depth: f.geometry.coordinates[2],
    mag: f.properties.mag,
    place: f.properties.place || "Unknown",
    time: f.properties.time,
    type: f.properties.type,
  }));
  const publishedAt = Number.isFinite(data.metadata?.generated) ? data.metadata.generated : undefined;
  return { records, publishedAt };
}
