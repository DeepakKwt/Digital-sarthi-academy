import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatWhatsAppBookingMessage,
  isValidIndianPhone,
  normalizeIndianPhone,
  sanitizeText,
  validateBookingInput,
} from './bookingValidation.ts';

test('normalizeIndianPhone strips +91 and leading 0 prefixes', () => {
  assert.equal(normalizeIndianPhone('+91 93344-58175'), '9334458175');
  assert.equal(normalizeIndianPhone('09876543210'), '9876543210');
  assert.equal(normalizeIndianPhone('9876543210'), '9876543210');
});

test('isValidIndianPhone rejects short or invalid starting digits', () => {
  assert.equal(isValidIndianPhone('9876543210'), true);
  assert.equal(isValidIndianPhone('6123456789'), true);
  assert.equal(isValidIndianPhone('5123456789'), false);
  assert.equal(isValidIndianPhone('98765'), false);
});

test('sanitizeText strips control characters and trims', () => {
  assert.equal(sanitizeText('  Rahul\u0000  Kumar\n\t '), 'Rahul Kumar');
});

test('validateBookingInput accepts valid booking and rejects forged course/batch', () => {
  const valid = validateBookingInput({
    name: '  रवि महतो ',
    phone: '+91 9876543210',
    village: 'पोटमदगा',
    course: 'DCA (₹3,500)',
    batch: 'सुबह: 10:00 AM – 11:30 AM',
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.data.name, 'रवि महतो');
    assert.equal(valid.data.phone, '9876543210');
  }

  const invalidCourse = validateBookingInput({
    name: 'रवि महतो',
    phone: '9876543210',
    village: 'पोटमदगा',
    course: 'Forged Free Course',
    batch: 'सुबह: 10:00 AM – 11:30 AM',
  });
  assert.equal(invalidCourse.ok, false);

  const invalidPhone = validateBookingInput({
    name: 'रवि महतो',
    phone: '12345',
    village: 'पोटमदगा',
    course: 'DCA (₹3,500)',
    batch: 'सुबह: 10:00 AM – 11:30 AM',
  });
  assert.equal(invalidPhone.ok, false);
});

test('formatWhatsAppBookingMessage includes referenceId when provided', () => {
  const msg = formatWhatsAppBookingMessage({
    name: 'सूरज कुमार',
    phone: '9876543210',
    village: 'दुलमी',
    course: 'AI Skills (₹2,000)',
    batch: 'शाम: 3:30 PM – 5:00 PM',
    referenceId: 'DSA-2026-1001',
  });
  assert.match(msg, /DSA-2026-1001/);
  assert.match(msg, /सूरज कुमार/);
});
