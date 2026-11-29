# Pramaan: Modern OAuth 2.0 & OpenID Connect Identity Provider

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Runtime: Bun](https://img.shields.io/badge/Runtime-Bun-black?logo=bun)](https://bun.sh)
[![Language: TypeScript](https://img.shields.io/badge/Language-TypeScript-blue?logo=typescript)](https://www.typescriptlang.org)
[![OAuth 2.0](https://img.shields.io/badge/Standard-OAuth%202.0-orange)](https://datatracker.ietf.org/doc/html/rfc6749)
[![OpenID Connect](https://img.shields.io/badge/Standard-OIDC%20Core%201.0-blue)](https://openid.net/specs/openid-connect-core-1_0.html)
[![PKCE: RFC 7636](<https://img.shields.io/badge/Security-PKCE%20(RFC%207636)-green>)](https://datatracker.ietf.org/doc/html/rfc7636)

**Pramaan** is a modern, open-source,standards-compliant OAuth 2.0 and OpenID Connect (OIDC) Identity Provider. Built for engineering teams who demand complete ownership of their authentication infrastructure, Pramaan delivers enterprise-grade identity, single sign-on (SSO), and access delegation without proprietary vendor lock-in.

---

## Table of Contents

- [About](#about)
- [OAuth 2.0 & OIDC Flow](#oauth-20--oidc-flow)
- [Key Features](#key-features)
- [Project Architecture & Directory Structure](#project-architecture--directory-structure)
- [Quick Start](#quick-start)
  - [Prerequisites](#prerequisites)
  - [Installation & Setup](#installation--setup)
  - [Workspace Commands](#workspace-commands)
- [Official SDK Integration](#official-sdk-integration)
- [Documentation Suite](#documentation-suite)
- [License](#license)

---

## About

Pramaan bridges the gap between complex enterprise Identity Providers and commercial identity services by offering a self-hostable, developer-first alternative.

Modern applications often become trapped in expensive per-user pricing models or opaque proprietary authentication silos. Pramaan restores data sovereignty by giving teams full custody over their identity database, private cryptographic keys, session stores, and audit logs.

### Why Pramaan?

- **Zero Vendor Lock-In:** Deploy anywhere (AWS, GCP, bare metal, or Docker) with complete control over your PostgreSQL database and Redis state.
- **Headless and Decoupled:** A high-throughput API backend running on Bun and Express 5, paired with a React 19 Single Page Application (SPA) deployable on Vercel or any static edge CDN.
- **Standards-First Security:** Native support for Proof Key for Code Exchange (PKCE), RS256 token signatures, dynamic JWKS rotation, two-tier envelope encryption at rest, and DNS TXT domain verification.
- **Developer Experience:** Interactive self-service Developer Hub for client registration, instant credential rotation, redirect URI whitelist management, and client lifecycle auditing.

---

## OAuth 2.0 & OIDC Flow

![Pramaan OAuth 2.0 and OIDC Flow](./docs/assets/oauth-flow.jpg)

---

## Key Features

### 1. Complete Standards Compliance

- **RFC 6749:** OAuth 2.0 Authorization Code Grant.
- **OpenID Connect Core 1.0:** Identity verification, ID tokens, and standard `/userinfo` endpoint.
- **RFC 7636 (PKCE):** Mandatory for public clients, supported across all clients using `S256` and `plain`.
- **RFC 7517 (JWKS):** Dynamic public key exposure at `/.well-known/jwks.json`.
- **RFC 8414:** Dynamic discovery metadata at `/.well-known/openid-configuration`.

### 2. Cryptographic Security at Rest (Two-Tier Envelope Encryption)

- Private RSA-2048 signing keys are safeguarded using a two-tier envelope encryption architecture:
  - **Master Key (KEK):** Stored in environment variables (`KEY_ENC_SECRET`), never written to disk or database.
  - **Data Encryption Key (DEK):** Ephemeral 256-bit AES key generated uniquely per encryption operation.
  - **Payload:** RSA PKCS#8 private keys are encrypted with the DEK via AES-256-GCM, and the DEK is wrapped with the Master KEK via AES-256-GCM.
- Secrets are hashed at rest: Client secrets are never stored in plaintext, using HMAC-SHA256 derivation.

### 3. DNS-Based Custom Domain Verification

- Protects against open-redirector abuse and identity spoofing:
- Clients in `production` environment must verify ownership of custom apex domains or subdomains by publishing a DNS TXT record (`_pramaan-verification.<domain> = pramaan-verification=<token>`).
- Built-in DNS resolver handles multi-part ccTLDs (`.co.uk`, `.com.au`) and supports custom upstream resolvers (`PRAMAAN_DNS_SERVERS`).

### 4. High-Performance Sliding Sessions

- **Active Sessions (Fast Path):** Stored in Redis with 15-minute sliding TTL for sub-millisecond authentication lookups.
- **Identity Sessions (Durable Store):** Stored in PostgreSQL with 180 to 360 day lifespans. Automatically and transparently refreshes expired active sessions without interrupting the user.

### 5. Distributed Brute-Force & Rate-Limiting Defenses

- Distributed request throttling powered by `rate-limit-redis`:
  - `rl:signin`: 10 attempts per 15 minutes per IP.
  - `rl:signup`: 10 registrations per hour per IP.
  - `rl:api`: 100 requests per 15 minutes per IP.
- Account lockout automatically locks profiles for configurable durations (`SIGNIN_LOCK_UNTIL`) upon repeated authentication failures.

### 6. Interactive Developer Hub

- Self-service portal at `/developer` for registered developers:
  - Register, edit, and deactivate OAuth client applications.
  - Switch between `development` and `production` environments with automatic validation.
  - Rotate client secrets instantly with zero downtime.
  - Manage approved redirect callback URIs.

### 7. Cloud-Native Observability

- Winston structured JSON logs are emitted directly to stdout.
- Integrated Grafana Alloy sidecar scrapes container logs and forwards them to Grafana Cloud Loki without impacting application event-loop latency.

---

## Project Architecture & Directory Structure

![Pramaan System Architecture](./docs/assets/system-architecture.jpg)

Pramaan is organized as a monorepo leveraging Bun workspaces:

```
application/
├── backend/                  # Headless OIDC Engine & REST API
│   ├── prisma/               # PostgreSQL schema & migrations
│   ├── src/
│   │   ├── config/           # Database, Redis, Logger, and Zod environment schemas
│   │   ├── controllers/      # Route controllers (Auth, OAuth, Client, Account)
│   │   ├── middlewares/      # Security headers, rate limiters, auth guards
│   │   ├── routes/           # REST API & standard OIDC route handlers
│   │   ├── services/         # Business logic (Jose, OAuth, Client, Session, DNS)
│   │   ├── utils/            # Cryptography, DNS helpers, error catalog
│   │   └── validators/       # Zod request validation schemas
│   ├── tests/                # Test suites (domain verification, envelope encryption)
│   ├── Dockerfile            # Production container definition
│   └── docker-compose.yml    # Full production stack (App + Caddy + Alloy)
├── frontend/                 # Modern React 19 Single Page Application
│   ├── src/
│   │   ├── components/       # High-contrast UI components, modals, navbar
│   │   ├── pages/            # Developer Hub, Account Portal, Auth, Consent
│   │   └── services/         # Centralized API service client
│   ├── vite.config.ts        # Vite build and development configuration
│   └── vercel.json           # Zero-config Vercel SPA routing and proxy rules
├── sdk/                      # Official @anuj304/pramaan TypeScript SDK
│   ├── src/                  # Authorization, Discovery, JWKS, Tokens, UserInfo
│   ├── examples/express/     # Complete runnable Express reference application
│   └── tests/                # SDK unit and integration tests
├── docs/                     # Architecture, security, and deployment documentation
├── package.json              # Bun monorepo root orchestrator
└── AGENTS.md                 # AI agent and developer operational guide
```

### Technology Matrix

| Subsystem              | Technology            | Purpose                                                                  |
| :--------------------- | :-------------------- | :----------------------------------------------------------------------- |
| **Runtime**            | Bun 1.1+              | Fast JavaScript execution runtime for backend, frontend tooling, and SDK |
| **Backend Framework**  | Express 5             | Robust web framework for REST API and OAuth routes                       |
| **Frontend Framework** | React 19 + Vite       | High-performance client SPA                                              |
| **Styling**            | Tailwind CSS v4       | Zero-runtime modern styling engine                                       |
| **Database & ORM**     | PostgreSQL + Prisma 7 | Persistent data store for users, clients, sessions, and keys             |
| **Cache & State**      | Redis 7 + `ioredis`   | Ephemeral auth codes, active sessions, and rate limiting                 |
| **Edge Proxy**         | Caddy 2               | Automated TLS termination, HTTP/3, and header deduplication              |
| **Logging**            | Grafana Alloy + Loki  | Log shipping and centralized query observability                         |

---

## Quick Start

### Prerequisites

Ensure the following tools are installed on your workstation:

- [Bun](https://bun.sh) (v1.1 or higher)
- [PostgreSQL](https://www.postgresql.org) (v15 or higher, or a [Neon](https://neon.tech) database)
- [Redis](https://redis.io) (v7 or higher, or an [Upstash](https://upstash.com) instance)

### Installation & Setup

1. **Clone the repository:**

   ```bash
   git clone https://github.com/AnujAcharjee/pramaan.git
   cd pramaan
   ```

2. **Install all workspace dependencies:**

   ```bash
   bun install
   ```

3. **Configure environment variables:**
   Copy the example environment configuration into the root and backend workspace:

   ```bash
   cp .env.example .env
   cp .env.example backend/.env
   ```

   Generate cryptographic secrets using Node or Bun:

   ```bash
   # Generate COOKIE_SECRET and CLIENT_SECRET_KEY (64-byte hex):
   node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

   # Generate KEY_ENC_SECRET (strictly 32-byte / 64-hex characters):
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

4. **Initialize database schema:**
   Generate the Prisma Client and apply migrations to your PostgreSQL database:

   ```bash
   bun --cwd backend prisma:generate
   bun --cwd backend prisma:dev:migrate
   ```

5. **Start local development servers:**
   Run both the backend API and frontend SPA concurrently:

   ```bash
   bun run dev
   ```

   - **Backend API:** Available at `http://localhost:8080` (or your configured `PORT`)
   - **Frontend Console:** Available at `http://localhost:3000` (or Vite port)
   - **OIDC Discovery:** Accessible at `http://localhost:8080/.well-known/openid-configuration`
   - **Public JWKS:** Accessible at `http://localhost:8080/.well-known/jwks.json`

### Workspace Commands

| Command                  | Action                                                               |
| :----------------------- | :------------------------------------------------------------------- |
| `bun run dev`            | Runs both backend and frontend concurrently in watch mode            |
| `bun run dev:backend`    | Starts the backend service with watch mode on `localhost:8080`       |
| `bun run dev:frontend`   | Starts Vite dev server for the frontend SPA on `localhost:3000`      |
| `bun run build:backend`  | Compiles backend TypeScript (`tsc --build`)                          |
| `bun run build:frontend` | Bundles the frontend production SPA into `dist/`                     |
| `bun run test:backend`   | Executes backend test suites (domain verification, crypto envelopes) |
| `bun run test:sdk`       | Executes official TypeScript SDK unit test suites                    |
| `bun run lint`           | Runs ESLint / Oxlint across the repository                           |
| `bun run format`         | Applies Prettier formatting across `.ts`, `.tsx`, and `.md` files    |

---

## Official SDK Integration

Pramaan provides an official, zero-dependency client SDK for TypeScript and Node.js applications: [`@anuj304/pramaan`](./sdk/).

Explore the complete [**SDK Reference Guide & API Options →**](https://pramaan.anujacharjee.com/docs/sdk-guide)  
Run the complete [**Express Example Reference Application →**](./sdk/examples/express/)

---

## Documentation Suite

Explore the interactive [**Pramaan Documentation Portal →**](https://pramaan.anujacharjee.com/docs) for full guides covering protocol details, security practices, and deployment:

| Guide                                                                                          | Description                                                                                  |
| :--------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------- |
| [**01 — Registering an OAuth Client**](https://pramaan.anujacharjee.com/docs/create-client) | Creating clients, rotating secrets, managing redirect URIs, and setting up DNS verification. |
| [**02 — Protocol & Sign-in Flow**](https://pramaan.anujacharjee.com/docs/signup-flow)       | Detailed manual walkthrough of authorization codes, PKCE, token exchanges, and UserInfo.     |
| [**03 — Official SDK Guide**](https://pramaan.anujacharjee.com/docs/sdk-guide)              | Comprehensive integration guide for `@anuj304/pramaan` with typed error handling.            |
| [**04 — API & Claims Reference**](https://pramaan.anujacharjee.com/docs/api-reference)      | Complete catalog of headless REST endpoints, OAuth routes, claim schemas, and error codes.   |
| [**05 — Security & Best Practices**](https://pramaan.anujacharjee.com/docs/security)        | Threat model, CSRF state verification, PKCE rationale, and production security checklist.    |
| [**Production Deployment Guide**](https://pramaan.anujacharjee.com/docs/deployment)         | Step-by-step AWS EC2 deployment with Docker Compose, Caddy reverse proxy, and Grafana Alloy. |

---

## License

Released under the [MIT License](./LICENSE). Copyright (c) 2026 [Anuj Acharjee](https://github.com/AnujAcharjee).
