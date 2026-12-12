# Guia de Configuração e Manutenção — Autenticação To-Do

Este documento descreve como configurar, publicar e manter o sistema de autenticação e segurança do projeto **To-Do** com **Firebase Authentication** e **Cloud Firestore**.

## 1. Estrutura dos Módulos
- `firebase-config.js`: Inicializa o Firebase App, `auth`, `db` e `googleProvider`.
- `auth-service.js`: Encapsula todas as chamadas ao Firebase Authentication (`createUserWithEmailAndPassword`, `signInWithEmailAndPassword`, `signInWithPopup`, `sendEmailVerification`, `sendPasswordResetEmail`, `verifyBeforeUpdateEmail`, `updatePassword`, `reload`, `signOut`, `onAuthStateChanged`).
- `auth-ui.js`: Utilitários de interface (troca de telas, estados de carregamento, alertas genéricos e cabeçalho autenticado).
- `firestore-service.js`: Persistência isolada por usuário em `users/{uid}` e `users/{uid}/tasks/{taskId}`.
- `firestore.rules`: Regras de segurança do Cloud Firestore.

## 2. Configurações Obrigatórias no Firebase Console

### 2.1. Provedores de Autenticação
Acesse **Firebase Console > Authentication > Sign-in method** e habilite:
1. **E-mail/senha** (`Email/Password`).
2. **Google** (`Google`):
   - Informe o e-mail de suporte do projeto.
   - Em **Domínios autorizados** (`Authentication > Settings > Authorized domains`), garanta que `localhost` e o domínio de produção estejam listados.

### 2.2. E-mails de Confirmação e Redefinição de Senha
Acesse **Firebase Console > Authentication > Templates**:
- Personalize os modelos de **Verificação de endereço de e-mail** e **Redefinição de senha** em Português (Brasil).
- Verifique se a URL de ação aponta para o domínio autorizado da aplicação.

### 2.3. Publicação das Firestore Security Rules
Copie o conteúdo de `firestore.rules` para **Firebase Console > Firestore Database > Regras** e clique em **Publicar** (ou execute `firebase deploy --only firestore:rules` via Firebase CLI).

## 3. Política de Segurança e Privacidade
- **Sem usuário master ou administrador:** todos os usuários possuem o mesmo nível de acesso.
- **Isolamento por UID:** cada usuário acessa exclusivamente `users/{uid}` e `users/{uid}/tasks/{taskId}`.
- **Mensagens genéricas:** códigos de erro do Firebase nunca são exibidos ao usuário final.
- **Consentimento obrigatório:** o documento em `users/{uid}` só é criado após o aceite explícito na tela de privacidade.
