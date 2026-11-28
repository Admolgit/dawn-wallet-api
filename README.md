# Dawn Wallet Transaction API

A demonstration NestJS API for internal wallet-to-wallet transfers. It uses MongoDB as the source of truth, Prisma for data access, MongoDB transactions for transfer consistency, Redis-backed rate limiting, and idempotency keys to make safe retries possible.

> This is a technical demonstration, not a production-ready financial product. Before production use, add real authentication/authorization, ownership checks, audit controls, reconciliation, observability, secrets management, and operational safeguards.

## Stack
- NestJS + TypeScript
- MongoDB replica set + Prisma
- Redis (rate limiting and health check)
- Jest-ready test setup can be added alongside integration tests

## Run locally
1. Install Node.js 20+ and Docker.
2. Copy `.env.example` to `.env`.
3. Start dependencies: `docker compose up -d`.
4. Install packages: `npm install`.
5. Generate Prisma client: `npx prisma generate`.
6. Create database collections and indexes: `npm run prisma:push`.
7. Load two local demo wallets: `npm run prisma:seed`.
8. Start API: `npm run start:dev`.

Base URL: `http://localhost:3000/api/v1`

## Endpoints

### Create a wallet
`POST /wallets`
```json
{ "email": "ada@example.com", "currency": "NGN" }
```
The endpoint creates/reuses a user by email and creates one wallet for that user and currency. The returned balance is zero.

### Get a wallet
`GET /wallets/:walletId`

### Transfer between wallets
`POST /transfers`
Header: `Idempotency-Key: transfer-request-0001`
```json
{
  "fromWalletId": "SOURCE_WALLET_ID",
  "toWalletId": "DESTINATION_WALLET_ID",
  "amount": "1250.50",
  "description": "Invoice settlement"
}
```
Amounts are decimal strings in major currency units. Internally they are converted to integer minor units (kobo/cents); do not use floating-point arithmetic for money.

### Health
`GET /health`

## Important design decisions
1. **Atomicity:** debit, credit, paired ledger entries and idempotency response are committed in one MongoDB transaction. MongoDB must run as a replica set for transactions.
2. **Concurrency:** the source debit includes a balance predicate in the update itself, preventing concurrent transfers from overdrawing the wallet.
3. **Idempotency:** `(userId, key)` is unique. A request hash prevents a client from reusing a key with a different payload. A retry with the same payload returns the stored response.
4. **Money representation:** amounts are converted to `BigInt` minor units before arithmetic, avoiding floating-point rounding.
5. **Redis:** the transfer endpoint uses a Redis-backed fixed-window rate limit. Redis failure is fail-open in this sample; production policy should be chosen deliberately.

## Demo identity limitation
This starter uses the fixed identity `demo-api-user` for idempotency and does not implement login. Wallet creation returns a wallet owner ID, but transfer ownership is not enforced. For production, authenticate callers (e.g. JWT), derive the user ID from the verified token, and enforce that the caller owns the source wallet. Do not expose this unauthenticated demo endpoint publicly.

## Production hardening checklist
- Implement JWT authentication and role/ownership authorization.
- Validate account state, transfer limits, KYC/AML policy and currency precision.
- Add a funding/withdrawal integration through a regulated payment provider.
- Add a proper ledger with immutable entries, reversal workflows and reconciliation.
- Add database constraints and operational monitoring for ledger invariants.
- Complete the included integration-test outline against MongoDB and Redis, then add concurrency/load tests.
- Add request tracing, structured logs, metrics, alerting and backup/restore procedures.
- Use TLS, secret manager, restricted DB credentials and network policies.
- Define idempotency retention and cleanup policy.
- Review retry handling for MongoDB transaction conflicts with bounded retries.

## Manual test walkthrough
1. Create two wallets (use different emails).
2. Use the seeded `sender@example.com` wallet as the source; it starts with NGN 1,000,000.00.
3. Submit a transfer with a new idempotency key.
4. Repeat the identical request with the same key: expect the same reference and no second debit.
5. Reuse that key with a different amount: expect HTTP 409.
6. Attempt a transfer above the source balance: expect HTTP 400 and no ledger rows.
7. Attempt transfers with mismatched currencies: expect HTTP 400.
8. Check both wallet balances and paired ledger entries after each test.

## API caveats for a recorded demonstration
For a compelling walkthrough, explain the requirement, show the schema, trace the transaction service, then demonstrate a successful transfer, idempotent retry, insufficient-funds rejection and a concurrency test. Be explicit that authentication and ownership enforcement are intentionally outside this demo's current scope.
