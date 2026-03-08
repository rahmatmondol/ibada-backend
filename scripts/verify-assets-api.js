const fetch = require('node-fetch');

const BASE_URL = 'http://localhost:3000/api/v1';

async function verifyAssetsApi() {
  try {
    console.log('Starting Asset API verification...');

    // 1. Register a new user
    const email = `test.asset.${Date.now()}@example.com`;
    const password = 'Password123!';
    const firstName = 'Asset';
    const lastName = 'Tester';
    
    console.log(`\n1. Registering user: ${email}`);
    let registerRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, firstName, lastName, accountType: 'INDIVIDUAL' })
    });
    
    let registerData = await registerRes.json();
    
    if (!registerData.success) {
      console.error('Registration failed:', registerData);
      return;
    }

    let token = registerData.data?.token;

    // If no token in register response, login
    if (!token) {
        console.log('   No token in registration, logging in...');
        const loginRes = await fetch(`${BASE_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const loginData = await loginRes.json();
        console.log('   Login Response:', JSON.stringify(loginData, null, 2));
        token = loginData.data?.tokens?.accessToken;
    }

    if (!token) {
        console.error('Failed to get token');
        return;
    }
    
    console.log('   User registered and logged in successfully.');

    // 2. Create Assets (Batch)
    console.log('\n2. Creating assets (Batch)...');
    const assetsPayload = [
      { treeId: "oak", x: 10, y: 0, z: 5, metadata: { type: "tree" } },
      { treeId: "pine", x: 4, y: 0, z: 8, metadata: { type: "tree" } }
    ];

    const createRes = await fetch(`${BASE_URL}/users/player/assets`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(assetsPayload)
    });

    const createData = await createRes.json();
    console.log('   Create Response:', JSON.stringify(createData, null, 2));

    if (!createData.success) {
        console.error('   Failed to create assets');
        return;
    }

    // 3. Get Assets
    console.log('\n3. Getting assets...');
    const getRes = await fetch(`${BASE_URL}/users/player/assets`, {
      method: 'GET',
      headers: { 
        'Authorization': `Bearer ${token}`
      }
    });

    const getData = await getRes.json();
    console.log('   Get Response:', JSON.stringify(getData, null, 2));

    if (!getData.success || getData.data.length === 0) {
        console.error('   Failed to get assets or empty list');
        return;
    }

    const firstAssetId = getData.data[0].id;
    console.log(`   First Asset ID: ${firstAssetId}`);

    // 4. Update Asset
    console.log(`\n4. Updating asset ${firstAssetId}...`);
    const updateRes = await fetch(`${BASE_URL}/users/player/assets/${firstAssetId}`, {
      method: 'PUT',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ x: 20, y: 5, z: 10 })
    });

    const updateData = await updateRes.json();
    console.log('   Update Response:', JSON.stringify(updateData, null, 2));

    // 5. Delete Asset
    console.log(`\n5. Deleting asset ${firstAssetId}...`);
    const deleteRes = await fetch(`${BASE_URL}/users/player/assets/${firstAssetId}`, {
      method: 'DELETE',
      headers: { 
        'Authorization': `Bearer ${token}`
      }
    });

    const deleteData = await deleteRes.json();
    console.log('   Delete Response:', JSON.stringify(deleteData, null, 2));

    console.log('\nVerification completed!');

  } catch (error) {
    console.error('Verification script failed:', error);
  }
}

verifyAssetsApi();
