import { verifyAcademicAge } from './academic-age';

describe('Verificación académica según la fecha peruana', () => {
  const dob = new Date('2008-11-29T00:00:00Z');
  it('acepta desde el cumpleaños 18 en Lima', () => {
    expect(() => verifyAcademicAge(dob, new Date('2026-11-29T05:00:00Z'))).not.toThrow();
    expect(() => verifyAcademicAge(dob, new Date('2026-11-29T04:59:59Z'))).toThrow('18 años');
  });
  it('rechaza un documento desconocido', () => {
    expect(() => verifyAcademicAge(undefined)).toThrow('DNI de demostración desconocido');
  });
});
