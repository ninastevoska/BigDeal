import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import {
  fireEvent,
  render,
  screen,
  userEvent,
  waitFor,
} from '@testing-library/react-native';

import type {
  ProviderPermissions,
} from '@/data/repositories/providerRepository';

import {
  providerTeamRepository,
  type TeamInvitationStatus,
} from '@/data/repositories/providerTeamRepository';

import {
  profileRepository,
} from '@/data/repositories/profileRepository';

import {
  canGrantTeamPermissions,
  getDefaultTeamPermissions,
  getEnabledTeamPermissions,
} from '@/features/provider/teamPermissions';

import {
  ProfileInvitationsShortcut,
} from '../components/ProfileInvitationsShortcut';

import {
  ProfilePrivacySettings,
} from '../components/ProfilePrivacySettings';

import ReceivedInvitationsScreen from
  '../screens/ReceivedInvitations/ReceivedInvitationsScreen';


jest.mock('expo-router', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const React = require('react');

  return {
    useFocusEffect: (effect: () => void | (() => void)) =>
      React.useEffect(effect, [effect]),
  };
});

jest.mock('@/data/repositories/providerTeamRepository', () => ({
  providerTeamRepository: {
    getReceivedInvitations: jest.fn(),
    respondToInvitation: jest.fn(),
  },
  getTeamErrorMessage: () => 'Povabila ni bilo mogoče obdelati.',
}));

jest.mock('react-native/Libraries/Components/Switch/Switch', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const React = require('react');

  return {
    __esModule: true,
    default: (props: import('react-native').SwitchProps) =>
      React.createElement('RCTSwitch', {
        ...props,
        accessibilityRole: 'switch',
        accessibilityState: {
          checked: props.value,
          disabled: props.disabled,
        },
      }),
  };
});

jest.mock('@/data/repositories/profileRepository', () => ({
  profileRepository: {
    getTeamSearchPreference: jest.fn(),
    updateTeamSearchPreference: jest.fn(),
  },
}));


type AsyncMock = jest.Mock<
  (...args: unknown[]) => Promise<unknown>
>;

const team = providerTeamRepository as unknown as
  Record<string, AsyncMock>;

const profiles = profileRepository as unknown as
  Record<string, AsyncMock>;


const noPermissions: ProviderPermissions = {
  canConfirmPickups: false,
  canManageOffers: false,
  canManageReservations: false,
  canViewStatistics: false,
  canManageTeam: false,
  canViewAuditLogs: false,
};

const allowedPermissions: ProviderPermissions = {
  ...noPermissions,
  canConfirmPickups: true,
  canManageOffers: true,
  canManageTeam: true,
};

function makeInvitation(
  status: TeamInvitationStatus = 'PENDING',
  id = 'i1',
  businessName = 'Pekarna Zlato Zrno'
) {
  return {
    id,
    businessId: 'b1',
    businessName,
    businessLogoPath: null,
    status,
    permissions: {
      ...noPermissions,
      canConfirmPickups: true,
    },
    createdAt: '2027-01-01T12:00:00Z',
    expiresAt: '2027-01-08T12:00:00Z',
  };
}

beforeEach(() => {
  jest.resetAllMocks();

  team.getReceivedInvitations.mockResolvedValue([]);
  team.respondToInvitation.mockResolvedValue('b1');

  profiles.getTeamSearchPreference.mockResolvedValue(false);
  profiles.updateTeamSearchPreference.mockResolvedValue(undefined);
});


// 1. Poslovna pooblastila

