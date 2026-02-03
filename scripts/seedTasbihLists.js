const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function seedTasbihLists() {
  try {
    console.log('Starting to seed Tasbih lists...');

    // Default Tasbih lists with simplified structure
    const defaultTasbihLists = [
      {
        name: 'Alhamdulillah',
        defaultCount: 100,
        pointsPerCount: 1,
        isSystemList: true,
        isActive: true
      },
      {
        name: 'Allahu Akbar',
        defaultCount: 100,
        pointsPerCount: 1,
        isSystemList: true,
        isActive: true
      },
      {
        name: 'Subhan Allah',
        defaultCount: 100,
        pointsPerCount: 1,
        isSystemList: true,
        isActive: true
      },
      {
        name: 'Astaghfirullah',
        defaultCount: 100,
        pointsPerCount: 1,
        isSystemList: true,
        isActive: true
      },
      {
        name: 'La hawla wa la quwwata illa billah',
        defaultCount: 100,
        pointsPerCount: 1,
        isSystemList: true,
        isActive: true
      },
      {
        name: 'Salawat on Prophet',
        defaultCount: 100,
        pointsPerCount: 1,
        isSystemList: true,
        isActive: true
      },
      {
        name: 'La ilaha illa Allah',
        defaultCount: 100,
        pointsPerCount: 1,
        isSystemList: true,
        isActive: true
      }
    ];

    // Check if system lists already exist
    const existingSystemLists = await prisma.tasbihList.findMany({
      where: { isSystemList: true }
    });

    if (existingSystemLists.length > 0) {
      console.log(`Found ${existingSystemLists.length} existing system lists. Updating them...`);
      
      // Update existing system lists to match new structure
      for (const list of existingSystemLists) {
        const matchingDefault = defaultTasbihLists.find(d => d.name === list.name);
        if (matchingDefault) {
          await prisma.tasbihList.update({
            where: { id: list.id },
            data: {
              defaultCount: matchingDefault.defaultCount,
              pointsPerCount: matchingDefault.pointsPerCount
            }
          });
        }
      }
      
      console.log('Updated existing system lists with new structure');
    } else {
      // Create new system lists
      const createdLists = await prisma.tasbihList.createMany({
        data: defaultTasbihLists,
        skipDuplicates: true
      });

      console.log(`Created ${createdLists.count} system Tasbih lists`);
    }

    console.log('Tasbih lists seeding completed successfully!');
    
    // Display all system lists
    const allSystemLists = await prisma.tasbihList.findMany({
      where: { isSystemList: true },
      select: {
        id: true,
        name: true,
        defaultCount: true,
        pointsPerCount: true
      }
    });
    
    console.log('\nSystem Tasbih Lists:');
    allSystemLists.forEach(list => {
      console.log(`- ${list.name} (Count: ${list.defaultCount}, Points: ${list.pointsPerCount})`);
    });

  } catch (error) {
    console.error('Error seeding Tasbih lists:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the seed function
seedTasbihLists()
  .catch((error) => {
    console.error('Seeding failed:', error);
    process.exit(1);
  });