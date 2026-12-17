import { describe, expect, it, jest } from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';

import { AppInput } from '../AppInput';
import { CategoryChip } from '../CategoryChip';
import { EmptyState } from '../EmptyState';
import { LoadingState } from '../LoadingState';
import { PrimaryButton } from '../PrimaryButton';
import { SearchBar } from '../SearchBar';
import { SecondaryButton } from '../SecondaryButton';

describe('PrimaryButton', () => {
  it('ob pritisku pokliče onPress', async () => {
    const user = userEvent.setup();
    const onPress = jest.fn();
    await render(<PrimaryButton title="Rezerviraj" onPress={onPress} />);

    await user.press(screen.getByRole('button', { name: 'Rezerviraj' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('onemogočen gumb ne pokliče onPress', async () => {
    const user = userEvent.setup();
    const onPress = jest.fn();
    await render(<PrimaryButton title="Rezerviraj" onPress={onPress} disabled />);

    const button = screen.getByRole('button', { name: 'Rezerviraj' });
    await user.press(button);

    expect(button).toBeDisabled();
    expect(onPress).not.toHaveBeenCalled();
  });

  it('med nalaganjem je zaseden in onemogočen', async () => {
    await render(<PrimaryButton title="Prijava" onPress={() => {}} loading />);

    const button = screen.getByRole('button', { name: 'Prijava' });
    expect(button).toBeBusy();
    expect(button).toBeDisabled();
    expect(screen.queryByText('Prijava')).not.toBeOnTheScreen();
  });
});

describe('SecondaryButton', () => {
  it('ob pritisku pokliče onPress, onemogočen pa ne', async () => {
    const user = userEvent.setup();
    const onPress = jest.fn();
    const { rerender } = await render(<SecondaryButton title="Prekliči" onPress={onPress} />);

    await user.press(screen.getByRole('button', { name: 'Prekliči' }));
    expect(onPress).toHaveBeenCalledTimes(1);

    await rerender(<SecondaryButton title="Prekliči" onPress={onPress} disabled />);
    await user.press(screen.getByRole('button', { name: 'Prekliči' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe('CategoryChip', () => {
  it('prikaže izbrano stanje in odzove se na pritisk', async () => {
    const user = userEvent.setup();
    const onPress = jest.fn();
    await render(<CategoryChip label="Promocijske" selected onPress={onPress} />);

    const chip = screen.getByRole('button', { name: 'Promocijske' });
    expect(chip).toBeSelected();

    await user.press(chip);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('neizbran čip ni označen kot izbran', async () => {
    await render(<CategoryChip label="Vse" onPress={() => {}} />);

    expect(screen.getByRole('button', { name: 'Vse' })).not.toBeSelected();
  });
});

describe('SearchBar', () => {
  it('posreduje vneseno besedilo', async () => {
    const user = userEvent.setup();
    const onChangeText = jest.fn();
    await render(<SearchBar value="" onChangeText={onChangeText} placeholder="Išči" />);

    await user.type(screen.getByLabelText('Iskanje ponudb'), 'kava');

    expect(onChangeText).toHaveBeenLastCalledWith('a');
    expect(onChangeText).toHaveBeenCalledTimes(4);
  });

  it('gumb za filtre prikaže samo, kadar je podan onFilterPress', async () => {
    const user = userEvent.setup();
    const onFilterPress = jest.fn();
    const { rerender } = await render(<SearchBar value="" onChangeText={() => {}} />);

    expect(screen.queryByRole('button', { name: 'Odpri filtre' })).not.toBeOnTheScreen();

    await rerender(<SearchBar value="" onChangeText={() => {}} onFilterPress={onFilterPress} />);
    await user.press(screen.getByRole('button', { name: 'Odpri filtre' }));

    expect(onFilterPress).toHaveBeenCalledTimes(1);
  });

  it('privzeto besedilo namiga je v slovenščini', async () => {
    await render(<SearchBar value="" onChangeText={() => {}} />);

    expect(screen.getByPlaceholderText('Poišči ponudbe ali trgovine')).toBeOnTheScreen();
  });
});

describe('AppInput', () => {
  it('poveže oznako z vnosnim poljem', async () => {
    const user = userEvent.setup();
    const onChangeText = jest.fn();
    await render(<AppInput label="E-poštni naslov" value="" onChangeText={onChangeText} />);

    await user.type(screen.getByLabelText('E-poštni naslov'), 'a');

    expect(screen.getByText('E-poštni naslov')).toBeOnTheScreen();
    expect(onChangeText).toHaveBeenCalledWith('a');
  });

  it('napaka ima prednost pred namigom in je dostopna kot opozorilo', async () => {
    await render(<AppInput label="Geslo" hint="Najmanj 8 znakov" error="Napačno geslo" />);

    expect(screen.getByRole('alert')).toHaveTextContent('Napačno geslo');
    expect(screen.queryByText('Najmanj 8 znakov')).not.toBeOnTheScreen();
  });

  it('brez napake prikaže namig', async () => {
    await render(<AppInput label="Geslo" hint="Najmanj 8 znakov" />);

    expect(screen.getByText('Najmanj 8 znakov')).toBeOnTheScreen();
  });
});

describe('EmptyState in LoadingState', () => {
  it('prazno stanje prikaže naslov, opis in gumb', async () => {
    const user = userEvent.setup();
    const onAction = jest.fn();
    await render(
      <EmptyState
        title="Ni rezultatov"
        description="Poskusi z drugim iskanjem."
        actionLabel="Poskusi znova"
        onAction={onAction}
      />
    );

    expect(screen.getByText('Ni rezultatov')).toBeOnTheScreen();
    expect(screen.getByText('Poskusi z drugim iskanjem.')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Poskusi znova' }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('prazno stanje brez dejanja nima gumba', async () => {
    await render(<EmptyState title="Ni rezultatov" actionLabel="Poskusi znova" />);

    expect(screen.queryByRole('button')).not.toBeOnTheScreen();
  });

  it('nalaganje prikaže privzeto ali podano sporočilo', async () => {
    const { rerender } = await render(<LoadingState />);
    expect(screen.getByText('Nalaganje ...')).toBeOnTheScreen();

    await rerender(<LoadingState message="Nalaganje kategorij..." />);
    expect(screen.getByText('Nalaganje kategorij...')).toBeOnTheScreen();
  });
});