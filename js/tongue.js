/** Which braille language fits what the visitor wrote. A model that hears "Almaty" may answer in Kazakh; the visitor's own
    words decide instead. A language that the visitor names wins. said: all messages of the visitor, asked: the model's choice. */
export function tongue(said, asked = 'en') {
  const last = said.at(-1); if (!last || said.some(t => /kazakh|russian|english|қазақ|казах|русск|орыс|ағылшын|англ/i.test(t))) return asked;
  if (/[әіңғүұқөһ]/i.test(last)) return 'kk'; if (/[а-яё]/i.test(last)) return asked === 'en' ? 'ru' : asked; return 'en';
}
export const TONGUES = { en: 'English', ru: 'Russian', kk: 'Kazakh' };
