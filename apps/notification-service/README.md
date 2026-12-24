# notification-service

Microservicio stateless de envío de emails transaccionales. Recibe peticiones HTTP y envía vía Resend o log en consola.

- **Puerto:** `3003`
- **Base de datos:** ninguna (stateless)
- **Swagger:** `http://localhost:3003/api/docs`

## Endpoints

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| POST | `/notifications/email` | Interna | Envía email con template de Resend. |
| GET | `/health` | Pública | Liveness. |

### Payload

```json
{
  "to": "user@example.com",
  "templateId": "uuid-del-template",
  "variables": { "first_name": "Ana", "verification_link": "https://..." },
  "subject": "opcional"
}
```

## Variables de entorno

Ver `.env.example`.

| Variable | Dev | Prod | Descripción |
|---|---|---|---|
| `PORT` | `3003` | `3003` | Puerto. |
| `NODE_ENV` | `development` | `production` | Entorno. |
| `RESEND_API_KEY` | `re_...` o vacío | `re_...` | Si vacío → LogEmailAdapter (consola). |
| `RESEND_VERIFICATION_TEMPLATE_ID` | UUID | UUID | Template de verificación. |
| `RESEND_PASSWORD_RESET_TEMPLATE_ID` | UUID | UUID | Template de reset. |
| `MAIL_FROM` | `Clior <clior@mail.wanderlee.site>` | Remitente verificado | From. |
| `SUPPORT_EMAIL` | `clior@mail.wanderlee.site` | Soporte | Reply-to. |

## Proveedor

- **ResendEmailAdapter**: si `RESEND_API_KEY` + template IDs presentes. Usa templates por ID con variables.
- **LogEmailAdapter**: fallback en dev; imprime el email en consola.

## Flujo

auth-service publica evento → EmailListener hace `POST /notifications/email` (fire-and-forget) → notification-service envía con Resend.

## Comandos

```bash
pnpm install
pnpm test
pnpm build
pnpm start:dev
```

## Tests

4 e2e: health, envío válido → 202, email inválido → 400, templateId faltante → 400.
