import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { render, renderHook, screen, userEvent } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { ExternalLink } from '../external-link';
import { ThemedText } from '../themed-text';
import { ThemedView } from '../themed-view';

// Navigacija Expo Routerja in brskalnik sta nadomeščena s preprostimi
// komponentami, da preverimo samo nastavitve zavihkov in povezav.
const mockOpenBrowserAsync = jest.fn<
  (url: string, options?: unknown) => Promise<unknown>
>();

const mockRouter = { push: jest.fn(), navigate: jest.fn() };
let mockParams: Record<string, string | undefined> = {};
let mockAuth: { user: unknown; loading: boolean } = { user: null, loading: false };

jest.mock('@/shared/hooks/useAuthSession', () => ({
  useAuthSession: () => mockAuth,
}));

let mockColorScheme: 'light' | 'dark' = 'light';
let mockUnreadCount = 0;

const mockRefresh = jest.fn();


// V navigacijskih testih ne vzpostavljamo dejanske
// povezave s Supabase in Realtime.
jest.mock('@/features/notifications/NotificationProvider', () => ({
  NotificationProvider: ({ children }: { children: ReactNode }) => (
    <>{children}</>
  ),

  useNotifications: () => ({
    unreadCount: mockUnreadCount,
    revision: 0,
    refresh: mockRefresh,
  }),
}));


jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
  __esModule: true,
  default: () => mockColorScheme,
}));


jest.mock('expo-web-browser', () => ({
  openBrowserAsync: (url: string, options?: unknown) =>
    mockOpenBrowserAsync(url, options),

  WebBrowserPresentationStyle: {
    AUTOMATIC: 'automatic',
  },
}));


jest.mock('expo-router', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { Pressable: MockPressable, Text: MockText, View: MockView } = require('react-native');

  return {
    DarkTheme: { dark: true },
    DefaultTheme: { dark: false },

    ThemeProvider: ({ children }: { children: ReactNode }) => (
      <MockView>{children}</MockView>
    ),

    useRouter: () => mockRouter,
    useLocalSearchParams: () => mockParams,

    // Stack izriše imena svojih zaslonov, da preverimo,
    // katere poti obstajajo.
    Stack: Object.assign(
      ({ children }: { children: ReactNode }) => (
        <MockView testID="stack">{children}</MockView>
      ),
      {
        Screen: ({
          name,
          options,
        }: {
          name: string;
          options?: { title?: string };
        }) => (
          <MockText>
            {`zaslon:${name}${options?.title ? `:${options.title}` : ''}`}
          </MockText>
        ),
      }
    ),

    Link: ({
      href,
      onPress,
      children,
    }: {
      href: string;
      onPress: (event: unknown) => void;
      children: ReactNode;
    }) => (
      <MockPressable
        accessibilityRole="link"
        accessibilityLabel={href}
        onPress={() =>
          onPress({ preventDefault: () => {} })
        }
      >
        <MockText>{children}</MockText>
      </MockPressable>
    ),
  };
});


jest.mock('expo-router/native-tabs', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { Text: MockText, View: MockView } = require('react-native');

  const NativeTabs = ({ children }: { children: ReactNode }) => (
    <MockView>{children}</MockView>
  );

  const Trigger = ({
    name,
    children,
  }: {
    name: string;
    children: ReactNode;
  }) => (
    <MockView testID={`tab-${name}`}>
      {children}
    </MockView>
  );

  Trigger.Label = function TriggerLabel({
    children,
  }: {
    children: ReactNode;
  }) {
    return <MockText>{children}</MockText>;
  };

  Trigger.Icon = function TriggerIcon() {
    return null;
  };

  Trigger.Badge = function TriggerBadge({
    children,
  }: {
    children: ReactNode;
  }) {
    return (
      <MockText testID="notification-badge">
        {children}
      </MockText>
    );
  };

  NativeTabs.Trigger = Trigger;

  return { NativeTabs };
});


