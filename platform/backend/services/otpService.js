const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');

// Environment configurations
const OTP_EXPIRY_SECONDS = parseInt(
  process.env.OTP_EXPIRY_SECONDS || 
  (process.env.OTP_EXPIRY_MINUTES ? String(parseInt(process.env.OTP_EXPIRY_MINUTES, 10) * 60) : '60'), 
  10
);
const OTP_EXPIRY_MINUTES = Math.max(1, Math.round(OTP_EXPIRY_SECONDS / 60));
const OTP_MAX_ATTEMPTS = parseInt(process.env.OTP_MAX_ATTEMPTS || '1', 10);
const OTP_COOLDOWN_SECONDS = parseInt(process.env.OTP_COOLDOWN_SECONDS || '60', 10);
const OTP_DELIVERY_MODE = (process.env.OTP_DELIVERY_MODE || 'mock').toLowerCase();
const NODE_ENV = process.env.NODE_ENV || 'development';

// Startup safety check
if (NODE_ENV === 'production' && OTP_DELIVERY_MODE === 'mock') {
  console.error('FATAL: Production mode cannot run with OTP_DELIVERY_MODE=mock! Please configure SMS provider.');
  process.exit(1);
}

/**
 * OTP Delivery Provider Interface
 */
class OTPDeliveryProvider {
  async sendOTP(phoneNumber, otp, purpose) {
    throw new Error('sendOTP must be implemented by the provider');
  }
}

/**
 * Mock Development Delivery Provider
 * Logs cleanly to terminal for developer testing.
 */
class MockOTPDeliveryProvider extends OTPDeliveryProvider {
  async sendOTP(phoneNumber, otp, purpose) {
    if (NODE_ENV === 'production') {
      throw new Error('Security Error: Mock OTP delivery is disabled in production.');
    }

    const purposeSinhala = purpose === 'registration' ? 'ගිණුම ලියාපදිංචි කිරීම (Sign Up)' : 'ගිණුමට පිවිසීම (Login)';

    console.log('\n============================================================');
    console.log('🔔 [DEV OTP DELIVERY - LOCAL DEVELOPMENT TEST ONLY]');
    console.log(`📱 Phone Number : ${phoneNumber}`);
    console.log(`🎯 Purpose      : ${purpose} (${purposeSinhala})`);
    console.log(`🔑 OTP CODE     : >>>  ${otp}  <<<`);
    console.log(`⏳ Valid For    : ${OTP_EXPIRY_SECONDS} Seconds (Single-Attempt Only)`);
    console.log(`⏰ Generated At : ${new Date().toLocaleString('en-US', { timeZone: 'Asia/Colombo' })} (Sri Lanka Time)`);
    console.log('============================================================\n');

    return { success: true, provider: 'mock' };
  }
}

/**
 * Production SMS Delivery Provider Placeholder
 * Ready for future Sri Lankan SMS Gateway (e.g. Mobitel, Dialog, Textware, ShoutOUT)
 */
class SmsOTPDeliveryProvider extends OTPDeliveryProvider {
  async sendOTP(phoneNumber, otp, purpose) {
    // In production, integrate actual SMS Gateway API here
    console.log(`[SMS Gateway] Sending SMS OTP to ${phoneNumber}`);
    return { success: true, provider: 'sms' };
  }
}

// Select active delivery provider
const deliveryProvider = OTP_DELIVERY_MODE === 'sms' 
  ? new SmsOTPDeliveryProvider() 
  : new MockOTPDeliveryProvider();

/**
 * Generate a cryptographically secure 6-digit OTP
 */
function generateSecureOTP() {
  const min = 100000;
  const max = 999999;
  return crypto.randomInt(min, max + 1).toString();
}

/**
 * Hash the OTP using bcrypt
 */
async function hashOTP(otp) {
  return await bcrypt.hash(otp, 10);
}

/**
 * Request a new OTP for a given phone and purpose
 */
