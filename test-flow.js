// Simple test to verify Groq integration
const BASE = 'http://localhost:4002/api';

async function test() {
  try {
    // 1. Register
    const uniqueEmail = `test${Date.now()}@example.com`;
    console.log('1. Registering user...');
    const regRes = await fetch(`${BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: uniqueEmail, password: 'pass', name: 'Test' })
    });
    const regData = await regRes.json();
    if (!regData.token) {
      console.error('   ✗ Registration failed:', regData);
      return;
    }
    const token = regData.token;
    console.log(`   ✓ Registered with ${uniqueEmail}`);

    // 2. Create plan
    console.log('2. Creating 5-day plan...');
    const planRes = await fetch(`${BASE}/plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ topic: 'Python Basics', days: 5 })
    });
    const planData = await planRes.json();
    const planId = planData.planId;
    console.log(`   ✓ Created plan ${planId}`);

    // 3. Fetch day 1 (should trigger generation with NEW models)
    console.log('3. Fetching day 1 content (may take 10-20s for Groq)...');
    const dayRes = await fetch(`${BASE}/plan/${planId}/day/1`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!dayRes.ok) {
      console.error(`   ✗ Error: ${dayRes.status}`);
      const err = await dayRes.text();
      console.error(err);
      return;
    }
    const day1 = await dayRes.json();
    console.log(`   ✓ Got day 1: "${day1.title}"`);
    console.log(`     Theory length: ${day1.theory?.length || 0} chars`);
    console.log(`     MCQ items: ${(JSON.parse(day1.mcq || '[]')).length}`);
    console.log(`     Theory preview:`, day1.theory?.substring(0, 100));

    // 4. Try day 6 (should fail with 404 if only 5 days created)
    console.log('4. Trying day 6 (should fail)...');
    const day6Res = await fetch(`${BASE}/plan/${planId}/day/6`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (day6Res.ok) {
      console.log(`   ! Day 6 exists (unexpected)`);
    } else {
      console.log(`   ✓ Day 6 correctly returns ${day6Res.status}`);
    }
  } catch (err) {
    console.error('Test failed:', err.message);
  }
}

test();
