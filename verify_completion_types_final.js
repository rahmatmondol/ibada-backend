const { PrismaClient } = require('@prisma/client');
const jwt = require('jsonwebtoken');

// Initialize Prisma
const prisma = new PrismaClient();

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-here-minimum-32-characters-long-for-development';
const API_URL = 'http://localhost:3000/api/v1';

async function verifyCompletionTypesFinal() {
  try {
    console.log('Starting Final Completion Types Verification...');

    // 1. Create a Test User
    let user = await prisma.user.findFirst({ where: { email: 'test_completion_final@example.com' } });
    if (!user) {
      user = await prisma.user.create({
        data: {
          email: 'test_completion_final@example.com',
          passwordHash: 'hashed_password',
          firstName: 'CompletionFinal',
          lastName: 'Tester',
          isActive: true
        }
      });
    }

    const token = jwt.sign({ userId: user.id, accountType: user.accountType }, JWT_SECRET, { expiresIn: '1h' });
    
    // Helper to create an Amol
    async function createAmol(type, title) {
        // Need a category
        const category = await prisma.amolCategory.findFirst() || await prisma.amolCategory.create({
            data: { name: 'Test Category Final', description: 'Test' }
        });

        return prisma.amol.create({
            data: {
                title: title,
                categoryId: category.id,
                targetCount: 1,
                rewardPoints: 10,
                completionType: type,
                createdBy: user.id
            }
        });
    }

    // --- TEST 1: Daily Reset (Should fail if completed twice same day) ---
    console.log('\n--- Testing Daily Reset ---');
    const dailyAmol = await createAmol('daily_reset', 'Daily Reset Test Final');
    
    // Join
    let joinRes = await fetch(`${API_URL}/amols/${dailyAmol.id}/join`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
    });
    let joinData = await joinRes.json();
    const userAmolIdDaily = joinData.data.id;

    // Complete 1st time
    console.log('Completing Daily Amol 1st time...');
    let res1 = await fetch(`${API_URL}/amols/${userAmolIdDaily}/complete`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ setProgress: 100 }) // Direct body, verified by controller update
    });
    console.log('1st Completion Status:', res1.status);

    // Complete 2nd time (Should Fail)
    console.log('Completing Daily Amol 2nd time...');
    let res2 = await fetch(`${API_URL}/amols/${userAmolIdDaily}/complete`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ setProgress: 100 })
    });
    console.log('2nd Completion Status (Expected 400):', res2.status);
    
    if (res2.status === 400) {
        console.log('✅ Daily Reset Restriction Working');
    } else {
        console.error('❌ Daily Reset Failed (Status ' + res2.status + ')');
        const err = await res2.json();
        console.error(err);
    }

    // --- TEST 2: Reset (Should allow multiple completions and auto-reset) ---
    console.log('\n--- Testing Reset Type ---');
    const resetAmol = await createAmol('reset', 'Reset Test Final');
    
    // Join
    joinRes = await fetch(`${API_URL}/amols/${resetAmol.id}/join`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
    });
    joinData = await joinRes.json();
    const userAmolIdReset = joinData.data.id;

    // Complete 1st time
    console.log('Completing Reset Amol 1st time...');
    res1 = await fetch(`${API_URL}/amols/${userAmolIdReset}/complete`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ setProgress: 100 })
    });
    console.log('1st Completion Status:', res1.status);
    
    // Check if progress reset to 0
    let checkRes = await fetch(`${API_URL}/amols/${userAmolIdReset}/progress`, {
        headers: { 'Authorization': `Bearer ${token}` }
    });
    let checkData = await checkRes.json();
    console.log('Progress after 1st completion (Expected 0):', checkData.data.currentProgress);
    if (checkData.data.currentProgress === 0) console.log('✅ Auto-Reset Working');
    else console.error('❌ Auto-Reset Failed');

    // Complete 2nd time (Should Succeed)
    console.log('Completing Reset Amol 2nd time...');
    res2 = await fetch(`${API_URL}/amols/${userAmolIdReset}/complete`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ setProgress: 100 })
    });
    console.log('2nd Completion Status (Expected 200):', res2.status);
    if (res2.status === 200) console.log('✅ Multiple Completions Working');
    else console.error('❌ Multiple Completions Failed');


    // Cleanup
    console.log('\nCleaning up...');
    await prisma.userAmol.deleteMany({ where: { userId: user.id } });
    await prisma.amol.delete({ where: { id: dailyAmol.id } });
    await prisma.amol.delete({ where: { id: resetAmol.id } });
    if (user.email === 'test_completion_final@example.com') {
        await prisma.user.delete({ where: { id: user.id } });
    }

  } catch (error) {
    console.error('❌ Error during verification:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

verifyCompletionTypesFinal();
