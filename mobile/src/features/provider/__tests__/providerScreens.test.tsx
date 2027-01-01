import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import {
  act,
  render,
  screen,
  userEvent,
  waitFor,
} from "@testing-library/react-native";

import {
  type ProviderBusiness,
  type ProviderPermissions,
  providerRepository,
} from "@/data/repositories/providerRepository";
import { supabase } from "@/data/supabase/client";
import type { SupabaseMock } from "@/test-utils/supabaseMock";

import { BusinessPicker } from "../components/BusinessPicker";
import { ProviderActionCard } from "../components/ProviderActionCard";
import { ProviderSignIn } from "../components/ProviderSignIn";
import ProviderHomeScreen from "../screens/ProviderHome/ProviderHomeScreen";
import ProviderStartScreen from "../screens/ProviderStart/ProviderStartScreen";

jest.mock("@/data/supabase/client", () => ({
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  supabase: require("@/test-utils/supabaseMock").createSupabaseMock(),
}));

jest.mock("@/data/repositories/providerRepository", () => ({
  providerRepository: {
    getMyBusinesses: jest.fn(),
    getFirstName: jest.fn(),
    getTodayPickupCount: jest.fn(),
  },
}));

const mockRouter = { navigate: jest.fn() };
jest.mock("expo-router", () => ({
  useRouter: () => mockRouter,
}));

const mockSupabase = supabase as unknown as SupabaseMock;
const mockRepository = providerRepository as unknown as {
  getMyBusinesses: jest.Mock<() => Promise<ProviderBusiness[]>>;
  getFirstName: jest.Mock<(userId: string) => Promise<string | null>>;
  getTodayPickupCount: jest.Mock<(businessId: string) => Promise<number>>;
};

const noPermissions: ProviderPermissions = {
  canManageOffers: false,
  canManageReservations: false,
  canConfirmPickups: false,
  canViewStatistics: false,
  canManageTeam: false,
  canViewAuditLogs: false,
};

const allPermissions: ProviderPermissions = {
  canManageOffers: true,
  canManageReservations: true,
  canConfirmPickups: true,
  canViewStatistics: true,
  canManageTeam: true,
  canViewAuditLogs: true,
};

function createBusiness(
  overrides: Partial<ProviderBusiness> = {},
): ProviderBusiness {
  return {
    id: "b1",
    name: "Pekarna Zlato Zrno",
    logoPath: null,
    verificationStatus: "VERIFIED",
    rejectionReason: null,
    isActive: true,
    role: "EMPLOYEE",
    locationId: "l1",
    locationName: "Pekarna Center",
    permissions: {
      ...noPermissions,
      canConfirmPickups: true,
      canManageReservations: true,
    },
    ...overrides,
  };
}

const owner = createBusiness({ role: "OWNER", permissions: allPermissions });
const cafe = createBusiness({
  id: "b2",
  name: "Kavarna Aroma",
  role: "OWNER",
  locationName: "Kavarna Center",
  permissions: allPermissions,
});

type AuthCallback = (event: string) => void;
let authCallback: AuthCallback | undefined;

beforeEach(() => {
  jest.clearAllMocks();
  authCallback = undefined;
  mockSupabase.auth.onAuthStateChange.mockImplementation(
    (callback: unknown) => {
      authCallback = callback as AuthCallback;
      return { data: { subscription: { unsubscribe: jest.fn() } } };
    },
  );
  mockSupabase.auth.getSession.mockResolvedValue({
    data: { session: { user: { id: "user-1" } } },
    error: null,
  });
  mockSupabase.auth.signOut.mockResolvedValue({ error: null });
  mockRepository.getFirstName.mockResolvedValue("Sara");
  mockRepository.getTodayPickupCount.mockResolvedValue(3);
});

