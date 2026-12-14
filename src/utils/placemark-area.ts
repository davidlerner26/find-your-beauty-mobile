import { ServiceArea, STATES } from '../models/service-areas';

const fold = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

// The area of a reverse geocoding of the device (expo-location): the city is `city` (or `subregion`) and the state comes as a
// name ("São Paulo", "State of São Paulo") or as a code ("SP"). null when it is not a state of Brazil.
export const areaFromPlacemark = (placemark: {
  city?: string | null;
  subregion?: string | null;
  region?: string | null;
}): ServiceArea | null => {
  const city = (placemark.city ?? placemark.subregion)?.trim();
  const region = fold(placemark.region ?? '').replace(/^(state of|estado d[eo]|estado)\s+/, '');
  const state = STATES.find((s) => s.code.toLowerCase() === region || fold(s.name) === region);
  return city && state ? { state: state.code, city } : null;
};
