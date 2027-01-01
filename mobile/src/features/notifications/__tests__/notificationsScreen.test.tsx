import {
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';

import {
  render,
  screen,
  userEvent,
} from '@testing-library/react-native';

import {
  notificationRepository,
  type AppNotification,
} from '@/data/repositories/notificationRepository';

import NotificationsScreen from '../screens/NotificationsScreen';


const mockRefresh = jest.fn();

jest.mock('../NotificationProvider', () => ({
  useNotifications: () => ({
    userId: 'u1',
    unreadCount: 2,
    revision: 0,
    refresh: mockRefresh,
  }),
}));

jest.mock('@/data/repositories/notificationRepository', () => ({
  notificationRepository: {
    getNotifications: jest.fn(),
    markAsRead: jest.fn(),
    markAllAsRead: jest.fn(),
  },
}));

jest.mock('@/shared/components/AppIcon', () => ({
  AppIcon: () => null,
}));


const getNotifications = jest.mocked(
  notificationRepository.getNotifications
);

const markAsRead = jest.mocked(
  notificationRepository.markAsRead
);

const markAllAsRead = jest.mocked(
  notificationRepository.markAllAsRead
);


const notifications: AppNotification[] = [
  {
    id: 'n1',
    type: 'INVITATION_RECEIVED',
    title: 'Novo poslovno povabilo',
    body: 'Podjetje te je povabilo k sodelovanju.',
    offerId: null,
    reservationId: null,
    businessId: 'b1',
    metadata: { invitation_id: 'i1' },
    readAt: null,
    createdAt: '2027-01-01T12:00:00Z',
  },
  {
    id: 'n2',
    type: 'RESERVATION_CONFIRMED',
    title: 'Rezervacija potrjena',
    body: 'Tvoja rezervacija je potrjena.',
    offerId: 'o1',
    reservationId: 'r1',
    businessId: 'b1',
    metadata: {},
    readAt: null,
    createdAt: '2027-01-01T11:00:00Z',
  },
  {
    id: 'n3',
    type: 'RESERVATION_COMPLETED',
    title: 'Prevzem potrjen',
    body: 'Hvala za prevzem rezervacije.',
    offerId: 'o2',
    reservationId: 'r2',
    businessId: 'b1',
    metadata: {},
    readAt: '2027-01-01T10:30:00Z',
    createdAt: '2027-01-01T10:00:00Z',
  },
];


beforeEach(() => {
  jest.clearAllMocks();

  getNotifications.mockResolvedValue({
    items: notifications,
    nextCursor: null,
  });

  markAsRead.mockResolvedValue(undefined);
  markAllAsRead.mockResolvedValue(undefined);
});


async function renderNotifications() {
  await render(
    <NotificationsScreen
      userId="u1"
      onBack={jest.fn()}
    />
  );

  await screen.findByText('Novo poslovno povabilo');
}


describe('Center obvestil', () => {
  it('prikaže prebrana in neprebrana obvestila uporabnika', async () => {
    await renderNotifications();

    expect(getNotifications).toHaveBeenCalledWith('u1');

    expect(screen.getByRole('button', {
      name: 'Neprebrano: Novo poslovno povabilo',
    })).toBeOnTheScreen();

    expect(screen.getByRole('button', {
      name: 'Neprebrano: Rezervacija potrjena',
    })).toBeOnTheScreen();

    expect(screen.getByRole('button', {
      name: 'Prevzem potrjen',
    })).toBeOnTheScreen();
  });


  it('označi posamezno obvestilo kot prebrano', async () => {
    const user = userEvent.setup();

    await renderNotifications();

    await user.press(
      screen.getByRole('button', {
        name: 'Označi kot prebrano: Novo poslovno povabilo',
      })
    );

    expect(markAsRead).toHaveBeenCalledWith('n1');
    expect(mockRefresh).toHaveBeenCalled();

    expect(await screen.findByRole('button', {
      name: 'Novo poslovno povabilo',
    })).toBeOnTheScreen();

    expect(screen.getByRole('button', {
      name: 'Neprebrano: Rezervacija potrjena',
    })).toBeOnTheScreen();
  });


  it('označi vsa obvestila kot prebrana', async () => {
    const user = userEvent.setup();

    await renderNotifications();

    await user.press(
      screen.getByRole('button', {
        name: 'Označi vsa kot prebrana',
      })
    );

    expect(markAllAsRead).toHaveBeenCalledTimes(1);
    expect(mockRefresh).toHaveBeenCalled();

    expect(await screen.findByRole('button', {
      name: 'Novo poslovno povabilo',
    })).toBeOnTheScreen();

    expect(screen.getByRole('button', {
      name: 'Rezervacija potrjena',
    })).toBeOnTheScreen();

    expect(
      screen.queryAllByRole('button', {
        name: /^Neprebrano:/,
      })
    ).toHaveLength(0);
  });
});