async function createAndSendOTP(phoneNumber, purpose) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    // 1. Check rate limit / cooldown across all recent requests for this phone and purpose.
    // Note: We check the latest request timestamp regardless of consumed status, ensuring failed/invalidated
    // attempts cannot bypass the 60-second cooldown period.
    const [recentRequests] = await connection.query(
      `SELECT created_at FROM otp_verifications 
       WHERE phone_number = ? AND purpose = ?
       ORDER BY created_at DESC LIMIT 1`,
      [phoneNumber, purpose]
    );

    if (recentRequests.length > 0) {
      const lastCreatedTime = new Date(recentRequests[0].created_at).getTime();
      const now = Date.now();
      const elapsedSeconds = Math.floor((now - lastCreatedTime) / 1000);

      if (elapsedSeconds < OTP_COOLDOWN_SECONDS) {
        const remaining = OTP_COOLDOWN_SECONDS - elapsedSeconds;
        await connection.rollback();
        return {
          success: false,
          error: `කරුණාකර තත්පර ${remaining} ක් රැඳී සිට නැවත උත්සාහ කරන්න (Please wait ${remaining}s before resending OTP).`,
          cooldownRemaining: remaining
        };
      }
    }

    // 2. Invalidate any older unused OTPs for the same phone & purpose
    await connection.query(
      `UPDATE otp_verifications 
       SET consumed_at = NOW() 
       WHERE phone_number = ? AND purpose = ? AND consumed_at IS NULL`,
      [phoneNumber, purpose]
    );

    // 3. Generate new OTP and hash (valid for exactly OTP_EXPIRY_SECONDS = 60s)
    const rawOTP = generateSecureOTP();
    const otpHash = await hashOTP(rawOTP);
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_SECONDS * 1000);

    // 4. Save hash to database with max_attempts = 1
    const [insertResult] = await connection.query(
      `INSERT INTO otp_verifications 
       (phone_number, purpose, otp_hash, expires_at, attempt_count, max_attempts) 
       VALUES (?, ?, ?, ?, 0, ?)`,
      [phoneNumber, purpose, otpHash, expiresAt, OTP_MAX_ATTEMPTS]
    );

    await connection.commit();

    // 5. Trigger delivery (console in dev, SMS in prod)
    await deliveryProvider.sendOTP(phoneNumber, rawOTP, purpose);

    return {
      success: true,
      otpId: insertResult.insertId,
      expiresInSeconds: OTP_EXPIRY_SECONDS,
      expiresInMinutes: OTP_EXPIRY_MINUTES,
      cooldownSeconds: OTP_COOLDOWN_SECONDS
    };
  } catch (error) {
    await connection.rollback();
    console.error('Error creating OTP:', error);
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Verify submitted OTP against hashed database record
 * Enforces single-attempt rule (invalidation on first incorrect attempt)
 * and strict 60-second expiration.
 */
async function verifySubmittedOTP(phoneNumber, purpose, submittedOTP) {
  if (!submittedOTP || submittedOTP.toString().trim().length !== 6) {
    return {
      isValid: false,
      error: 'කරුණාකර ඉලක්කම් 6 කින් යුත් නිවැරදි OTP අංකය ඇතුළත් කරන්න (Please enter a valid 6-digit OTP).'
    };
  }

  const cleanOTP = submittedOTP.toString().trim();
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // Fetch the latest active unconsumed OTP for this phone and purpose
    const [records] = await connection.query(
      `SELECT id, otp_hash, expires_at, attempt_count, max_attempts, consumed_at 
       FROM otp_verifications 
       WHERE phone_number = ? AND purpose = ? AND consumed_at IS NULL
       ORDER BY id DESC LIMIT 1 FOR UPDATE`,
      [phoneNumber, purpose]
    );

    if (records.length === 0) {
      // Check if there was a recently consumed OTP for this phone & purpose to give precise security feedback
      const [latestHistory] = await connection.query(
        `SELECT attempt_count, max_attempts, consumed_at, expires_at 
         FROM otp_verifications 
         WHERE phone_number = ? AND purpose = ? 
         ORDER BY id DESC LIMIT 1`,
        [phoneNumber, purpose]
      );

      await connection.rollback();

      if (latestHistory.length > 0) {
        if (latestHistory[0].attempt_count >= latestHistory[0].max_attempts) {
          return {
            isValid: false,
            error: 'වැරදි OTP අංකයක් ඇතුළත් කළ බැවින් මෙම OTP එක අවලංගු වී ඇත. නැවත උත්සාහ කළ නොහැක. කරුණාකර Cooldown කාලයෙන් පසු නව OTP එකක් ලබාගන්න (Incorrect OTP was entered. This OTP has been invalidated after 1 attempt and cannot be retried. Please request a new OTP).'
          };
        }
        if (new Date() > new Date(latestHistory[0].expires_at)) {
          return {
            isValid: false,
            error: 'OTP එකෙහි වලංගු කාලය (තත්පර 60) ඉකුත් වී ඇත. කරුණාකර නව OTP එකක් ලබාගන්න (OTP has expired after 60 seconds. Please request a new OTP).'
          };
        }
      }

      return {
        isValid: false,
        error: 'වලංගු OTP එකක් හමු නොවීය. කරුණාකර නැවත නව OTP එකක් ලබාගන්න (No valid OTP found. Please request a new OTP).'
      };
    }

    const otpRecord = records[0];

    // Check expiration (Strict 60-second limit)
    const now = new Date();
    if (now > new Date(otpRecord.expires_at)) {
      // Mark as consumed/expired so it cannot be reused
      await connection.query(
        `UPDATE otp_verifications SET consumed_at = NOW() WHERE id = ?`,
        [otpRecord.id]
      );
      await connection.commit();
      return {
        isValid: false,
        error: 'OTP එකෙහි වලංගු කාලය (තත්පර 60) ඉකුත් වී ඇත. කරුණාකර නැවත නව OTP එකක් ලබාගන්න (OTP has expired after 60 seconds. Please request a new one).'
      };
    }

    // Check max attempts (Max 1 attempt allowed)
    if (otpRecord.attempt_count >= otpRecord.max_attempts) {
      await connection.query(
        `UPDATE otp_verifications SET consumed_at = NOW() WHERE id = ?`,
        [otpRecord.id]
      );
      await connection.commit();
      return {
        isValid: false,
        error: 'උත්සාහ කිරීමේ සීමාව (උත්සාහ 1) ඉක්මවා ඇත. මෙම OTP එක අවලංගු විය. කරුණාකර නව OTP එකක් ලබාගන්න (Maximum attempts exceeded. This OTP has been invalidated. Please request a new OTP).'
      };
    }

    // Verify hash with bcrypt
    const isMatch = await bcrypt.compare(cleanOTP, otpRecord.otp_hash);

    if (!isMatch) {
      // Single attempt rule: An incorrect OTP IMMEDIATELY invalidates this OTP!
      const updatedAttempts = otpRecord.attempt_count + 1;
      await connection.query(
        `UPDATE otp_verifications SET attempt_count = ?, consumed_at = NOW() WHERE id = ?`,
        [updatedAttempts, otpRecord.id]
      );
      await connection.commit();
      return {
        isValid: false,
        error: 'ඇතුළත් කළ OTP අංකය වැරදිය. මෙම OTP එක ක්ෂණිකව අවලංගු විය (Single-attempt). නැවත උත්සාහ කළ නොහැක. කරුණාකර තත්පර 60 ක Cooldown කාලයෙන් පසු නව OTP එකක් ලබාගන්න (Incorrect OTP. This OTP has been immediately invalidated and cannot be retried. Please request a new OTP after cooldown).'
      };
    }

    // Successful verification! Mark as consumed so it can NEVER be reused
    await connection.query(
      `UPDATE otp_verifications SET consumed_at = NOW() WHERE id = ?`,
      [otpRecord.id]
    );

    await connection.commit();

    return {
      isValid: true,
      error: null
    };
  } catch (err) {
    await connection.rollback();
    console.error('Error verifying OTP:', err);
    throw err;
  } finally {
    connection.release();
  }
}

module.exports = {
  createAndSendOTP,
  verifySubmittedOTP,
  OTP_COOLDOWN_SECONDS,
  OTP_EXPIRY_SECONDS,
  OTP_EXPIRY_MINUTES,
  OTP_MAX_ATTEMPTS
};
