# Publicar na Play Store: passos

Pacote Android: `br.com.findyourbeauty.app`. Perfil de build: `production` (`eas.json`). Pendências gerais do app:
[architecture.md](architecture.md#builds-and-what-is-still-open). Fazemos um passo por vez; marque aqui o que já foi feito.

Status: [ ] 1 · [ ] 2 · [ ] 3 · [ ] 4 · [ ] 5 · [ ] 6 · [ ] 7

Pré-requisito do passo 3: [exclusão de conta](exclusao-de-conta.md) (plano escrito, aguardando decisões).

## 1. Conta e decisões prévias

**Decidido em 16/12/2026: conta PESSOAL** (a empresa é um empresário individual, razão social igual ao nome). A conta de
organização exigiria um D-U-N-S: o gratuito pede Balanço e DRE e leva de 30 a 40 dias úteis. O pedido está parado na CIAL
(representante da D&B no Brasil); pode correr em paralelo, e o app pode ser transferido para uma conta de organização depois.

1. **Conta de desenvolvedor Google Play (pessoal)**: https://play.google.com/console (taxa única de US$ 25). Ela pede
   documento de identidade, endereço e telefone, e (conta pessoal nova) a verificação de um celular Android com o app da Play
   Console. A verificação leva de horas a alguns dias. Confira os passos exatos na tela, eles mudam com frequência.
2. **Identificador** `br.com.findyourbeauty.app`: **confirmado** (domínio do site: findyourbeauty.com.br). Não muda depois do
   primeiro upload.
3. **Expo/EAS**: conta `davidlerner`, projeto `@davidlerner/find-your-beauty` criado e ligado (`projectId` no `app.json`).
4. **Teste fechado obrigatório** (conta pessoal): pelo menos **12 testadores** com celular Android, que ficam inscritos por
   **14 dias seguidos**, antes de pedir o acesso à produção. Juntar já os e-mails das contas Google deles (amigos, família,
   clientes). É o caminho crítico do prazo.

Andamento do passo 1: identificador confirmado; projeto Expo criado; keystore de produção gerada no EAS (SHA-1
`39:E6:F3:17:9F:26:7D:AD:F6:98:A4:C3:A3:40:B0:B7:C0:DD:EE:86`). Falta: conta do Play Console e os 12 testadores.

## 2. Pendências do app

- **Chave do Google Maps para Android**: restrita ao pacote e ao SHA-1, em `android.config.googleMaps.apiKey`. Sem ela o
  mapa não funciona.
- **Chave do Places**: restrita ao pacote Android, em `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY`.
- **Variáveis de produção no EAS** (`eas env:create` ou pelo site do Expo):
  - `EXPO_PUBLIC_FIREBASE_*`
  - `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`
  - `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`
- **Login com Google**: depois do primeiro build, pegue o **SHA-1** da chave de assinatura (`eas credentials` ou a
  **assinatura de apps** do Play Console, que tem um SHA-1 próprio). Cadastre os dois no Firebase, no app Android. Baixe o
  novo OAuth client e confira os ids.
- **Instagram**: o redirect na Meta.
- Cadastre também o SHA-1 de produção nas restrições das chaves do Maps e do Places.

**Andamento do passo 2** (em 16/12/2026):

- 2a feito: as 6 `EXPO_PUBLIC_FIREBASE_*` de produção (projeto `find-your-beauty-5c993`) estão no EAS.
- 2b feito: `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` de produção no EAS. O ID do cliente iOS não é necessário para o Android.
- 2c feito: chave do mapa Android em `app.json`; chave do Places em `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` no EAS (as duas no projeto
  Google Cloud `find-your-beauty-511915`, restritas ao pacote e ao SHA-1 da keystore do EAS; a do Places foi testada).
- 2d, rodada 1 feita: SHA-1 da keystore do EAS nas duas chaves e no Firebase; o cliente OAuth Android foi criado.
- 2d, **rodada 2 pendente**: depois do primeiro upload, pegar o SHA-1 do Play App Signing, acrescentá-lo nas duas chaves e no
  Firebase, e criar `EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_CERT` no EAS com esse valor.
- Instagram: fica desligado em produção.

## 3. Ficha da loja (Play Console → Criar app)

Rascunhos de textos, classificação, permissões e segurança dos dados: [play-store-ficha.md](play-store-ficha.md).

- Nome, descrição curta (80 caracteres) e completa, idioma padrão pt-BR.
- Ícone 512×512, imagem de destaque 1024×500, no mínimo 2 capturas de tela de celular.
- **Política de privacidade** (URL pública): o app usa conta, localização e dados de agendamento.
- Preencher: **Segurança dos dados**, classificação de conteúdo, público-alvo, anúncios (não), categoria (Beleza).
- **Exclusão de conta**: o Google exige um jeito de excluir a conta, dentro do app e por uma URL web. Confirmar se o app tem.
- O app não tem pagamento, então não declara compras.

## 4. Build de produção (pedir aprovação antes: é uma ação de EAS)

```bash
npm run lint && npm run typecheck && npm test
npx eas-cli build --platform android --profile production
```

O perfil `production` gera um **.aab** e o `autoIncrement` cuida do `versionCode`. Na primeira vez o EAS pergunta se deve
gerar a keystore: aceitar, ele guarda a chave.

## 5. Primeiro envio (manual)

O primeiro upload tem de ser feito **pelo Play Console**, não pela API.

1. Baixar o `.aab` do build no painel do Expo.
2. Play Console → **Teste interno** (ou fechado) → Criar versão → enviar o `.aab` → ativar o Play App Signing.
3. Adicionar os testadores por e-mail e testar a versão instalada pelo link (login com Google, mapa, endereço).

## 6. Envios seguintes (automático)

1. Criar uma **conta de serviço** no Google Cloud e dar permissão no Play Console. Baixar o JSON da chave (não vai para o git).
2. Em `eas.json`, no perfil `submit.production`, apontar `android.serviceAccountKeyPath`.
3. Rodar `npx eas-cli submit --platform android --profile production`.

## 7. Produção

1. Conta pessoal: rodar o teste fechado (12 testadores, 14 dias seguidos) e pedir o acesso à produção na Play Console.
2. Play Console → **Produção** → Criar versão → escolher o build → enviar para análise. A primeira análise leva alguns dias.
3. Updates seguintes: aumentar a `version` em `app.json` quando for uma versão nova para o usuário, fazer o build e o submit.
