import {
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';

import {
  act,
  renderHook,
  waitFor,
} from '@testing-library/react-native';

import { AppState } from 'react-native';

import { notificationRepository } from '@/data/repositories/notificationRepository';
import { useAuthSession } from '@/shared/hooks/useAuthSession';

import {
  NotificationProvider,
  useNotifications,
} from '../NotificationProvider';


jest.mock('@/data/repositories/notificationRepository', () => ({
  notificationRepository: {
    getUnreadCount: jest.fn(),
    subscribe: jest.fn(),
  },
}));

jest.mock('@/shared/hooks/useAuthSession', () => ({
  useAuthSession: jest.fn(),
}));


const session = useAuthSession as unknown as jest.Mock<() => unknown>;

const getUnreadCount = jest.mocked(
  notificationRepository.getUnreadCount
);

const subscribe = jest.mocked(
  notificationRepository.subscribe
);

const unsubscribe = jest.fn();
const removeAppStateListener = jest.fn();


beforeEach(() => {
  jest.resetAllMocks();

  jest.spyOn(AppState, 'addEventListener').mockReturnValue({
    remove: removeAppStateListener,
  });

  session.mockReturnValue({
    user: { id: 'u1' },
  });

  getUnreadCount.mockResolvedValue(5);
  subscribe.mockReturnValue(unsubscribe);
});


describe('NotificationProvider', () => {
  it('gostu ne nalaga obvestil', async () => {
    session.mockReturnValue({ user: null });

    const { result } = await renderHook(
      () => useNotifications(),
      { wrapper: NotificationProvider }
    );

    expect(result.current.unreadCount).toBe(0);
    expect(getUnreadCount).not.toHaveBeenCalled();
    expect(subscribe).not.toHaveBeenCalled();
  });


  it('pridobi število neprebranih obvestil prijavljenega uporabnika', async () => {
    const { result } = await renderHook(
      () => useNotifications(),
      { wrapper: NotificationProvider }
    );

    await waitFor(() => {
      expect(result.current.unreadCount).toBe(5);
    });

    expect(getUnreadCount).toHaveBeenCalledWith('u1');

    expect(subscribe).toHaveBeenCalledWith(
      'u1',
      expect.any(Function)
    );
  });


  it('združi zaporedne Realtime dogodke in osveži števec', async () => {
    const { result } = await renderHook(
      () => useNotifications(),
      { wrapper: NotificationProvider }
    );

    await waitFor(() => {
      expect(result.current.unreadCount).toBe(5);
    });

    getUnreadCount.mockResolvedValue(8);

    const onChange = subscribe.mock.calls[0][1];

    await act(async () => {
      onChange();
      onChange();
      onChange();
    });

    await waitFor(() => {
      expect(result.current.unreadCount).toBe(8);
    });

    expect(getUnreadCount).toHaveBeenCalledTimes(2);
    expect(result.current.revision).toBe(1);
  });


  it('ob napaki pri osvežitvi ohrani zadnje znano število', async () => {
    const { result } = await renderHook(
      () => useNotifications(),
      { wrapper: NotificationProvider }
    );

    await waitFor(() => {
      expect(result.current.unreadCount).toBe(5);
    });

    getUnreadCount.mockRejectedValue(
      new Error('Network error')
    );

    await act(async () => {
      result.current.refresh();
    });

    await waitFor(() => {
      expect(getUnreadCount).toHaveBeenCalledTimes(2);
    });

    expect(result.current.unreadCount).toBe(5);
  });


  it('ob menjavi uporabnika odstrani staro naročnino in naloži novo stanje', async () => {
    const { result, rerender } = await renderHook(
      () => useNotifications(),
      { wrapper: NotificationProvider }
    );

    await waitFor(() => {
      expect(result.current.unreadCount).toBe(5);
    });

    session.mockReturnValue({
      user: { id: 'u2' },
    });

    getUnreadCount.mockResolvedValue(2);

    await rerender(undefined);

    await waitFor(() => {
      expect(result.current.userId).toBe('u2');
      expect(result.current.unreadCount).toBe(2);
    });

    expect(unsubscribe).toHaveBeenCalledTimes(1);
    expect(removeAppStateListener).toHaveBeenCalledTimes(1);

    expect(getUnreadCount).toHaveBeenCalledWith('u2');

    expect(subscribe).toHaveBeenCalledWith(
      'u2',
      expect.any(Function)
    );
  });


  it('ob odstranitvi komponente prekine naročnini', async () => {
    const { unmount } = await renderHook(
      () => useNotifications(),
      { wrapper: NotificationProvider }
    );

    await unmount();

    expect(unsubscribe).toHaveBeenCalledTimes(1);
    expect(removeAppStateListener).toHaveBeenCalledTimes(1);
  });
});