jest.mock('expo-router/ui', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const React = require('react');

  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { View: MockView } = require('react-native');

  const Passthrough = ({ children }: { children: ReactNode }) => (
    <MockView>{children}</MockView>
  );

  return {
    Tabs: Passthrough,
    TabList: Passthrough,
    TabSlot: () => null,

    TabTrigger: ({
      name,
      href,
      children,
    }: {
      name: string;
      href: string;
      children: React.ReactElement;
    }) => (
      <MockView testID={`tab-${name}-${href}`}>
        {React.cloneElement(children, {
          isFocused: name === 'home',
        })}
      </MockView>
    ),
  };
});


jest.mock('expo-symbols', () => ({
  SymbolView: () => null,
}));

jest.mock('expo-splash-screen', () => ({
  preventAutoHideAsync: jest.fn(),
  hideAsync: jest.fn(() => Promise.resolve()),
}));

jest.mock('@/components/animated-icon', () => ({
  AnimatedSplashOverlay: () => null,
}));


beforeEach(() => {
  jest.clearAllMocks();

  mockColorScheme = 'light';
  mockUnreadCount = 0;

  mockOpenBrowserAsync.mockResolvedValue({});
});


describe('ThemedText in ThemedView', () => {
  it('uporabita barve svetle teme', async () => {
    await render(
      <ThemedView testID="view" type="backgroundElement">
        <ThemedText themeColor="textSecondary">
          Besedilo
        </ThemedText>
      </ThemedView>
    );

    expect(screen.getByText('Besedilo')).toHaveStyle({
      color: '#60646C',
    });

    expect(screen.getByTestId('view')).toHaveStyle({
      backgroundColor: '#F0F0F3',
    });
  });


  it('uporabita barve temne teme', async () => {
    mockColorScheme = 'dark';

    await render(
      <ThemedView testID="view">
        <ThemedText>Besedilo</ThemedText>
      </ThemedView>
    );

    expect(screen.getByText('Besedilo')).toHaveStyle({
      color: '#ffffff',
    });

    expect(screen.getByTestId('view')).toHaveStyle({
      backgroundColor: '#000000',
    });
  });


  it('podpre vse vrste besedila', async () => {
    const types = [
      'default',
      'title',
      'small',
      'smallBold',
      'subtitle',
      'link',
      'linkPrimary',
      'code',
    ] as const;

    await render(
      <View>
        {types.map(type => (
          <ThemedText key={type} type={type}>
            {type}
          </ThemedText>
        ))}
      </View>
    );

    expect(screen.getByText('title')).toHaveStyle({
      fontSize: 48,
    });

    expect(screen.getByText('linkPrimary')).toHaveStyle({
      color: '#3c87f7',
    });
  });
});


describe('useTheme in useColorScheme', () => {
  it('useTheme vrne paleto glede na sistemsko temo', async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { useTheme } = require('@/hooks/use-theme');

    mockColorScheme = 'dark';

    const { result } = await renderHook(() => useTheme());

    expect(result.current.background).toBe('#000000');
  });


  it('spletna različica po hidraciji vrne sistemsko temo', async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { useColorScheme } = require('@/hooks/use-color-scheme.web');

    mockColorScheme = 'dark';

    const { result } = await renderHook(() => useColorScheme());

    expect(result.current).toBe('dark');
  });
});


describe('ExternalLink', () => {
  it('na telefonu odpre povezavo v brskalniku aplikacije', async () => {
    const user = userEvent.setup();

    await render(
      <ExternalLink href="https://docs.expo.dev">
        Docs
      </ExternalLink>
    );

    await user.press(
      screen.getByRole('link', {
        name: 'https://docs.expo.dev',
      })
    );

    expect(mockOpenBrowserAsync).toHaveBeenCalledWith(
      'https://docs.expo.dev',
      {
        presentationStyle: 'automatic',
      }
    );
  });
});


