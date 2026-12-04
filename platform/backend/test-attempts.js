const { pool } = require('./config/db');
const { createAndSendOTP, verifySubmittedOTP } = require('./services/otpService');

async function testAttempts() {
  console.log('🧪 Testing 3-Attempt OTP Verification Limit...\n');

  const testPhone = '0775554433';

  // Clean previous records for test phone
  await pool.query('DELETE FROM otp_verifications WHERE phone_number = ?', [testPhone]);

  // Step 1: Create a new OTP
  const createRes = await createAndSendOTP(testPhone, 'login');
  console.log('Step 1: Generated OTP with max_attempts = 3.');

  // Attempt 1 (Wrong OTP)
  const att1 = await verifySubmittedOTP(testPhone, 'login', '000001');
  console.log('Attempt 1 result:', att1.error);
  if (!att1.error.includes('2')) {
    throw new Error('Attempt 1 should report 2 attempts remaining!');
  }

  // Attempt 2 (Wrong OTP)
  const att2 = await verifySubmittedOTP(testPhone, 'login', '000002');
  console.log('Attempt 2 result:', att2.error);
  if (!att2.error.includes('1')) {
    throw new Error('Attempt 2 should report 1 attempt remaining!');
  }

  // Attempt 3 (Wrong OTP) - This should trigger max attempts lockout
  const att3 = await verifySubmittedOTP(testPhone, 'login', '000003');
  console.log('Attempt 3 result:', att3.error);
  if (!att3.error.includes('ඉක්මවා ඇත') && !att3.error.includes('exceeded')) {
    throw new Error('Attempt 3 should report maximum attempts exceeded!');
  }

  // Attempt 4 (Try again with even correct OTP or any OTP) - Should be blocked
  const att4 = await verifySubmittedOTP(testPhone, 'login', '000004');
  console.log('Attempt 4 result:', att4.error);
  if (!att4.error.includes('ඉක්මවා') && !att4.error.includes('exceeded')) {
    throw new Error('Attempt 4 should remain blocked due to exceeded limit!');
  }

  // Step 2: Requesting a NEW OTP resets attempts to 3
  console.log('\nStep 2: Testing new OTP resets attempts to 3...');
  // Bypass cooldown in DB for immediate test
  await pool.query('UPDATE otp_verifications SET created_at = DATE_SUB(NOW(), INTERVAL 2 MINUTE) WHERE phone_number = ?', [testPhone]);
  
  const createRes2 = await createAndSendOTP(testPhone, 'login');
  console.log('New OTP created.');

  const newAtt1 = await verifySubmittedOTP(testPhone, 'login', '999999');
  console.log('New OTP Attempt 1 result:', newAtt1.error);
  if (!newAtt1.error.includes('2')) {
    throw new Error('New OTP Attempt 1 should report 2 attempts remaining!');
  }

  console.log('\n✅ All 3-attempt OTP verification tests PASSED successfully!\n');
  process.exit(0);
}

testAttempts().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
