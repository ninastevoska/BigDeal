import { useRef, useState } from 'react';

import {
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  CameraView,
  useCameraPermissions,
  type BarcodeScanningResult,
} from 'expo-camera';

import { AppIcon } from '@/shared/components/AppIcon';
import { PrimaryButton } from '@/shared/components/PrimaryButton';
import { SecondaryButton } from '@/shared/components/SecondaryButton';

import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

type Props = {
  onScan: (code: string) => void;
  disabled?: boolean;
};

export function PickupScanner({
  onScan,
  disabled = false,
}: Props) {
  const [permission, requestPermission] =
    useCameraPermissions();

  const [cameraOpen, setCameraOpen] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [message, setMessage] = useState('');

  // Preprečimo večkratno zaznavanje iste kode.
  const scanLocked = useRef(false);

  async function openCamera() {
    if (disabled || requesting) return;

    setRequesting(true);
    setMessage('');

    try {
      const result = permission?.granted
        ? permission
        : await requestPermission();

      if (!result.granted) {
        setMessage(
          'Dostop do kamere ni dovoljen. Uporabi ročni vnos kode ali omogoči kamero v nastavitvah.'
        );

        return;
      }

      scanLocked.current = false;
      setCameraOpen(true);
    } catch {
      setMessage(
        'Kamere trenutno ni mogoče odpreti. Uporabi ročni vnos kode.'
      );
    } finally {
      setRequesting(false);
    }
  }

  function closeCamera() {
    scanLocked.current = true;
    setCameraOpen(false);
  }

  function handleScan(result: BarcodeScanningResult) {
    if (disabled || scanLocked.current) return;

    const code = result.data.trim();

    if (!code) return;

    // Po zaznavi kode kamero zapremo in kodo predamo
    // nadrejeni komponenti v preverjanje.
    closeCamera();
    onScan(code);
  }

  function handleCameraError() {
    closeCamera();

    setMessage(
      'Kamere ni bilo mogoče zagnati. Uporabi ročni vnos kode.'
    );
  }

  const showCamera =
    cameraOpen && permission?.granted && !disabled;

  return (
    <View style={styles.container}>
      <View style={styles.preview}>
        {showCamera ? (
          <>
            <CameraView
              style={styles.camera}
              facing="back"
              barcodeScannerSettings={{
                barcodeTypes: ['qr'],
              }}
              onBarcodeScanned={handleScan}
              onMountError={handleCameraError}
            />

            <View
              pointerEvents="none"
              style={styles.overlay}
            >
              <View style={styles.scanFrame} />
            </View>
          </>
        ) : (
          <View style={styles.placeholder}>
            <AppIcon
              name="scan-qr-code"
              size={64}
              color={colors.textInverse}
            />

            <Text style={styles.placeholderText}>
              Skeniraj QR-kodo kupca
            </Text>
          </View>
        )}
      </View>

      {showCamera ? (
        <>
          <Text style={styles.description}>
            Usmeri kamero proti QR-kodi.
          </Text>

          <SecondaryButton
            title="Zapri kamero"
            onPress={closeCamera}
            fullWidth
          />
        </>
      ) : (
        <PrimaryButton
          title="Začni skeniranje"
          onPress={openCamera}
          loading={requesting}
          disabled={disabled}
          fullWidth
        />
      )}

      {message !== '' && (
        <Text
          style={styles.message}
          accessibilityLiveRegion="polite"
        >
          {message}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },

  preview: {
    width: '100%',
    height: 280,
    borderRadius: radius.lg,
    backgroundColor: colors.primaryPressed,
    overflow: 'hidden',
  },

  camera: {
    width: '100%',
    height: '100%',
  },

  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },

  scanFrame: {
    width: '65%',
    maxWidth: 210,
    aspectRatio: 1,
    borderWidth: 2,
    borderColor: colors.accent,
    borderRadius: radius.lg,
  },

  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
  },

  placeholderText: {
    ...typography.bodySmall,
    color: colors.textInverse,
    textAlign: 'center',
  },

  description: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    textAlign: 'center',
  },

  message: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});