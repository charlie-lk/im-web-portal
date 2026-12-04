/**
 * Sri Lankan Phone Number Normalization and Validation Service
 */

function normalizePhoneNumber(phoneInput) {
  if (!phoneInput || typeof phoneInput !== 'string') {
    return { isValid: false, normalized: null, error: 'Phone Number එකක් ඇතුළත් කරන්න (Please enter a phone number)' };
  }

  // Strip whitespaces, dashes, dots, brackets
  const cleaned = phoneInput.replace(/[\s\-\(\)\.]/g, '').trim();

  // Sri Lanka mobile format match:
  // Starts with 07XXXXXXXX (10 digits)
  // or +947XXXXXXXX (12 chars)
  // or 947XXXXXXXX (11 digits)
  const regex = /^(?:\+94|94|0)?(7[0-9]{8})$/;
  const match = cleaned.match(regex);

  if (!match) {
    return {
      isValid: false,
      normalized: null,
      error: 'කරුණාකර වලංගු ශ්රී ලාංකික Phone Number එකක් ඇතුළත් කරන්න (e.g. 07XXXXXXXX)'
    };
  }

  // Canonical normalized format: 07XXXXXXXX
  const canonical = '0' + match[1];

  return {
    isValid: true,
    normalized: canonical,
    international: '+94' + match[1],
    error: null
  };
}

module.exports = {
  normalizePhoneNumber
};
