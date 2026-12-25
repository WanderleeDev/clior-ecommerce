# Local stack (Docker Compose)

Reproducible local environment: same-origin web + API behind Nginx.

- Entry point: `http://localhost:8080`
- Browser calls `/api/*` (same origin) -> Nginx -> `api-gateway` -> microservices.
- SSR (Angular Node) calls the gateway directly via `API_URL=http://api-gateway:4000`.
- Postgres 16 with one DB per service (`auth_db`, `users_db`, `catalog_db`, `orders_db`, `payments_db`, `subscriptions_db`, `reviews_db`). DBs are created by `docker/init-databases.sql` on first init.
- Each DB-owning service applies its Prisma schema on start (`migrate deploy` if migrations exist, else `db push`).

## Run

```bash
cp .env.example .env          # set real sandbox keys if you want real email/payments
docker compose up --build
# open http://localhost:8080
```

`catalog-service` seeds products on first start (idempotent upsert, reads `data/image-index/manifest.json`).
To skip seeding: set `SEED_CATALOG=false` in `.env`.

Stop: `docker compose down` (keeps the DB volume). Fresh DB: `docker compose down -v` (also removes the `clior-dev-pgdata` volume).

## Verify (smoke)

```bash
# web up
curl -I http://localhost:8080

# register (sends verification email via Resend when RESEND_API_KEY is set, else logs)
curl -i -X POST http://localhost:8080/api/auth/sign-up/email \
  -H 'content-type: application/json' \
  -d '{"name":"Test","email":"you@example.com","password":"Str0ngPass1!","phone":"+51999999999","acceptTerms":true}'

# login (returns accessToken + sets refresh cookie)
curl -i -X POST http://localhost:8080/api/auth/sign-in \
  -H 'content-type: application/json' \
  -d '{"email":"you@example.com","password":"Str0ngPass1!"}'

# current user (replace TOKEN)
curl -s http://localhost:8080/api/me -H "Authorization: Bearer TOKEN"

# change password (authenticated)
curl -i -X POST http://localhost:8080/api/auth/password/change \
  -H "Authorization: Bearer TOKEN" -H 'content-type: application/json' \
  -d '{"currentPassword":"Str0ngPass1!","newPassword":"NewStr0ngPass1!"}'

# catalog
curl -s "http://localhost:8080/api/products?page=1&limit=5" | head
```

## Notes / limits

- Authenticated password change is implemented: `POST /api/auth/password/change` (Bearer + currentPassword/newPassword). It revokes refresh sessions.
- Profile name update merges identity on the client (PATCH `/profile` + GET `/me`). Backend name sync auth<->user is still pending.
- The Postgres data volume is named `clior-dev-pgdata` to reuse the existing local dev volume on this machine. Change the volume name in `docker-compose.yml` if you want an isolated volume.
- No Traefik labels and no cloudflared tunnel are included (local testing only).
- No Prisma migrations versioned yet (schema is applied via `db push` when no migrations exist).
