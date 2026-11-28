import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const sender = await prisma.user.upsert({
    where: { email: 'sender@example.com' },
    update: {},
    create: { email: 'sender@example.com' },
  });
  const recipient = await prisma.user.upsert({
    where: { email: 'recipient@example.com' },
    update: {},
    create: { email: 'recipient@example.com' },
  });

  const source = await prisma.wallet.upsert({
    where: { userId_currency: { userId: sender.id, currency: 'NGN' } },
    update: { balanceMinor: 1_000_000_00n },
    create: { userId: sender.id, currency: 'NGN', balanceMinor: 1_000_000_00n },
  });
  const destination = await prisma.wallet.upsert({
    where: { userId_currency: { userId: recipient.id, currency: 'NGN' } },
    update: {},
    create: { userId: recipient.id, currency: 'NGN', balanceMinor: 0n },
  });

  console.log('Demo wallets ready:');
  console.log({ senderWalletId: source.id, recipientWalletId: destination.id });
  console.log('Sender opening balance: NGN 1,000,000.00');
}

main()
  .catch((error) => { console.error(error); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
