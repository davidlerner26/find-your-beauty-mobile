import { MaterialIcons } from '@expo/vector-icons';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { t } from '../i18n';
import {
  addArea,
  areaLabel,
  matchingCities,
  removeArea,
  ServiceArea,
  STATES,
} from '../models/service-areas';
import { fixed } from '../theme/colors';
import { useTheme } from '../theme/theme';
import { log } from '../utils/log';
import { FormField } from './form-kit';
import { SelectField } from './select-field';
import { Text } from './text';

type Props = {
  areas: ServiceArea[];
  onChange: (areas: ServiceArea[]) => void;
  // Show that at least one is needed (after the first try to send)
  tried?: boolean;
};

// The states and cities where the professional works, like the site: the ones chosen are chips with an X, and a state
// plus a city from the list of the state adds one more.
export function ServiceAreasField({ areas, onChange, tried }: Props) {
  const theme = useTheme();
  const [state, setState] = useState('');
  const [text, setText] = useState('');
  const [cities, setCities] = useState<string[]>([]);
  // The state that was asked for last: the list of an older one that arrives late is dropped
  const asked = useRef('');

  const chooseState = (code: string) => {
    setState(code);
    setText('');
    setCities([]);
    asked.current = code;
    if (!code) return;
    // The list of the 5,570 cities is big: it is only read when a state is chosen
    import('../models/cities')
      .then(({ CITIES }) => asked.current === code && setCities(CITIES[code] ?? []))
      .catch((error) => log.error('Failed to load the cities', error));
  };

  const choose = (city: string) => {
    onChange(addArea(areas, { state, city }));
    setText('');
  };

  const suggestions = state && text.trim() ? matchingCities(cities, text) : [];

  return (
    <View style={styles.wrap}>
      <Text style={{ color: theme.muted }}>
        {t('Em quais estados e cidades você atende? Escolha pelo menos uma.')}
      </Text>

      {areas.length ? (
        <View style={styles.chips} accessibilityRole="list">
          {areas.map((area) => (
            <View
              key={areaLabel(area)}
              style={[styles.chip, { backgroundColor: theme.primaryLight }]}
            >
              <Text style={{ color: theme.primary }}>{areaLabel(area)}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('Remover {{name}}', { name: areaLabel(area) })}
                hitSlop={8}
                onPress={() => onChange(removeArea(areas, area))}
              >
                <MaterialIcons name="close" size={18} color={theme.primary} />
              </Pressable>
            </View>
          ))}
        </View>
      ) : tried ? (
        <Text accessibilityRole="alert" style={{ color: theme.errorFg }}>
          {t('Escolha pelo menos um estado e uma cidade.')}
        </Text>
      ) : null}

      <Text style={[styles.label, { color: theme.text }]}>{t('Estado')}</Text>
      <SelectField
        label={t('Estado')}
        value={state}
        placeholder={t('Escolha o estado')}
        options={STATES.map(({ code, name }) => ({ value: code, label: `${name} (${code})` }))}
        onChange={chooseState}
      />

      <FormField
        label={t('Cidade')}
        placeholder={state ? t('Digite o nome da cidade') : t('Escolha o estado primeiro')}
        value={text}
        onChangeText={setText}
        editable={!!state}
        autoCorrect={false}
      />
      {suggestions.length ? (
        <View style={styles.list} accessibilityRole="list">
          {suggestions.map((city) => (
            <Pressable
              key={city}
              accessibilityRole="button"
              accessibilityLabel={city}
              onPress={() => choose(city)}
              style={styles.row}
            >
              <MaterialIcons name="location-city" size={20} color={fixed.brand} />
              <Text style={styles.rowText}>{city}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      <Text style={{ color: theme.muted }}>
        {t('Escolha a cidade na lista para adicioná-la. Você pode adicionar quantas quiser.')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingLeft: 14,
    paddingRight: 10,
    borderRadius: 999,
  },
  label: { fontWeight: '600' },
  // The suggestions are a light card, also in the professional area (like the address ones)
  list: {
    borderRadius: 12,
    backgroundColor: fixed.white,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: fixed.borderSoft,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: fixed.borderSoft,
  },
  rowText: { flex: 1, color: fixed.brand },
});
