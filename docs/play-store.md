# Publicar na Play Store: passos

Pacote Android: `br.com.findyourbeauty.app`. Perfil de build: `production` (`eas.json`). Pendências gerais do app:
[architecture.md](architecture.md#builds-and-what-is-still-open). Fazemos um passo por vez; marque aqui o que já foi feito.

Status: [ ] 1 · [ ] 2 · [ ] 3 · [ ] 4 · [ ] 5 · [ ] 6 · [ ] 7

Pré-requisito do passo 3: [exclusão de conta](exclusao-de-conta.md) (plano escrito, aguardando decisões).

## 1. Conta e decisões prévias

1. **Conta de desenvolvedor Google Play**: https://play.google.com/console (taxa única de US$ 25). Contas pessoais novas
   precisam de **teste fechado com pelo menos 12 testadores por 14 dias** antes de liberar para produção. Conta de
   organização (exige D-U-N-S) não tem essa regra.
2. **Confirmar o identificador** `br.com.findyourbeauty.app`. Ele não pode mudar depois do primeiro upload. **Confirmado** (domínio do site: findyourbeauty.com.br).
3. Conta no **Expo/EAS**: `npx eas-cli login`.

Andamento do passo 1: conta de **organização** (tem CNPJ). D-U-N-S pedido pela CIAL (representante do D&B no Brasil), aguardando
o contato do consultor. Pedir o D-U-N-S gratuito, não a opção expressa paga. Projeto criado no Expo (`@davidlerner/find-your-beauty`, `projectId` no `app.json`). Passo 2a feito: as 6 `EXPO_PUBLIC_FIREBASE_*` de produção (projeto `find-your-beauty-5c993`) estão no EAS. `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` de produção criado no EAS (passo 2b). Passo 2c feito: chave do mapa Android em `app.json`, chave do Places em `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` no EAS (as duas no projeto Google Cloud `find-your-beauty-511915`, restritas ao pacote; falta o SHA-1, passo 2d). Passo 2d, rodada 1: keystore de produção gerada no EAS (SHA-1 `39:E6:F3:17:9F:26:7D:AD:F6:98:A4:C3:A3:40:B0:B7:C0:DD:EE:86`); cadastrado nas duas chaves e no Firebase (feito, cliente OAuth Android criado e chave do Places testada). `EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_CERT` só depois, com o SHA-1 do Play App Signing (rodada 2). Falta: conta do Play Console.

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

1. Se a conta for pessoal: rodar o teste fechado (12 testadores, 14 dias) e pedir o acesso à produção.
2. Play Console → **Produção** → Criar versão → escolher o build → enviar para análise. A primeira análise leva alguns dias.
3. Updates seguintes: aumentar a `version` em `app.json` quando for uma versão nova para o usuário, fazer o build e o submit.