describe("ProviderActionCard", () => {
  it("prikaže oznako, število in se odzove na pritisk", async () => {
    const user = userEvent.setup();
    const onPress = jest.fn();
    await render(
      <ProviderActionCard
        label="Današnji prevzemi"
        icon="calendar-days"
        badge={3}
        onPress={onPress}
      />,
    );

    await user.press(
      screen.getByRole("button", { name: "Današnji prevzemi, 3" }),
    );

    expect(screen.getByText("3")).toBeOnTheScreen();
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("število 0 ne prikaže značke", async () => {
    await render(
      <ProviderActionCard
        label="Današnji prevzemi"
        icon="calendar-days"
        badge={0}
        onPress={() => {}}
      />,
    );

    expect(screen.getByRole("button", { name: "Današnji prevzemi" }))
      .toBeOnTheScreen();
    expect(screen.queryByText("0")).not.toBeOnTheScreen();
  });
});

describe("BusinessPicker", () => {
  it("prikaže podjetja z vlogo in statusom ter preda izbrano podjetje", async () => {
    const user = userEvent.setup();
    const onSelect = jest.fn();
    const onOpenBuyer = jest.fn();
    await render(
      <BusinessPicker
        businesses={[
          owner,
          createBusiness({
            id: "b3",
            name: "Nova trgovina",
            verificationStatus: "PENDING",
          }),
        ]}
        onSelect={onSelect}
        onOpenBuyer={onOpenBuyer}
      />,
    );

    expect(screen.getByText("Lastnik · Potrjeno")).toBeOnTheScreen();
    expect(screen.getByText("Zaposleni · Čaka na potrditev")).toBeOnTheScreen();

    await user.press(screen.getByRole("button", { name: "Nova trgovina" }));
    expect(onSelect).toHaveBeenCalledWith("b3");

    await user.press(screen.getByText("‹ Nazaj na odkrivanje ugodnosti"));
    expect(onOpenBuyer).toHaveBeenCalledTimes(1);
  });
});

describe("ProviderSignIn", () => {
  it("brez podatkov prikaže napako in ne kliče prijave", async () => {
    const user = userEvent.setup();
    await render(<ProviderSignIn onOpenBuyer={() => {}} />);

    await user.press(screen.getByRole("button", { name: "Prijava" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Vnesi e-poštni naslov in geslo.",
    );
    expect(mockSupabase.auth.signInWithPassword).not.toHaveBeenCalled();
  });

  it("pošlje obrezan e-poštni naslov in geslo", async () => {
    const user = userEvent.setup();
    mockSupabase.auth.signInWithPassword.mockResolvedValue({
      data: {},
      error: null,
    });
    await render(<ProviderSignIn onOpenBuyer={() => {}} />);

    await user.type(
      screen.getByLabelText("E-poštni naslov"),
      " sara@pekarna.si ",
    );
    await user.type(screen.getByLabelText("Geslo"), "geslo123");
    await user.press(screen.getByRole("button", { name: "Prijava" }));

    expect(mockSupabase.auth.signInWithPassword).toHaveBeenCalledWith({
      email: "sara@pekarna.si",
      password: "geslo123",
    });
  });

  it.each([
    ["Invalid login credentials", "Napačen e-poštni naslov ali geslo."],
    [
      "Email not confirmed",
      "E-poštni naslov še ni potrjen. Preveri svojo e-pošto.",
    ],
    ["Something else", "Prijava ni uspela. Poskusi znova."],
  ])(
    "napako »%s« prikaže v slovenščini",
    async (serverMessage, shownMessage) => {
      const user = userEvent.setup();
      mockSupabase.auth.signInWithPassword.mockResolvedValue({
        data: {},
        error: { message: serverMessage },
      });
      await render(<ProviderSignIn onOpenBuyer={() => {}} />);

      await user.type(screen.getByLabelText("E-poštni naslov"), "a@b.si");
      await user.type(screen.getByLabelText("Geslo"), "x");
      await user.press(screen.getByRole("button", { name: "Prijava" }));

      expect(await screen.findByRole("alert")).toHaveTextContent(shownMessage);
    },
  );

  it("ob izpadu povezave prikaže sporočilo", async () => {
    const user = userEvent.setup();
    mockSupabase.auth.signInWithPassword.mockRejectedValue(
      new Error("offline"),
    );
    await render(<ProviderSignIn onOpenBuyer={() => {}} />);

    await user.type(screen.getByLabelText("E-poštni naslov"), "a@b.si");
    await user.type(screen.getByLabelText("Geslo"), "x");
    await user.press(screen.getByRole("button", { name: "Prijava" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Povezava z zalednim sistemom ni uspela.",
    );
  });

  it("v razvojnem načinu prikaže demo račune", async () => {
    await render(<ProviderSignIn onOpenBuyer={() => {}} />);

    expect(screen.getByText(/ponudnik@bigdeal\.test/)).toBeOnTheScreen();
  });
});

describe("ProviderHomeScreen", () => {
  function renderHome(
    business: ProviderBusiness,
    extra: Partial<Parameters<typeof ProviderHomeScreen>[0]> = {},
  ) {
    return render(
      <ProviderHomeScreen
        business={business}
        firstName="Sara"
        canSwitchBusiness={false}
        onSwitchBusiness={() => {}}
        onOpenBuyer={() => {}}
        onSignOut={() => {}}
        {...extra}
      />,
    );
  }

  it("blagajnik vidi skeniranje in današnje prevzeme s številom, ne pa objave ponudb", async () => {
    await renderHome(createBusiness());

    expect(screen.getByText("Živjo, Sara!")).toBeOnTheScreen();
    expect(screen.getByText("Pekarna Zlato Zrno")).toBeOnTheScreen();
    expect(screen.getByText("Zaposleni")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Skeniraj QR-kodo" }))
      .toBeOnTheScreen();
    expect(
      await screen.findByRole("button", { name: "Današnji prevzemi, 3" }),
    ).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Objavi ponudbo" })).not
      .toBeOnTheScreen();
    expect(mockRepository.getTodayPickupCount).toHaveBeenCalledWith("b1");
  });

  it("lastnik vidi vsa poslovna dejanja", async () => {
    await renderHome(owner);

    for (
      const label of [
        "Skeniraj QR-kodo",
        "Objavi ponudbo",
        "Upravljaj ponudbe",
        "Pregled rezervacij",
        "Poslovni pregled",
        "Upravljaj ekipo",
        "Podatki podjetja",
      ]
    ) {
      expect(screen.getByRole("button", { name: label })).toBeOnTheScreen();
    }
    expect(await screen.findByRole("button", { name: "Današnji prevzemi, 3" }))
      .toBeOnTheScreen();
  });

  it("brez pooblastil prikaže razlago in ne nalaga prevzemov", async () => {
    await renderHome(createBusiness({ permissions: noPermissions }));

    expect(screen.getByText(/nimaš dodeljenih poslovnih pooblastil/))
      .toBeOnTheScreen();
    expect(mockRepository.getTodayPickupCount).not.toHaveBeenCalled();
  });

  it("za nepotrjeno podjetje prikaže opozorilo", async () => {
    await renderHome(createBusiness({ verificationStatus: "PENDING" }));

    expect(screen.getByText(/čaka na potrditev/)).toBeOnTheScreen();
  });

  it("napaka pri štetju prevzemov ne skrije kartice", async () => {
    mockRepository.getTodayPickupCount.mockRejectedValue(new Error("network"));
    await renderHome(createBusiness());

    await waitFor(() =>
      expect(mockRepository.getTodayPickupCount).toHaveBeenCalled()
    );
    expect(screen.getByRole("button", { name: "Današnji prevzemi" }))
      .toBeOnTheScreen();
  });

  it("dejanje brez zaslona prikaže obvestilo, s povratnim klicem pa ga preda", async () => {
    const user = userEvent.setup();
    const { unmount } = await renderHome(createBusiness());

    await user.press(screen.getByRole("button", { name: "Skeniraj QR-kodo" }));
    expect(
      screen.getByText(
        "Zaslon »Skeniraj QR-kodo« bo dodan v naslednjem koraku.",
      ),
    ).toBeOnTheScreen();
    await unmount();

    const onAction = jest.fn<(key: string) => boolean>()
      .mockReturnValue(true);
    await renderHome(createBusiness(), { onAction });
    await user.press(screen.getByRole("button", { name: "Skeniraj QR-kodo" }));
    expect(onAction).toHaveBeenCalledWith("scanQr");
  });

  it("Odkrij ugodnosti, Odjava in Zamenjaj podjetje pokličejo ustrezne funkcije", async () => {
    const user = userEvent.setup();
    const onOpenBuyer = jest.fn();
    const onSignOut = jest.fn();
    const onSwitchBusiness = jest.fn();
    await renderHome(owner, {
      onOpenBuyer,
      onSignOut,
      onSwitchBusiness,
      canSwitchBusiness: true,
    });

    await user.press(screen.getByRole("button", { name: "Odkrij ugodnosti" }));
    await user.press(screen.getByRole("button", { name: "Odjava" }));
    await user.press(screen.getByRole("button", { name: "Zamenjaj podjetje" }));

    expect(onOpenBuyer).toHaveBeenCalledTimes(1);
    expect(onSignOut).toHaveBeenCalledTimes(1);
    expect(onSwitchBusiness).toHaveBeenCalledTimes(1);
  });

  it("brez imena prikaže splošen pozdrav, pri enem podjetju pa ne ponudi zamenjave", async () => {
    await renderHome(createBusiness(), { firstName: null });

    expect(screen.getByText("Živjo!")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Zamenjaj podjetje" })).not
      .toBeOnTheScreen();
  });
});

describe("ProviderStartScreen", () => {
  it("neprijavljenemu uporabniku prikaže prijavo", async () => {
    mockSupabase.auth.getSession.mockResolvedValue({
      data: { session: null },
      error: null,
    });

    await render(<ProviderStartScreen />);

    expect(await screen.findByText("Ponudnikov način")).toBeOnTheScreen();
    expect(mockRepository.getMyBusinesses).not.toHaveBeenCalled();
  });

  it("uporabniku brez podjetja ponudi odkrivanje ugodnosti", async () => {
    const user = userEvent.setup();
    mockRepository.getMyBusinesses.mockResolvedValue([]);

    await render(<ProviderStartScreen />);
    expect(await screen.findByText("Še nimaš podjetja")).toBeOnTheScreen();

    await user.press(screen.getByRole("button", { name: "Odkrij ugodnosti" }));
    expect(mockRouter.navigate).toHaveBeenCalledWith("/");
  });

  it("pri enem podjetju takoj odpre začetni zaslon", async () => {
    mockRepository.getMyBusinesses.mockResolvedValue([createBusiness()]);

    await render(<ProviderStartScreen />);

    expect(await screen.findByText("Živjo, Sara!")).toBeOnTheScreen();
    expect(screen.queryByText("Izberi podjetje")).not.toBeOnTheScreen();
    expect(mockRepository.getFirstName).toHaveBeenCalledWith("user-1");
  });

  it("pri več podjetjih najprej ponudi izbiro in omogoči zamenjavo", async () => {
    const user = userEvent.setup();
    mockRepository.getMyBusinesses.mockResolvedValue([owner, cafe]);

    await render(<ProviderStartScreen />);
    expect(await screen.findByText("Izberi podjetje")).toBeOnTheScreen();

    await user.press(screen.getByRole("button", { name: "Kavarna Aroma" }));
    expect(await screen.findByText("Kavarna Aroma")).toBeOnTheScreen();
    expect(screen.getByText("Živjo, Sara!")).toBeOnTheScreen();

    await user.press(screen.getByRole("button", { name: "Zamenjaj podjetje" }));
    expect(await screen.findByText("Izberi podjetje")).toBeOnTheScreen();
  });

  it("ob napaki prikaže sporočilo in omogoči ponoven poskus", async () => {
    const user = userEvent.setup();
    mockRepository.getMyBusinesses.mockRejectedValueOnce(new Error("network"));
    mockRepository.getMyBusinesses.mockResolvedValue([createBusiness()]);

    await render(<ProviderStartScreen />);
    expect(await screen.findByText("Napaka pri nalaganju")).toBeOnTheScreen();

    await user.press(screen.getByRole("button", { name: "Poskusi znova" }));
    expect(await screen.findByText("Živjo, Sara!")).toBeOnTheScreen();
  });

  it("odjava pokliče Supabase in ob dogodku SIGNED_OUT prikaže prijavo", async () => {
    jest.useFakeTimers();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    mockRepository.getMyBusinesses.mockResolvedValue([createBusiness()]);

    await render(<ProviderStartScreen />);
    await screen.findByText("Živjo, Sara!");

    await user.press(screen.getByRole("button", { name: "Odjava" }));
    expect(mockSupabase.auth.signOut).toHaveBeenCalledTimes(1);

    mockSupabase.auth.getSession.mockResolvedValue({
      data: { session: null },
      error: null,
    });
    await act(async () => {
      authCallback?.("SIGNED_OUT");
      jest.runOnlyPendingTimers();
    });

    expect(await screen.findByText("Ponudnikov način")).toBeOnTheScreen();
    jest.useRealTimers();
  });
});
