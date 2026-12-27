import { maskSensitive } from './mask-sensitive';

describe('maskSensitive', () => {
  it.each(['+79161234567', '89161234567', '+7 (916) 123-45-67', '7 916 123 45 67'])(
    'hides the phone %s',
    (phone) => {
      expect(maskSensitive(`Customer "${phone}" not found`)).toBe('Customer "[phone]" not found');
    },
  );

  it('hides Telegram tokens and URL credentials', () => {
    const token = `123456789:${'a'.repeat(35)}`;
    expect(maskSensitive(`https://api.telegram.org/bot${token}/sendMessage`)).not.toContain(token);
    expect(maskSensitive('postgresql://user:pass@localhost:5432/db')).toBe(
      'postgresql://[credentials]@localhost:5432/db',
    );
  });

  it('keeps stack traces and UUIDs readable', () => {
    const text = 'at run (/app/dist/main.js:120:15) 3f2b8c1e-1234-4321-8765-123456789012';
    expect(maskSensitive(text)).toBe(text);
  });
});
