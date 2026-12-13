/**
 * Reactive geolocation hook with error and permission state.
 */
import { useState, useEffect, useRef } from 'react';

interface GeoState {
  coords: { lat: number; lng: number; accuracy?: number } | null;
  error: string | null;
  loading: boolean;
  permissionState: PermissionState | null;
}

export function useGeolocation(watch = false) {
  const [state, setState] = useState<GeoState>({
    coords: null,
    error: null,
    loading: true,
    permissionState: null,
  });
  const watchId = useRef<number | null>(null);

  useEffect(() => {
    if (!navigator.geolocation) {
      setState(s => ({ ...s, error: 'Geolocation not supported', loading: false }));
      return;
    }

    // Check permission state
    navigator.permissions?.query({ name: 'geolocation' }).then(result => {
      setState(s => ({ ...s, permissionState: result.state }));
      result.onchange = () => setState(s => ({ ...s, permissionState: result.state }));
    });

    const onSuccess = (pos: GeolocationPosition) => {
      setState({
        coords: {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        },
        error: null,
        loading: false,
        permissionState: 'granted',
      });
    };

    const onError = (err: GeolocationPositionError) => {
      setState(s => ({ ...s, error: err.message, loading: false }));
    };

    const options: PositionOptions = {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: watch ? 0 : 30000,
    };

    if (watch) {
      watchId.current = navigator.geolocation.watchPosition(onSuccess, onError, options);
    } else {
      navigator.geolocation.getCurrentPosition(onSuccess, onError, options);
    }

    return () => {
      if (watchId.current !== null) {
        navigator.geolocation.clearWatch(watchId.current);
      }
    };
  }, [watch]);

  return state;
}
