# Exclusão de conta pelo próprio usuário

Exigência da Play Store (e da App Store): quem cria conta no app precisa conseguir **excluir a conta e os dados**, dentro do app e por
uma **página web** (a URL vai no formulário "Segurança dos dados" da Play Console).

## Situação hoje

- A Cloud Function `deleteAccount` (site, `functions/src/accounts.ts`) já apaga tudo: Firestore (conta, reservas, conversas,
  avaliações, favoritos, horários ocupados), Storage, cliente do Stripe, assinatura Pro e Authentication.
- Mas só um **admin** a chama (`requireAdmin`), digitando o e-mail da conta. O app só a usa em `admin/usuarios`.
- Não há botão no perfil do usuário e a política de privacidade não fala de exclusão.

## O que fazer

### 1. Backend, no repositório do site (este repositório nunca altera o backend)

- Extrair o miolo de `deleteAccount` para uma função `eraseAccount(uid)`, usada pelo admin e pelo usuário.
- Nova callable `deleteMyAccount`: o `uid` vem de `request.auth.uid` (nunca do corpo), exige que o login seja recente
  (`auth_time` de poucos minutos, senão responde `unauthenticated` e o app pede a senha de novo) e a confirmação digitada.
- Mesmas travas de hoje: conta admin não é excluída; reserva com pagamento em aberto (`hasOpenPayment`) bloqueia, com mensagem
  clara.
- Testes em `functions/tests/accounts.test.ts`. Publicar as Functions só com aprovação.

### 2. App (este repositório)

- `services/accounts.ts`: `deleteMyAccount(confirm)`.
- Perfil: link discreto "Excluir minha conta" (acessível, com `accessibilityRole`), abaixo de "Sair".
- Tela `excluir-conta`: o que será apagado, o aviso de que não dá para desfazer, confirmação digitando o e-mail, e nova
  autenticação antes (senha, ou Google para quem entrou com Google). Estado em contexto + `useReducer` exportado e testado.
- Depois de excluir: sair, limpar o que está guardado no aparelho e voltar à tela inicial.
- Textos em `t()` com `en.ts` e `es.ts`. `PATHS` com a rota nova.

### 3. Site

- Página pública `/excluir-conta`: como excluir pelo app, como excluir pelo site (a mesma ação, logado) e e-mail de contato
  para quem não consegue entrar.
- Política de privacidade: parágrafo sobre a exclusão, o que é apagado e se algo é guardado por obrigação legal.

### 4. Play Console

- No formulário "Segurança dos dados", marcar que o usuário pode pedir a exclusão e informar a URL da página do item 3.

## Decisões (tomadas pelo dono do app)

1. **Reservas e avaliações ficam, sem os dados pessoais** (anonimizadas): nome, e-mail, telefone, endereço e mensagens saem; o
   histórico do outro lado permanece. Isso muda a `eraseAccount`: hoje ela apaga as reservas inteiras.
2. **Assinatura Pro**: cancelada automaticamente na exclusão (como hoje).
3. **Página web com exclusão no próprio site** (a pessoa entra, confirma e a conta é apagada), além das instruções e do e-mail
   de contato.
4. **Haverá pagamentos**: reservas pagas e registros financeiros ficam guardados por obrigação legal (prazo a confirmar com o
   contador, em geral 5 anos), sem os dados pessoais que não forem obrigatórios. Entra na política de privacidade. Hoje o
   pagamento está desligado em produção.

## Ordem sugerida

1. ~~Decidir os quatro pontos acima.~~ Feito.
2. ~~Backend no repositório do site (com testes).~~ Feito na branch `feature/delete-my-account` do site (commit `0a42de4`), sem deploy. Falta rodar os testes com o emulador (precisa de Java 21) antes do deploy.
3. ~~Tela e serviço no app.~~ Feito (tela `excluir-conta`, link nos dois perfis). Ainda não foi testada rodando o app contra o backend, que não está publicado.
4. ~~Página e política no site.~~ Feito na branch `feature/delete-my-account` do site (página `/excluir-conta`, link no rodapé, política atualizada, traduções en/es). Sem deploy.
5. Deploy das Functions e do site (cada um com aprovação) e só então enviar o app. **Feito em 15/12/2026**: `deleteMyAccount` e `deleteAccount` no dev e na produção, site em `main` (commit `330c5bc`). **A exclusão ainda não foi testada de ponta a ponta** (sem emulador): testar pelo app, contra o ambiente de teste, antes de depender dela. URL para a Play Console: https://findyourbeauty.com.br/excluir-conta (só pelo endereço, nada no site leva a ela).
