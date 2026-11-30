// Nishan Network Status Hook
// Uses NetInfo for online/offline detection

import { useState, useEffect } from 'react';
import NetInfo, { NetInfoState } from '@react-native-community/netinfo';

export interface NetworkStatus {
  isConnected: boolean;
  isOnline: boolean;
  isOffline: boolean;
  isInternetReachable: boolean | null;
}

export function useNetworkStatus(): NetworkStatus {
  const [status, setStatus] = useState<NetworkStatus>({
    isConnected: true,
    isOnline: true,
    isOffline: false,
    isInternetReachable: true,
  });

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state: NetInfoState) => {
      const isConnected = state.isConnected ?? true;
      const isReachable = state.isInternetReachable ?? true;
      const isOnline = isConnected && (isReachable !== false);

      setStatus({
        isConnected,
        isOnline,
        isOffline: !isOnline,
        isInternetReachable: state.isInternetReachable,
      });
    });

    return () => unsubscribe();
  }, []);

  return status;
}
