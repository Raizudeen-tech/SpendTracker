import ReactNativeBiometrics, { BiometryType, BiometryTypes } from 'react-native-biometrics';

const AUTH_TYPE = {
  FINGERPRINT: 1,
  FACIAL_RECOGNITION: 2,
  IRIS: 3,
} as const;

const rnBiometrics = new ReactNativeBiometrics();

async function getSensorStatus(): Promise<{
  available: boolean;
  biometryType: BiometryType | undefined;
  error?: string;
}> {
  const status = await rnBiometrics.isSensorAvailable();
  return {
    available: status.available,
    biometryType: status.biometryType || undefined,
    error: status.error,
  };
}

/**
 * Check if the device has biometric hardware
 */
export async function hasBiometricHardware(): Promise<boolean> {
  try {
    const { available } = await getSensorStatus();
    return available;
  } catch (error) {
    console.error('Error checking biometric hardware:', error);
    return false;
  }
}

/**
 * Check if biometrics are enrolled (fingerprint/face registered)
 */
export async function isBiometricEnrolled(): Promise<boolean> {
  try {
    const { available, error } = await getSensorStatus();
    if (!available && error && error.toLowerCase().includes('not enrolled')) {
      return false;
    }
    return available;
  } catch (error) {
    console.error('Error checking biometric enrollment:', error);
    return false;
  }
}

/**
 * Get supported authentication types
 */
export async function getSupportedAuthTypes(): Promise<number[]> {
  try {
    const { available, biometryType } = await getSensorStatus();
    if (!available || !biometryType) return [];

    switch (biometryType) {
      case BiometryTypes.FaceID:
        return [AUTH_TYPE.FACIAL_RECOGNITION];
      case BiometryTypes.TouchID:
        return [AUTH_TYPE.FINGERPRINT];
      case BiometryTypes.Biometrics:
        return [AUTH_TYPE.FINGERPRINT];
      default:
        return [];
    }
  } catch (error) {
    console.error('Error getting supported auth types:', error);
    return [];
  }
}

/**
 * Get a user-friendly name for the biometric type
 */
export async function getBiometricTypeName(): Promise<string> {
  const types = await getSupportedAuthTypes();
  
  if (types.includes(AUTH_TYPE.FACIAL_RECOGNITION)) {
    return 'Face ID';
  } else if (types.includes(AUTH_TYPE.FINGERPRINT)) {
    return 'Fingerprint';
  } else if (types.includes(AUTH_TYPE.IRIS)) {
    return 'Iris';
  }
  
  return 'Biometric';
}

/**
 * Authenticate user with biometrics
 */
export async function authenticateWithBiometrics(
  promptMessage?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const status = await getSensorStatus();
    if (!status.available) {
      return {
        success: false,
        error: status.error || 'Biometric hardware not available on this device',
      };
    }

    // Get biometric type name
    const biometricType = await getBiometricTypeName();

    // Authenticate
    const result = await rnBiometrics.simplePrompt({
      promptMessage: promptMessage || `Authenticate with ${biometricType}`,
      cancelButtonText: 'Cancel',
    });

    if (result.success) {
      return { success: true };
    } else {
      return {
        success: false,
        error: result.error || 'Authentication failed',
      };
    }
  } catch (error: any) {
    console.error('Biometric authentication error:', error);
    return {
      success: false,
      error: error.message || 'An error occurred during authentication',
    };
  }
}

/**
 * Check if biometric authentication can be used
 */
export async function canUseBiometrics(): Promise<{
  available: boolean;
  reason?: string;
}> {
  const hasHardware = await hasBiometricHardware();
  if (!hasHardware) {
    return {
      available: false,
      reason: 'This device does not support biometric authentication',
    };
  }

  const isEnrolled = await isBiometricEnrolled();
  if (!isEnrolled) {
    return {
      available: false,
      reason: 'No biometrics enrolled. Please set up fingerprint or face recognition in device settings.',
    };
  }

  return { available: true };
}
