import { professionalLink } from './professional-link';

describe('professionalLink', () => {
  it('is the page of the professional on the site', () => {
    expect(professionalLink('https://findyourbeauty.com.br', 'abc')).toBe(
      'https://findyourbeauty.com.br/explorar/abc',
    );
    expect(professionalLink('https://dev.findyourbeauty.com.br/', 'abc')).toBe(
      'https://dev.findyourbeauty.com.br/explorar/abc',
    );
  });
});
