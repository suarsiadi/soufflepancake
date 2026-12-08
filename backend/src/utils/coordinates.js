function parseCoordinate(value, minimum, maximum) {
  if ((typeof value !== 'string' && typeof value !== 'number') || String(value).trim() === '') {
    return null;
  }

  const normalized = String(value).trim();
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(normalized)) {
    return null;
  }

  const coordinate = Number.parseFloat(normalized);
  if (!Number.isFinite(coordinate) || coordinate < minimum || coordinate > maximum) {
    return null;
  }
  return coordinate;
}

function parseLatitude(value) {
  return parseCoordinate(value, -90, 90);
}

function parseLongitude(value) {
  return parseCoordinate(value, -180, 180);
}

function toLatLngWkt(latitude, longitude) {
  return `POINT(${latitude} ${longitude})`;
}

module.exports = { parseLatitude, parseLongitude, toLatLngWkt };
