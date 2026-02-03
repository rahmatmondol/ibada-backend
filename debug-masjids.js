
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    console.log('Checking Masjids...');
    const masjids = await prisma.masjid.findMany();
    console.log(`Found ${masjids.length} masjids`);
    if (masjids.length > 0) {
        console.log('First masjid:', masjids[0]);
    }

    console.log('\nChecking Masjid Members...');
    const members = await prisma.masjidMember.findMany();
    console.log(`Found ${members.length} memberships`);
    
    // Check for specific user from logs: cmk1f710y000013wge41aqmg4
    const userId = 'cmk1f710y000013wge41aqmg4';
    console.log(`\nChecking memberships for user ${userId}...`);
    const userMemberships = await prisma.masjidMember.findMany({
        where: { userId },
        include: { masjid: true }
    });
    console.log(`Found ${userMemberships.length} memberships for user`);
    console.log(JSON.stringify(userMemberships, null, 2));

  } catch (e) {
    console.error('Error:', e);
  } finally {
    await prisma.$disconnect();
  }
}

main();
