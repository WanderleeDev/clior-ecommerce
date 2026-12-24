# auth-service

Microservicio de identidad y autenticación. Emite y verifica JWT, gestiona refresh tokens rotativos, verificación de email y reset de contraseña.

- **Puerto:** `3001`
- **Base de datos:** `auth_db` (Postgres, puerto 5434 en dev)
- **Swagger:** `http://localhost:3001/api/docs`

## Endpoints

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| POST | `/auth/sign-up` | Pública | Registro. Crea usuario + perfil en user-service. |
| POST | `/auth/sign-in` | Pública | Login. Access token en body + refresh cookie httpOnly. |
| POST | `/auth/logout` | Pública | Revoca refresh token + limpia cookie. |
| POST | `/auth/token/refresh` | Cookie | Rota refresh token. |
| GET | `/me` | Bearer | Usuario actual. |
| POST | `/auth/email/verify` | Pública | Verifica email con token. |
| POST | `/auth/email/verification` | Bearer | Reenvía link de verificación. |
| POST | `/auth/password/forgot` | Pública | Solicita reset (sin enumeración). |
| POST | `/auth/password/reset` | Pública | Restablece contraseña con token. |
| GET | `/health` | Pública | Liveness. |

## Variables de entorno

Ver `.env.example`.

| Variable | Dev | Prod | Descripción |
|---|---|---|---|
| `DATABASE_URL` | `postgresql://clior:clior@localhost:5434/auth_db` | URL prod | Prisma. |
| `JWT_SECRET` | `dev-secret-at-least-32-chars-long!!` | Secreto ≥32 chars | Firmar/verificar JWT (compartido con otros servicios). |
| `PORT` | `3001` | `3001` | Puerto. |
| `NODE_ENV` | `development` | `production` | Entorno. |
| `APP_URL` | `http://localhost:4200` | URL frontend | Links de email, CORS. |
| `USER_SERVICE_URL` | `http://localhost:3002` | URL interna | Crear perfil en registro. |
| `NOTIFICATION_SERVICE_URL` | `http://localhost:3003` | URL interna | Enviar emails. |
| `RESEND_API_KEY` | `re_...` o vacío | `re_...` | Email (vía notification-service). |
| `RESEND_VERIFICATION_TEMPLATE_ID` | UUID | UUID | Template Resend verificación. |
| `RESEND_PASSWORD_RESET_TEMPLATE_ID` | UUID | UUID | Template Resend reset. |
| `MAIL_FROM` | `Clior <clior@mail.wanderlee.site>` | Remitente verificado | From de emails. |
| `SUPPORT_EMAIL` | `clior@mail.wanderlee.site` | Soporte | Reply-to. |

## Notas

- Refresh token: opaco, rotativo, family-based reuse detection.
- Email: los handlers publican eventos in-process; el listener llama a notification-service por HTTP.
- `allowInMemoryStorage: true` para sessions/emailTokens (dev). En prod implementar stores Prisma.

## Comandos

```bash
pnpm install
pnpm prisma:generate
pnpm prisma db push
pnpm test
pnpm build
pnpm start:dev
```

## Tests

18 e2e: registro, login, refresh, logout, me, verificación, reset, edge cases (reuso de token, payload inválido, etc.).
