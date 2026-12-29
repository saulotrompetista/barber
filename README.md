# No Seu Stilo Barbearia

## Backend local

O backend requer Node.js 22 ou superior. Copie `.env.example` para `.env` e
preencha `SUPABASE_SECRET_KEY` com a chave secreta atual do projeto Supabase.
Nunca exponha essa chave no frontend, em commits ou em logs.

Instale as dependências e inicie a API:

```sh
npm install
npm start
```

`GET /api/me` exige um JWT de usuário válido no cabeçalho `Authorization:
Bearer <token>` e retorna a identidade verificada. O endpoint usa o cliente
Supabase com escopo do usuário; as políticas RLS continuam aplicáveis.
