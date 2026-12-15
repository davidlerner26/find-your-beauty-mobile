import { Redirect, useRouter } from 'expo-router';
import { useReducer } from 'react';
import { StyleSheet } from 'react-native';
import { BackButton } from '../components/back-button';
import { Button } from '../components/button';
import { FormField } from '../components/form-kit';
import { Screen } from '../components/screen';
import { Spinner } from '../components/spinner';
import { Text } from '../components/text';
import { useAuth, useAuthActions } from '../contexts/auth';
import { useToast } from '../contexts/toast';
import { t } from '../i18n';
import { deleteMyAccount } from '../services/accounts';
import { fixed } from '../theme/colors';
import { useTheme } from '../theme/theme';
import { confirmationText } from '../utils/accounts';
import {
  canDelete,
  DeleteFailure,
  deleteReducer,
  failureOf,
  initialDeleteState,
  reauthMethod,
} from '../utils/delete-account';
import { log } from '../utils/log';
import { PATHS } from '../utils/paths';

const FAILURES: Record<DeleteFailure, () => string> = {
  password: () => t('Senha incorreta.'),
  recent: () => t('Por segurança, confirme que é você de novo e tente outra vez.'),
  payment: () =>
    t(
      'Você tem um agendamento com pagamento em aberto. Cancele o agendamento antes de excluir a conta.',
    ),
  admin: () => t('Contas de administrador não podem ser excluídas por aqui.'),
  limit: () => t('Muitas tentativas. Tente de novo mais tarde.'),
  network: () => t('Sem conexão. Verifique a internet e tente de novo.'),
  generic: () => t('Não foi possível excluir a conta. Tente novamente.'),
};

// Clients and professionals delete their own account here (the stores require it). The same action is on the site.
export default function DeleteAccount() {
  const theme = useTheme();
  const auth = useAuth();
  const { reauthenticate, signOut } = useAuthActions();
  const toast = useToast();
  const router = useRouter();
  const [state, dispatch] = useReducer(deleteReducer, initialDeleteState);

  // Once it is done the session is closed on purpose: the screen must not send the person to the sign in
  if (state.status === 'done') return <Spinner />;
  if (!auth.ready) return <Spinner />;
  if (!auth.user) return <Redirect href={PATHS.login as never} />;

  const user = auth.user;
  const account = { uid: user.uid, email: user.email ?? '' };
  const method = reauthMethod(user.providerData.map((provider) => provider.providerId));

  const remove = async () => {
    if (!canDelete(state, account, method)) return;
    dispatch({ type: 'start' });
    try {
      const proved = await reauthenticate(method === 'password' ? state.password : null);
      if (!proved) {
        dispatch({ type: 'cancel' });
        return;
      }
      await deleteMyAccount(state.typed);
      dispatch({ type: 'done' });
      // The login no longer exists on the server: closes the session here too (and the Google account)
      await signOut().catch((error) => log.warn('Failed to sign out after the deletion', error));
      toast.show(t('Conta excluída.'), 5000);
      router.replace(PATHS.home as never);
    } catch (failure) {
      log.error('Failed to delete the account', failure);
      dispatch({ type: 'fail', failure: failureOf(failure) });
    }
  };

  return (
    <Screen>
      <BackButton />
      <Text accessibilityRole="header" style={styles.title}>
        {t('Excluir minha conta')}
      </Text>

      {auth.isAdmin ? (
        <Text style={{ color: theme.muted }}>{FAILURES.admin()}</Text>
      ) : (
        <>
          <Text style={{ color: theme.text }}>
            {t(
              'Isso apaga o seu perfil, as fotos, as conversas, os favoritos, a assinatura Pro e o seu login. Os agendamentos e as avaliações continuam, sem o seu nome nem os seus dados pessoais, e os registros de pagamento são guardados como a lei exige. Não dá para desfazer.',
            )}
          </Text>
          <Text style={{ color: theme.muted }}>
            {t(
              'Os agendamentos que ainda vão acontecer serão cancelados e o outro lado será avisado.',
            )}
          </Text>

          <FormField
            label={t('Confirmação')}
            placeholder={confirmationText(account)}
            value={state.typed}
            onChangeText={(value) => dispatch({ type: 'typed', value })}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="off"
            keyboardType="email-address"
            editable={state.status !== 'working'}
          />
          <Text style={{ color: theme.muted }}>
            {t('Para confirmar, digite {{word}}.', { word: confirmationText(account) })}
          </Text>

          {method === 'password' ? (
            <FormField
              label={t('Senha')}
              value={state.password}
              onChangeText={(value) => dispatch({ type: 'password', value })}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="current-password"
              editable={state.status !== 'working'}
            />
          ) : method === 'google' ? (
            <Text style={{ color: theme.muted }}>
              {t('Vamos pedir a sua conta do Google para confirmar que é você.')}
            </Text>
          ) : null}

          {state.failure ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {FAILURES[state.failure]()}
            </Text>
          ) : null}

          <Button
            variant="danger"
            label={t('Excluir minha conta definitivamente')}
            onPress={() => void remove()}
            disabled={!canDelete(state, account, method)}
            loading={state.status === 'working'}
          />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 28, fontWeight: '700', color: fixed.ink },
  error: { color: fixed.dangerStrong },
});
