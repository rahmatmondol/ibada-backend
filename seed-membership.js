
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    const userId = 'cmk1f710y000013wge41aqmg4';
    
    // Get the first masjid
    const masjid = await prisma.masjid.findFirst();
    if (!masjid) {
        console.log('No masjid found');
        return;
    }

    console.log(`Adding user ${userId} to masjid ${masjid.name} (${masjid.id})...`);
    
    const member = await prisma.masjidMember.create({
        data: {
            userId,
            masjidId: masjid.id,
            role: 'MEMBER'
        }
    });
    
    console.log('Membership created:', member);

  } catch (e) {
    console.error('Error:', e);
  } finally {
    await prisma.$disconnect();
  }
}

main();
