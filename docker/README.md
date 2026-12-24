# Local stack (Docker Compose)

Reproducible local environment: same-origin web + API behind Nginx.

- Entry point: `http://localhost:8080`
- Browser calls `/api/*` (same origin) -> Nginx -> `api-gateway` -> microservices.
- SSR (Angular Node) calls the gateway directly via `API_URL=http://api-gateway:4000`.
- Postgres 16 with one DB per service (`auth_db`, `users_db`, `catalog_db`, `orders_db`, `payments_db`, `subscriptions_db`, `reviews_db`). DBs are created by `docker/init-databases.sql` on first init.
- A one-shot `migrate` service runs `prisma migrate deploy` for every DB-owning service before app services start.

## Run

```bash
cp .env.example .env          # set real sandbox keys if you want real email/payments
docker compose up --build
# open http://localhost:8080
```

Stop: `docker compose down` (keeps the DB volume). Fresh DB: `docker compose down -v` (also removes the `clior-dev-pgdata` volume).

## Verify (smoke)

```bash
# gateway up (proxies to auth)
curl -s http://localhost:8080/api/health   # or /api/auth/health depending on service

# register (sends verification email via Resend when RESEND_API_KEY is set, else logs)
curl -i -X POST http://localhost:8080/api/auth/sign-up/email \
  -H 'content-type: application/json' \
  -d '{"name":"Test","email":"you@example.com","password":"Str0ngPass!","phone":"+51999999999","acceptTerms":true}'
```

## Notes / limits

- `POST /api/auth/password/change` (authenticated change) is **not implemented** in auth-service yet; password reset via email (`forgot` + `reset`) works.
- Profile name update crosses auth + user services; identity merge is pending (see deferred frontend tests).
- The Postgres data volume is named `clior-dev-pgdata` to reuse the existing local dev volume on this machine. Change the volume name in `docker-compose.yml` if you want an isolated volume.
- No Traefik labels and no cloudflared tunnel are included (local testing only).
