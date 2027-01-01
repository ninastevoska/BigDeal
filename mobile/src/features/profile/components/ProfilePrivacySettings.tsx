import {
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';

import { profileRepository } from '@/data/repositories/profileRepository';

import { FormMessage } from '@/shared/components/FormMessage';
import { LoadingState } from '@/shared/components/LoadingState';
import { SecondaryButton } from '@/shared/components/SecondaryButton';

import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

import { ProfileSection } from './ProfileSection';

type ScreenState =
  | { status: 'loading' }
  | { status: 'error' }
  | {
      status: 'ready';
      enabled: boolean;
    };

type Props = {
  userId: string;
};

export function ProfilePrivacySettings({ userId }: Props) {
  const [state, setState] = useState<ScreenState>({
    status: 'loading',
  });

  const [reloadKey, setReloadKey] = useState(0);

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState('');

  const operationLocked = useRef(false);

  // Naložimo trenutno nastavitev zasebnosti.
  useEffect(() => {
    let active = true;

    async function loadPreference() {
      try {
        const enabled =
          await profileRepository.getTeamSearchPreference();

        if (!active) return;

        setState({
          status: 'ready',
          enabled,
        });

      } catch {
        if (active) {
          setState({ status: 'error' });
        }
      }
    }

    loadPreference();

    return () => {
      active = false;
    };
  }, [userId, reloadKey]);

  async function changePreference(enabled: boolean) {
    if (
      state.status !== 'ready' ||
      operationLocked.current
    ) {
      return;
    }

    operationLocked.current = true;

    setSaving(true);
    setError('');

    try {
      await profileRepository.updateTeamSearchPreference(
        enabled
      );

      setState({
        status: 'ready',
        enabled,
      });

    } catch {
      setError(
        'Nastavitve ni bilo mogoče shraniti. Poskusi znova.'
      );

    } finally {
      operationLocked.current = false;
      setSaving(false);
    }
  }

  function reload() {
    setState({ status: 'loading' });
    setError('');
    setReloadKey(value => value + 1);
  }

  return (
    <ProfileSection title="Zasebnost">
      {state.status === 'loading' ? (
        <LoadingState message="Nalaganje nastavitev ..." />
      ) : null}

      {state.status === 'error' ? (
        <>
          <FormMessage
            type="error"
            message="Nastavitev zasebnosti ni bilo mogoče naložiti."
          />

          <SecondaryButton
            title="Poskusi znova"
            onPress={reload}
            size="compact"
          />
        </>
      ) : null}

      {state.status === 'ready' ? (
        <>
          <View style={styles.row}>
            <View style={styles.info}>
              <Text style={styles.label}>
                Dovoli iskanje mojega profila
              </Text>

              <Text style={styles.description}>
                Upravljavci podjetij te lahko najdejo
                po imenu in priimku ter vidijo tvojo
                profilno fotografijo.
              </Text>
            </View>

            <Switch
              value={state.enabled}
              onValueChange={changePreference}
              disabled={saving}
              accessibilityLabel="Dovoli iskanje mojega profila"
              trackColor={{
                false: colors.border,
                true: colors.offerReservableAction,
              }}
              thumbColor={colors.textInverse}
            />
          </View>

          <View style={styles.divider} />

          <Text style={styles.hint}>
            Ta nastavitev ne vpliva na dostop do
            profila znotraj podjetja, v katerem imaš
            aktivno članstvo ali veljavno povabilo.
          </Text>

          {error ? (
            <FormMessage
              type="error"
              message={error}
            />
          ) : null}
        </>
      ) : null}
    </ProfileSection>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },

  info: {
    flex: 1,
    gap: spacing.xs,
  },

  label: {
    ...typography.cardTitle,
    color: colors.text,
  },

  description: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },

  divider: {
    height: 1,
    backgroundColor: colors.border,
  },

  hint: {
    ...typography.caption,
    color: colors.textSecondary,
  },
});