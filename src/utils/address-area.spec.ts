import { withAddressArea } from './address-area';

describe('withAddressArea', () => {
  const rio = { state: 'RJ', city: 'Rio de Janeiro' };

  it('adds the city and the state of the address', () => {
    expect(withAddressArea([], 'Rua A, 1 - Botafogo, Rio de Janeiro - RJ, 22250-040')).toEqual([
      rio,
    ]);
    expect(withAddressArea([rio], 'Av. Paulista, 1000 - Bela Vista, São Paulo - SP')).toEqual([
      rio,
      { state: 'SP', city: 'São Paulo' },
    ]);
  });

  it('does not repeat a city, and keeps the areas when the address has none', () => {
    expect(withAddressArea([rio], 'Rua A, 1 - Botafogo, Rio de Janeiro - RJ')).toEqual([rio]);
    expect(withAddressArea([rio], 'Rua sem cidade')).toEqual([rio]);
  });
});