describe('Poslovna pooblastila', () => {
  it('dovoli dodeljevanje podmnožice lastnih pooblastil', () => {
    expect(
      canGrantTeamPermissions(
        allowedPermissions,
        {
          ...noPermissions,
          canConfirmPickups: true,
        }
      )
    ).toBe(true);
  });

  it('prepreči dodeljevanje pooblastil, ki jih uporabnik nima', () => {
    expect(
      canGrantTeamPermissions(
        allowedPermissions,
        {
          ...noPermissions,
          canViewStatistics: true,
        }
      )
    ).toBe(false);
  });

  it('privzeto omogoči samo potrjevanje prevzemov, če je dovoljeno', () => {
    expect(
      getDefaultTeamPermissions(allowedPermissions)
    ).toEqual({
      ...noPermissions,
      canConfirmPickups: true,
    });

    expect(
      getDefaultTeamPermissions(noPermissions)
    ).toEqual(noPermissions);
  });

  it('prikaže samo dodeljena pooblastila', () => {
    expect(
      getEnabledTeamPermissions(allowedPermissions)
        .map(permission => permission.key)
    ).toEqual([
      'canConfirmPickups',
      'canManageOffers',
      'canManageTeam',
    ]);
  });
});


// 2. Števec povabil v profilu

describe('Poslovna povabila v profilu', () => {
  it('šteje samo čakajoča povabila', async () => {
    const onPress = jest.fn();

    team.getReceivedInvitations.mockResolvedValue([
      makeInvitation('PENDING', 'i1'),
      makeInvitation('PENDING', 'i2'),
      makeInvitation('ACCEPTED', 'i3'),
      makeInvitation('DECLINED', 'i4'),
      makeInvitation('EXPIRED', 'i5'),
    ]);

    await render(
      <ProfileInvitationsShortcut
        userId="u1"
        onPress={onPress}
      />
    );

    expect(
      await screen.findByText('2 čakajoči povabili')
    ).toBeOnTheScreen();

    expect(screen.getByText('2')).toBeOnTheScreen();

    await userEvent.setup().press(
      screen.getByRole('button', {
        name: 'Poslovna povabila',
      })
    );

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('brez čakajočih povabil ne prikaže števca', async () => {
    team.getReceivedInvitations.mockResolvedValue([
      makeInvitation('ACCEPTED'),
    ]);

    await render(
      <ProfileInvitationsShortcut
        userId="u1"
        onPress={jest.fn()}
      />
    );

    expect(
      await screen.findByText('Ni čakajočih povabil')
    ).toBeOnTheScreen();

    expect(screen.queryByText('0')).toBeNull();
  });

  it('ob napaki pri nalaganju omogoča odpiranje povabil', async () => {
    team.getReceivedInvitations.mockRejectedValue(
      new Error('NETWORK_ERROR')
    );

    const onPress = jest.fn();

    await render(
      <ProfileInvitationsShortcut
        userId="u1"
        onPress={onPress}
      />
    );

    expect(
      await screen.findByText('Preglej prejeta povabila')
    ).toBeOnTheScreen();

    await userEvent.setup().press(
      screen.getByRole('button', {
        name: 'Poslovna povabila',
      })
    );

    expect(onPress).toHaveBeenCalledTimes(1);
  });
});


// 3. Sprejemanje in zavračanje poslovnih povabil

describe('Prejeta poslovna povabila', () => {
  async function openInvitation(
    status: TeamInvitationStatus = 'PENDING',
    onOpenBusinesses = jest.fn()
  ) {
    team.getReceivedInvitations.mockResolvedValue([
      makeInvitation(status),
    ]);

    await render(
      <ReceivedInvitationsScreen
        onBack={jest.fn()}
        onOpenBusinesses={onOpenBusinesses}
      />
    );

    const card = await screen.findByRole('button', {
      name: 'Povabilo: Pekarna Zlato Zrno',
    });

    await userEvent.setup().press(card);
  }

  it('sprejme povabilo in omogoči prehod v ponudnikov način', async () => {
    const onOpenBusinesses = jest.fn();

    await openInvitation('PENDING', onOpenBusinesses);

    expect(
      screen.getByText('Potrjevanje prevzemov')
    ).toBeOnTheScreen();

    await userEvent.setup().press(
      screen.getByRole('button', {
        name: 'Sprejmi povabilo',
      })
    );

    expect(team.respondToInvitation)
      .toHaveBeenCalledWith('i1', true);

    expect(
      await screen.findByText('Povabilo sprejeto!')
    ).toBeOnTheScreen();

    await userEvent.setup().press(
      screen.getByRole('button', {
        name: 'Odpri svoja podjetja',
      })
    );

    expect(onOpenBusinesses).toHaveBeenCalledTimes(1);
  });

  it('zavrne povabilo in posodobi zgodovino', async () => {
    await openInvitation();

    const user = userEvent.setup();

    await user.press(
      screen.getByRole('button', {
        name: 'Zavrni povabilo',
      })
    );

    expect(team.respondToInvitation)
      .toHaveBeenCalledWith('i1', false);

    expect(
      await screen.findByText('Povabilo zavrnjeno')
    ).toBeOnTheScreen();

    await user.press(
      screen.getByRole('button', {
        name: 'Nazaj na povabila',
      })
    );

    expect(
      screen.getByText('Pretekla povabila')
    ).toBeOnTheScreen();

    expect(
      screen.getByText('Zavrnjeno')
    ).toBeOnTheScreen();
  });

  it('preteklega povabila ni mogoče ponovno sprejeti ali zavrniti', async () => {
    await openInvitation('EXPIRED');

    expect(
      screen.getByText('Poteklo')
    ).toBeOnTheScreen();

    expect(
      screen.queryByRole('button', {
        name: 'Sprejmi povabilo',
      })
    ).toBeNull();

    expect(
      screen.queryByRole('button', {
        name: 'Zavrni povabilo',
      })
    ).toBeNull();

    expect(team.respondToInvitation)
      .not.toHaveBeenCalled();
  });

  it('ob neuspešnem sprejemu ne prikaže lažne potrditve', async () => {
    team.respondToInvitation.mockRejectedValue(
      new Error('INVITATION_EXPIRED')
    );

    await openInvitation();

    await userEvent.setup().press(
      screen.getByRole('button', {
        name: 'Sprejmi povabilo',
      })
    );

    expect(
      await screen.findByText(
        'Povabila ni bilo mogoče obdelati.'
      )
    ).toBeOnTheScreen();

    expect(
      screen.queryByText('Povabilo sprejeto!')
    ).toBeNull();
  });
});


// 4. Zasebnost uporabniškega profila

describe('Zasebnost profila', () => {
  const switchLabel = 'Dovoli iskanje mojega profila';

  it('prikaže nastavljeno vrednost zasebnosti', async () => {
    profiles.getTeamSearchPreference
      .mockResolvedValue(true);

    await render(
      <ProfilePrivacySettings userId="u1" />
    );

    expect(
      await screen.findByLabelText(switchLabel)
    ).toHaveProp('value', true);
  });

  it('omogoči iskanje profila in shrani izbiro', async () => {
    await render(
      <ProfilePrivacySettings userId="u1" />
    );

    const toggle = await screen.findByLabelText(
      switchLabel
    );

    expect(toggle).toHaveProp('value', false);

    await fireEvent(toggle, 'valueChange', true);

    expect(profiles.updateTeamSearchPreference)
      .toHaveBeenCalledWith(true);

    await waitFor(() => {
      expect(
        screen.getByLabelText(switchLabel)
      ).toHaveProp('value', true);
    });
  });

  it('ob neuspešnem shranjevanju ohrani prejšnjo nastavitev', async () => {
    profiles.updateTeamSearchPreference
      .mockRejectedValue(new Error('NETWORK_ERROR'));

    await render(
      <ProfilePrivacySettings userId="u1" />
    );

    const toggle = await screen.findByLabelText(
      switchLabel
    );

    await fireEvent(toggle, 'valueChange', true);

    expect(
      await screen.findByText(
        'Nastavitve ni bilo mogoče shraniti. Poskusi znova.'
      )
    ).toBeOnTheScreen();

    expect(
      screen.getByLabelText(switchLabel)
    ).toHaveProp('value', false);
  });
});