const TELEGRAM_TOKEN = /\d{6,}:[\w-]{30,}/g;
const URL_CREDENTIALS = /(\w+:\/\/)[^\s/@]+@/g;
// 10 to 15 digits with usual separators. Also hides other long numbers, which is acceptable.
const PHONE = /(?<![\w-])\+?\d(?:[\s().-]{0,2}\d){9,14}(?![\w-])/g;

/** Last line of defence for texts we do not control, such as messages of library errors. */
export function maskSensitive(text: string): string {
  return text
    .replace(TELEGRAM_TOKEN, '[token]')
    .replace(URL_CREDENTIALS, '$1[credentials]@')
    .replace(PHONE, '[phone]');
}
