import { describe, expect, it } from '@jest/globals';

import { getAuthErrorCode, getAuthErrorMessage } from '../authErrors';
import {
  formatBirthDate,
  normalizeEmail,
  parseBirthDate,
  toIsoDate,
  validateEmail,
  validateName,
  validateOtp,
  validatePassword,
  validatePasswordConfirmation,
} from '../authValidation';

const TODAY = new Date(2026, 11, 29);

describe('validateEmail', () => {
  it.each([
    ['', 'Vnesi e-poštni naslov.'],
    ['   ', 'Vnesi e-poštni naslov.'],
    ['ana', 'Vnesi veljaven e-poštni naslov.'],
    ['ana@', 'Vnesi veljaven e-poštni naslov.'],
    ['ana@primer', 'Vnesi veljaven e-poštni naslov.'],
    ['ana nova@primer.si', 'Vnesi veljaven e-poštni naslov.'],
  ])('zavrne %p', (value, message) => {
    expect(validateEmail(value)).toBe(message);
  });

  it('sprejme veljaven naslov s presledki okoli', () => {
    expect(validateEmail('  ana@primer.si ')).toBeNull();
  });

  it('normalizeEmail odstrani presledke in velike črke', () => {
    expect(normalizeEmail('  Ana@Primer.SI ')).toBe('ana@primer.si');
  });
});

describe('validatePassword', () => {
  it.each([
    ['', 'Vnesi geslo.'],
    ['abc1', 'Geslo mora imeti vsaj 8 znakov.'],
    ['samocrke', 'Geslo mora vsebovati vsaj eno črko in eno številko.'],
    ['12345678', 'Geslo mora vsebovati vsaj eno črko in eno številko.'],
  ])('zavrne %p', (value, message) => {
    expect(validatePassword(value)).toBe(message);
  });

  it('sprejme geslo s črkami in številkami, tudi s šumniki', () => {
    expect(validatePassword('BigDeal123!')).toBeNull();
    expect(validatePassword('žabica2026')).toBeNull();
  });

  it('preveri ponovljeno geslo', () => {
    expect(validatePasswordConfirmation('Geslo123', '')).toBe('Ponovi geslo.');
    expect(validatePasswordConfirmation('Geslo123', 'Geslo124')).toBe('Gesli se ne ujemata.');
    expect(validatePasswordConfirmation('Geslo123', 'Geslo123')).toBeNull();
  });
});

describe('validateName in validateOtp', () => {
  it('ime je obvezno in največ 100 znakov', () => {
    expect(validateName('  ', 'Ime')).toBe('Ime je obvezno.');
    expect(validateName('a'.repeat(101), 'Priimek')).toBe(
      'Priimek je lahko dolgo največ 100 znakov.'
    );
    expect(validateName(' Ana ', 'Ime')).toBeNull();
  });

  it('koda ima natanko 6 številk', () => {
    expect(validateOtp('')).toBe('Vnesi kodo iz e-pošte.');
    expect(validateOtp('12345')).toBe('Koda ima 6 številk.');
    expect(validateOtp('12a456')).toBe('Koda ima 6 številk.');
    expect(validateOtp(' 123456 ')).toBeNull();
  });
});

describe('datum rojstva', () => {
  it('prazen vnos pomeni brez datuma', () => {
    expect(parseBirthDate('  ', TODAY)).toEqual({ value: null, error: null });
  });

  it.each([
    ['04. 03. 1998', '1998-03-04'],
    ['4.3.1998', '1998-03-04'],
    ['4/3/1998', '1998-03-04'],
    ['29. 2. 2000', '2000-02-29'],
    ['29. 12. 2026', '2026-12-29'],
    ['04. 03. 1998.', '1998-03-04'],
  ])('pretvori %p v %p', (input, iso) => {
    expect(parseBirthDate(input, TODAY)).toEqual({ value: iso, error: null });
  });

  it.each([
    ['1998-03-04', 'Vnesi datum v obliki DD. MM. LLLL.'],
    ['marec 1998', 'Vnesi datum v obliki DD. MM. LLLL.'],
    ['31. 2. 2001', 'Ta datum ne obstaja.'],
    ['29. 2. 2001', 'Ta datum ne obstaja.'],
    ['1. 13. 2001', 'Ta datum ne obstaja.'],
    ['31. 12. 1899', 'Datum rojstva ne more biti pred letom 1900.'],
    ['30. 12. 2026', 'Datum rojstva ne more biti v prihodnosti.'],
  ])('zavrne %p', (input, error) => {
    expect(parseBirthDate(input, TODAY)).toEqual({ value: null, error });
  });

  it('privzeto primerja z današnjim dnem', () => {
    expect(parseBirthDate('1. 1. 3000').error).toBe('Datum rojstva ne more biti v prihodnosti.');
  });

  it('prikaže datum iz baze v slovenski obliki', () => {
    expect(formatBirthDate('1998-03-04')).toBe('04. 03. 1998');
    expect(formatBirthDate(null)).toBe('');
    expect(formatBirthDate('neveljavno')).toBe('');
    expect(toIsoDate(new Date(2001, 0, 9))).toBe('2001-01-09');
  });
});

describe('sporočila o napakah', () => {
  it.each([
    [{ code: 'invalid_credentials', message: '' }, 'Napačen e-poštni naslov ali geslo.'],
    [{ message: 'Invalid login credentials' }, 'Napačen e-poštni naslov ali geslo.'],
    [{ message: 'Email not confirmed' }, 'E-poštni naslov še ni potrjen. Vnesi kodo, ki smo ti jo poslali.'],
    [{ message: 'User already registered' }, 'Račun s tem e-poštnim naslovom že obstaja. Prijavi se.'],
    [{ code: 'weak_password' }, 'Geslo je prešibko. Uporabi vsaj 8 znakov s črkami in številkami.'],
    [{ message: 'Token has expired or is invalid' }, 'Koda je napačna ali je potekla. Zahtevaj novo kodo.'],
    [{ message: 'New password should be different from the old password.' }, 'Novo geslo mora biti drugačno od trenutnega.'],
    [{ message: 'email rate limit exceeded' }, 'Poslali smo že preveč sporočil. Poskusi znova čez nekaj minut.'],
    [{ code: 'email_exists' }, 'Ta e-poštni naslov že uporablja drug račun.'],
    [new Error('WRONG_CURRENT_PASSWORD'), 'Trenutno geslo ni pravilno.'],
    [new Error('INVALID_BIRTH_DATE'), 'Datum rojstva ne more biti v prihodnosti.'],
    [{ code: '23514', message: 'violates check constraint' }, 'Podatki profila niso veljavni. Preveri ime, priimek in datum rojstva.'],
    [new TypeError('Network request failed'), 'Povezava s strežnikom ni uspela. Preveri internetno povezavo.'],
  ])('%p', (error, message) => {
    expect(getAuthErrorMessage(error)).toBe(message);
  });

  it('za neznano napako uporabi nadomestno sporočilo', () => {
    expect(getAuthErrorMessage({ code: 'nekaj_novega' }, 'Ni uspelo.')).toBe('Ni uspelo.');
    expect(getAuthErrorMessage(null)).toBe('Prišlo je do napake. Poskusi znova.');
    expect(getAuthErrorCode('besedilo')).toBe('UNKNOWN');
    expect(getAuthErrorCode({ code: 'nekaj_novega' })).toBe('nekaj_novega');
  });
});
