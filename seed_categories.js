
const { getPrismaClient } = require('./config/database');
const amolService = require('./services/amolService');

const prisma = getPrismaClient();

async function seed() {
  try {
    console.log('Seeding Amol Categories...');

    const categories = [
      {
        name: 'Daily Prayers',
        description: 'Obligatory and voluntary daily prayers',
        children: [
          { name: 'Fard Prayers', description: 'The 5 obligatory prayers' },
          { name: 'Sunnah Prayers', description: 'Voluntary prayers established by the Prophet (SAW)' },
          { name: 'Nawafil', description: 'Optional voluntary prayers' }
        ]
      },
      {
        name: 'Quran',
        description: 'Activities related to the Holy Quran',
        children: [
          { name: 'Recitation', description: 'Reading the Quran' },
          { name: 'Memorization', description: 'Hifz of the Quran' },
          { name: 'Tafsir', description: 'Understanding the meanings' }
        ]
      },
      {
        name: 'Dhikr & Dua',
        description: 'Remembrance of Allah and Supplications',
        children: [
          { name: 'Morning Adhkar', description: 'Remembrances for the morning' },
          { name: 'Evening Adhkar', description: 'Remembrances for the evening' },
          { name: 'Daily Duas', description: 'Supplications for daily activities' }
        ]
      },
      {
        name: 'Charity',
        description: 'Acts of giving and helping others',
        children: [
          { name: 'Sadaqah', description: 'Voluntary charity' },
          { name: 'Volunteering', description: 'Helping with time and effort' }
        ]
      }
    ];

    for (const cat of categories) {
      // Check if parent exists
      let parent = await prisma.amolCategory.findUnique({
        where: { name: cat.name }
      });

      if (!parent) {
        console.log(`Creating parent: ${cat.name}`);
        parent = await amolService.createCategory({
          name: cat.name,
          description: cat.description,
          isActive: true
        });
      } else {
        console.log(`Parent exists: ${cat.name}`);
      }

      for (const child of cat.children) {
        const childName = child.name;
        
        const existingChild = await prisma.amolCategory.findUnique({
            where: { name: childName }
        });

        if (!existingChild) {
             console.log(`  Creating child: ${childName}`);
             await amolService.createCategory({
               name: childName,
               description: child.description,
               isActive: true,
               parentId: parent.id
             });
        } else {
            console.log(`  Child exists: ${childName}`);
            if (existingChild.parentId !== parent.id) {
                console.log(`  Updating parent for ${childName}`);
                await amolService.updateCategory(existingChild.id, { parentId: parent.id });
            }
        }
      }
    }

    console.log('Seeding completed.');

  } catch (error) {
    console.error('Error seeding categories:', error);
  } finally {
    await prisma.$disconnect();
  }
}

seed();
