# Contributing to trood-leader

Thanks for helping out. This guide gets you from a fresh checkout to a running
local API with a working database and embedding server in a few minutes.

## Prerequisites

- **Node.js 20+** (the Dockerfile targets `node:20`, Debian-based)
- **Docker + Docker Compose** (for the Postgres + API containers)
- **npm** (ships with Node)

## 1. Clone and install dependencies

```bash
git clone https://github.com/TroodInc/trood-leader
cd trood-leader
npm install
```

`npm install` runs in the repo root. The embedding server is a separate npm
package under `embedding-server/` — install its dependencies too if you plan
to run it locally (see step 5):

```bash
(cd embedding-server && npm install)
```

## 2. Configure environment

Copy the template and fill in the required values:

```bash
cp .env.example .env
```

`DATABASE_URL` in `.env.example` uses `localhost`, which works for host-side
commands (`npm run dev`, `npm run prisma:migrate`, `npm run prisma:push`) and
the hybrid workflow (Postgres in Docker, API on host). When you run the full
stack with `docker compose up`, `docker-compose.yml` overrides this to the
internal `postgres` hostname automatically.

`EMBEDDING_API_URL` depends on where the API runs:

- **Host-side** (`npm run dev`): use `http://localhost:3001`
- **Docker Compose** (`docker compose up`): use `http://host.docker.internal:3001`
  so the container can reach the embedding server on your host

Values you must set before `/import` or `/export` endpoints work:

| Variable                | Purpose                                                  |
|-------------------------|----------------------------------------------------------|
| `EMBEDDING_API_URL`     | URL of your embedding service (see above)                |
| `EMBEDDING_VERSION`     | Version tag stored alongside each embedding              |
| `EMAILOCTOPUS_API_KEY`  | API key for EmailOctopus exports                         |
| `EMAILOCTOPUS_LIST_ID`  | Target list ID for EmailOctopus exports                  |

## 3. Run the database and API

The easiest path is Docker Compose, which brings up Postgres and the API
together:

```bash
docker compose up --build
```

The API listens on `http://localhost:3000`. Postgres listens on
`localhost:5432` with user/password/database `trood/trood/trood_leader`
(matches `docker-compose.yml`). The container runs `prisma migrate deploy` on
startup, so tables are created automatically.

**Important:** When running the API in Docker, set `EMBEDDING_API_URL` in your
`.env` to `http://host.docker.internal:3001` (not `localhost`) so the
container can reach the embedding server on your host machine.

### Hybrid mode (Postgres in Docker, API on host)

```bash
docker compose up -d postgres
npm run prisma:migrate   # apply migrations from host (uses localhost)
npm run dev              # ts-node-dev, reloads on save
```

The `.env.example` already uses `localhost` for `DATABASE_URL`, which is
correct for this workflow. In hybrid mode, `EMBEDDING_API_URL` can use
`localhost:3001` since both services run on the host.

## 4. Run migrations (hybrid mode only)

If you ran the full `docker compose up --build`, migrations are already
applied — skip to step 5.

For hybrid mode (Postgres in Docker, API on host), run migrations manually:

```bash
npm run prisma:generate   # prisma generate
npm run prisma:migrate    # prisma migrate dev (creates tables)
```

For quick iteration against an empty dev database you can use
`npm run prisma:push` instead of `prisma:migrate` — it syncs the schema
without creating a migration file.

## 5. Start the embedding server (local dev)

`embedding-server/` is a small Express service that speaks the `/embed`
contract the API expects. It's useful for local dev so you don't need to
point at a real embedding provider:

```bash
cd embedding-server
npm start
```

It listens on `http://localhost:3001`. Set `EMBEDDING_API_URL` in your `.env`
accordingly (see step 2 for the correct value based on where the API runs).

The default implementation returns a deterministic 384-dimension mock vector
per text input, which is fine for end-to-end tests but obviously not a real
embedding.

## 6. Build for production

```bash
npm run build   # tsc -> dist/
npm start       # node dist/index.js
```

## Troubleshooting

**`ECONNREFUSED` on the embedding URL.** The API expects
`EMBEDDING_API_URL` to point at a reachable embedding service. In Docker,
`localhost` from inside the API container is the container itself, not your
Mac — use `host.docker.internal:3001` or add the embedding server to
`docker-compose.yml` so they share the network.

**Prisma: `database "trood_leader" does not exist`.** The Postgres container
creates the database from `POSTGRES_DB` on first start. If you ran Postgres
without it, either `docker compose down -v` to reset the volume or
`createdb -U trood trood_leader` manually.

**`getaddrinfo ENOTFOUND postgres` (immediate crash).** Prisma commands or
`npm run dev` crash immediately with this error when `DATABASE_URL` uses the
Docker-only `postgres` hostname but you're running on the host. The
`.env.example` now defaults to `localhost`, but if you copied an older
example, update your `.env` to use
`postgresql://trood:trood@localhost:5432/trood_leader`, then re-run the
command.

**Port 3000 or 3001 already in use.** The API uses `PORT` from `.env`
(default 3000); the embedding server hard-codes 3001. Free the port or
change the API's `PORT` (the embedding server would need a small code edit
at `embedding-server/index.js` to honour a different port).

**Schema drift after a merge.** Run `npm run prisma:generate` after pulling
— the generated client lives under `node_modules/.prisma` and is not
checked in, so rebasing or switching branches often leaves it stale.

## Where to put changes

- API routes: `src/` (Express + TypeScript)
- Prisma schema + migrations: `prisma/`
- Embedding mock: `embedding-server/`
- Dev/CI config: root (`tsconfig.json`, `docker-compose.yml`, `Dockerfile`)

Before opening a PR, make sure:

1. `npm run build` succeeds (TypeScript compiles cleanly)
2. Prisma migrations you added apply cleanly from an empty database
3. Your change has a one-line note in the PR description about which
   endpoints / tables it touches, so reviewers can spot reply-tracking or
   classification regressions early
