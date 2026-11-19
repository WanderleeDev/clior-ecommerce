# US-012 — Gestionar mi perfil

| Field | Value |
| --- | --- |
| ID | `US-012` |
| Priority | Should |
| Story status | Done |
| Implementation status | Real |
| Routes | `/cuenta/perfil` (guarded), `/cuenta` (Server-rendered) |
| Endpoints | `PATCH /api/auth/me`, `PATCH /api/auth/me/password` |
| Depends on | US-001 (session), US-004 (password policy) |
| Roadmap | P6-1 |

## Acceptance criteria

**AC-012-01 — Editar nombre**
Given an authenticated customer, when they submit a name of at least 2 characters, `PATCH /api/auth/me` answers 200 with the updated public user and the navbar/account name changes without a reload. A blank or short name is rejected with a Spanish message and no request.

**AC-012-02 — Cambiar contraseña**
Given an authenticated customer, when they submit the current password and a new compliant password (12+ characters, lowercase, uppercase, number and symbol) with a matching confirmation, `PATCH /api/auth/me/password` answers 200. A wrong current password answers 400 `Current password is incorrect`, mapped to `La contraseña actual es incorrecta`. A weak new password answers 400 `Password does not meet the security policy`, mapped to Spanish client copy.

**AC-012-03 — Sesiones**
A successful password change revokes every refresh session of the user and clears the local session (D-05). A normal logout still revokes only the current device.

**AC-012-04 — Renderizado**
`/cuenta` and `/cuenta/perfil` are `RenderMode.Server`; they are never prerendered as a logged-out shell. Public pages stay prerendered and the one-time-token routes stay client-rendered.

## Current state

- Backend: authenticated name update and password change with Argon2 verification, shared reset-grade password policy, fixed English API messages translated by `auth-error.mapper.ts`, and `revokeAllForUser` on success.
- Frontend: guarded `/cuenta/perfil` with two independent signal forms, Spanish validation before any request, `AuthStore` update on name success, and `logout() + store.clear()` on password success.
- Verified live: name update 200, wrong current 400, weak password 400, change 200, refresh after change 401, new-password login 200, old-password login 401.