describe('Zavihki aplikacije', () => {
  it('na telefonu prikažejo zavihke Domov, Zemljevid, Rezervacije in Profil', async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const AppTabs = require('../app-tabs.native').default;

    await render(<AppTabs />);

    expect(screen.getByTestId('tab-index'))
      .toHaveTextContent('Domov');

    expect(screen.getByTestId('tab-map'))
      .toHaveTextContent('Zemljevid');

    expect(screen.getByTestId('tab-reservations'))
      .toHaveTextContent('Rezervacije');

    expect(screen.getByTestId('tab-profile'))
      .toHaveTextContent('Profil');
  });


  it('na spletu zavihki vodijo na /, /map, /reservations in /profile', async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const AppTabs = require('../app-tabs.web').default;

    await render(<AppTabs />);

    expect(screen.getByTestId('tab-home-/'))
      .toHaveTextContent(/Domov/);

    expect(screen.getByTestId('tab-map-/map'))
      .toHaveTextContent(/Zemljevid/);

    expect(screen.getByTestId('tab-reservations-/reservations'))
      .toHaveTextContent(/Rezervacije/);

    expect(screen.getByTestId('tab-profile-/profile'))
      .toHaveTextContent(/Profil/);
  });


  it('na telefonu prikaže celotno število neprebranih obvestil', async () => {
    mockUnreadCount = 125;

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const AppTabs = require('../app-tabs.native').default;

    await render(<AppTabs />);

    expect(screen.getByTestId('notification-badge'))
      .toHaveTextContent(/^125$/);

    expect(screen.getByTestId('tab-profile'))
      .toHaveTextContent(/125/);
  });


  it('na telefonu brez neprebranih obvestil ne prikaže števca', async () => {
    mockUnreadCount = 0;

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const AppTabs = require('../app-tabs.native').default;

    await render(<AppTabs />);

    expect(
      screen.queryByTestId('notification-badge')
    ).toBeNull();
  });


  it('na spletu prikaže celotno število neprebranih obvestil', async () => {
    mockUnreadCount = 125;

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const AppTabs = require('../app-tabs.web').default;

    await render(<AppTabs />);

    expect(screen.getByText('125')).toBeOnTheScreen();

    expect(screen.getByTestId('tab-profile-/profile'))
      .toHaveTextContent(/125/);
  });


  it('na spletu brez neprebranih obvestil ne prikaže števca', async () => {
    mockUnreadCount = 0;

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const AppTabs = require('../app-tabs.web').default;

    await render(<AppTabs />);

    expect(screen.queryByText('0')).toBeNull();
  });


  it('glavna postavitev ima kupčeve zavihke in ponudnikov zaslon ter zadrži začetni zaslon', async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const SplashScreen = require('expo-splash-screen');

    let RootLayout: () => React.JSX.Element = () => <View />;

    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      RootLayout = require('@/app/_layout').default;
    });

    await render(<RootLayout />);

    expect(
      screen.getByText('zaslon:(tabs)')
    ).toBeOnTheScreen();

    expect(
      screen.getByText('zaslon:provider:Ponudnik')
    ).toBeOnTheScreen();

    expect(
      SplashScreen.preventAutoHideAsync
    ).toHaveBeenCalled();
  });


  it('postavitev kupca prikaže glavo in zavihke', async () => {
    jest.doMock('@/components/app-tabs', () => ({
      __esModule: true,
      default: () => <Text>Zavihki</Text>,
    }));

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const BuyerTabsLayout = require('@/app/(tabs)/_layout').default;

    await render(<BuyerTabsLayout />);

    expect(screen.getByText('BigDeal.'))
      .toBeOnTheScreen();

    expect(screen.getByText('Zavihki'))
      .toBeOnTheScreen();
  });


  it('gost v glavi vidi Prijavi se, ki odpre profil', async () => {
    const user = userEvent.setup();
    mockAuth = { user: null, loading: false };

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const BuyerHeader = require('@/shared/components/BuyerHeader').default;

    await render(<BuyerHeader />);

    expect(screen.queryByText('Ponudnik')).toBeNull();
    await user.press(screen.getByRole('button', { name: 'Prijavi se' }));
    expect(mockRouter.navigate).toHaveBeenCalledWith('/profile');
  });


  it('prijavljen uporabnik v glavi vidi začetnice, ki odprejo profil', async () => {
    const user = userEvent.setup();
    mockAuth = {
      user: { id: 'u1', email: 'nina@primer.si', user_metadata: { first_name: 'Nina', last_name: 'Stevoska' } },
      loading: false,
    };

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const BuyerHeader = require('@/shared/components/BuyerHeader').default;

    await render(<BuyerHeader />);

    expect(screen.getByText('NS')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Prijavi se' })).toBeNull();
    await user.press(screen.getByRole('button', { name: 'Odpri moj profil' }));
    expect(mockRouter.navigate).toHaveBeenCalledWith('/profile');
  });


  it('med preverjanjem prijave glava ne prikaže gumba', async () => {
    mockAuth = { user: null, loading: true };

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const BuyerHeader = require('@/shared/components/BuyerHeader').default;

    await render(<BuyerHeader />);

    expect(screen.getByText('BigDeal.')).toBeOnTheScreen();
    expect(screen.queryByRole('button')).toBeNull();
  });


  it.each([
    [{ given_name: 'Tilen', family_name: 'Mlakar' }, 'tilen@gmail.com', 'TM'],
    [{ full_name: 'Eva Marija Zupančič' }, 'eva@primer.si', 'EM'],
    [{ name: 'Jan' }, 'jan@primer.si', 'J'],
    [{}, 'kupec@bigdeal.test', 'K'],
    [undefined, undefined, '?'],
  ])('začetnice iz %p', (metadata, email, initials) => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { getUserInitials } = require('@/shared/components/BuyerHeader');

    expect(getUserInitials({ id: 'u1', email, user_metadata: metadata })).toBe(initials);
  });


  it('zavihek reservations odpre zaslon lastnih rezervacij', async () => {
    jest.doMock(
      '@/features/reservations/screens/ReservationsTab/ReservationsTabScreen',
      () => ({
        __esModule: true,
        default: () => <Text>Moje rezervacije</Text>,
      })
    );

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const ReservationsTab = require('@/app/(tabs)/reservations').default;

    await render(<ReservationsTab />);

    expect(screen.getByText('Moje rezervacije'))
      .toBeOnTheScreen();
  });


  it('zavihek profile odpre prijavo oziroma profil', async () => {
    jest.doMock(
      '@/features/profile/screens/ProfileTab/ProfileTabScreen',
      () => ({
        __esModule: true,
        default: () => <Text>Prijava ali profil</Text>,
      })
    );

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const ProfileTab = require('@/app/(tabs)/profile').default;

    await render(<ProfileTab />);

    expect(screen.getByText('Prijava ali profil'))
      .toBeOnTheScreen();
  });


  it('zavihek map odpre zaslon zemljevida', async () => {
    jest.doMock(
      '@/features/map/screens/Map/MapScreen',
      () => ({
        __esModule: true,
        default: () => <Text>Interaktivni zemljevid</Text>,
      })
    );

    let MapTab: () => React.JSX.Element = () => <View />;

    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      MapTab = require('@/app/(tabs)/map').default;
    });

    await render(<MapTab />);

    expect(
      screen.getByText('Interaktivni zemljevid')
    ).toBeOnTheScreen();
  });


  it('pot /provider odpre ponudnikov način', async () => {
    jest.doMock(
      '@/features/provider/screens/ProviderStart/ProviderStartScreen',
      () => ({
        __esModule: true,
        default: () => <Text>Ponudnikov način</Text>,
      })
    );

    let ProviderTab: () => React.JSX.Element = () => <View />;

    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      ProviderTab = require('@/app/provider').default;
    });

    await render(<ProviderTab />);

    expect(
      screen.getByText('Ponudnikov način')
    ).toBeOnTheScreen();
  });


  it('pot /provider preda podjetje, izbrano v profilu', async () => {
    const received: unknown[] = [];
    mockParams = { businessId: 'b2' };
    jest.doMock(
      '@/features/provider/screens/ProviderStart/ProviderStartScreen',
      () => ({
        __esModule: true,
        default: (props: { initialBusinessId: string | null; openPicker: boolean }) => {
          received.push(props.initialBusinessId, props.openPicker);
          return <Text>Ponudnikov način</Text>;
        },
      })
    );

    let ProviderTab: () => React.JSX.Element = () => <View />;

    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      ProviderTab = require('@/app/provider').default;
    });

    await render(<ProviderTab />);

    expect(received).toEqual(['b2', false]);

    received.length = 0;
    mockParams = { picker: '1' };
    await render(<ProviderTab />);
    expect(received).toEqual([null, true]);
    mockParams = {};
  });
});