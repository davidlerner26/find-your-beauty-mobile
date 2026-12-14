import * as Location from 'expo-location';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { t } from '../i18n';
import { placesAvailable } from '../services/places';
import { fixed } from '../theme/colors';
import { useTheme } from '../theme/theme';
import { formatAddress } from '../utils/address-format';
import { log } from '../utils/log';
import { PlaceDraft } from '../utils/work-places';
import { AddressField } from './address-field';
import { Button } from './button';
import { Text } from './text';

const NO_POSITION = { lat: 0, lng: 0 };

type Props = {
  places: PlaceDraft[];
  onChange: (places: PlaceDraft[]) => void;
  // A place was found on the map: the address brings its state and city
  onChosen: (places: PlaceDraft[], address: string) => void;
};

// The addresses a professional works at besides the first one
export function MoreAddressesField({ places, onChange, onChosen }: Props) {
  const theme = useTheme();
  const [checking, setChecking] = useState<number | null>(null);
  const [error, setError] = useState<{ index: number; text: string } | null>(null);

  const replaced = (index: number, place: PlaceDraft) =>
    places.map((current, i) => (i === index ? place : current));

  // Without a Google key there are no suggestions: the address is confirmed with the geocoder of the phone
  const confirm = async (index: number) => {
    const typed = places[index].address.trim();
    if (typed.length < 5) return;
    setChecking(index);
    setError(null);
    const notFound = t('Não encontramos esse endereço. Inclua a rua, o número e a cidade.');
    try {
      const [found] = await Location.geocodeAsync(typed);
      if (!found) {
        setError({ index, text: notFound });
        return;
      }
      const [parts] = await Location.reverseGeocodeAsync(found).catch(() => []);
      const address = formatAddress(typed, parts);
      const position = { lat: found.latitude, lng: found.longitude };
      onChosen(replaced(index, { address, position, confirmed: true }), address);
    } catch (failure) {
      log.warn('Failed to find the address', failure);
      setError({ index, text: notFound });
    } finally {
      setChecking(null);
    }
  };

  return (
    <View style={styles.wrap}>
      {places.map((place, index) => (
        // Remounted when the list changes size, so a field never keeps the suggestions of another one
        <View key={`${places.length}-${index}`} style={styles.place}>
          <AddressField
            variant="form"
            label={t('Endereço')}
            placeholder={t('Rua, número, bairro e cidade')}
            value={place.address}
            onChangeText={(address) => {
              onChange(replaced(index, { address, position: NO_POSITION, confirmed: false }));
              setError(null);
            }}
            onPlace={(chosen) =>
              onChosen(replaced(index, { ...chosen, confirmed: true }), chosen.address)
            }
            confirmed={place.confirmed}
            error={error?.index === index ? error.text : undefined}
          />
          {!placesAvailable() && !place.confirmed ? (
            <Button
              variant="outline"
              label={t('Confirmar endereço')}
              loading={checking === index}
              onPress={() => void confirm(index)}
              disabled={place.address.trim().length < 5}
            />
          ) : null}
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setError(null);
              onChange(places.filter((_, i) => i !== index));
            }}
          >
            <Text style={[styles.action, { color: fixed.danger }]}>{t('Remover endereço')}</Text>
          </Pressable>
        </View>
      ))}
      <Pressable
        accessibilityRole="button"
        onPress={() =>
          onChange([...places, { address: '', position: NO_POSITION, confirmed: false }])
        }
      >
        <Text
          style={[styles.action, { color: theme.name === 'pro' ? fixed.white : theme.primary }]}
        >
          {t('Adicionar outro endereço')}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  place: { gap: 8 },
  action: { fontSize: 16, fontWeight: '600' },
});
