import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Professional } from '../models/professional';
import { areaKey, clientAreaKey, worksIn } from '../models/service-areas';
import { log } from '../utils/log';
import { areaFromPlacemark } from '../utils/placemark-area';
import { useUserLocation } from './location';
import { useProfessionals } from './professionals';

const CHOSEN_KEY = 'client-city';
const DETECTED_KEY = 'detected-city';

type ClientCityState = {
  // The key of the city whose professionals the client sees (null while there are none)
  key: string | null;
  // The published professionals that work in that city
  published: Professional[];
  choose: (key: string) => void;
};

const ClientCityContext = createContext<ClientCityState | null>(null);

// The city whose professionals the client sees. It is the one the client chose; else the one where the position is (reverse
// geocoding of the device, remembered); else the city with the most professionals.
export function ClientCityProvider({ children }: { children: ReactNode }) {
  const { published: all } = useProfessionals();
  const { position } = useUserLocation();
  const [chosen, setChosen] = useState<string | null>(null);
  const [detected, setDetected] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([AsyncStorage.getItem(CHOSEN_KEY), AsyncStorage.getItem(DETECTED_KEY)])
      .then(([c, d]) => {
        setChosen(c);
        setDetected(d);
      })
      .catch((error) => log.warn('Failed to read the city of the client', error));
  }, []);

  // One reading for each place (rounded to about a kilometer)
  const spot = position ? `${position.lat.toFixed(2)},${position.lng.toFixed(2)}` : null;
  useEffect(() => {
    if (!position || !spot) return;
    let current = true;
    Location.reverseGeocodeAsync({ latitude: position.lat, longitude: position.lng })
      .then((places) => {
        const area = places.map(areaFromPlacemark).find((a) => !!a);
        if (!current || !area) return;
        setDetected(areaKey(area));
        return AsyncStorage.setItem(DETECTED_KEY, areaKey(area));
      })
      .catch((error) => log.warn('Failed to find the city of the client', error));
    return () => {
      current = false;
    };
    // `position` changes with every reading: the place (`spot`) is what matters
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spot]);

  const choose = useCallback((key: string) => {
    setChosen(key);
    AsyncStorage.setItem(CHOSEN_KEY, key).catch((error) =>
      log.warn('Failed to remember the city of the client', error),
    );
  }, []);

  const value = useMemo<ClientCityState>(() => {
    const key = clientAreaKey(all, [chosen, detected]);
    return { key, published: key ? all.filter((p) => worksIn(p, key)) : [], choose };
  }, [all, chosen, detected, choose]);

  return <ClientCityContext.Provider value={value}>{children}</ClientCityContext.Provider>;
}

export function useClientCity() {
  const value = useContext(ClientCityContext);
  if (!value) throw new Error('useClientCity must be used inside ClientCityProvider');
  return value;
}
