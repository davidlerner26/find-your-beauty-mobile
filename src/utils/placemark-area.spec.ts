import { areaFromPlacemark } from './placemark-area';

describe('areaFromPlacemark', () => {
  it('reads the city and the state, as a name or as a code', () => {
    expect(areaFromPlacemark({ city: 'Curitiba', region: 'Paraná' })).toEqual({
      state: 'PR',
      city: 'Curitiba',
    });
    expect(areaFromPlacemark({ subregion: 'Niterói', region: 'RJ' })).toEqual({
      state: 'RJ',
      city: 'Niterói',
    });
    expect(areaFromPlacemark({ city: 'Santos', region: 'Estado de São Paulo' })).toEqual({
      state: 'SP',
      city: 'Santos',
    });
  });

  it('is null outside Brazil or without a city', () => {
    expect(areaFromPlacemark({ city: 'Lisboa', region: 'Lisboa' })).toBeNull();
    expect(areaFromPlacemark({ region: 'São Paulo' })).toBeNull();
  });
});
