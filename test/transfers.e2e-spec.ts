// Integration-test outline: run against a disposable MongoDB replica set + Redis.
// Add test database setup/teardown before enabling in CI.
describe('Transfers (integration)', () => {
  it.todo('moves funds atomically and writes two ledger entries');
  it.todo('returns the original result for an identical idempotent retry');
  it.todo('rejects reuse of an idempotency key with a different payload');
  it.todo('rejects insufficient funds without changing either balance');
  it.todo('serializes concurrent debits so a wallet cannot be overdrawn');
});
