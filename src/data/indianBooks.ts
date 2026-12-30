import type { BookRecord, WingId } from '../types/library.ts';

export interface SeedBook {
  id: number;
  title: string;
  author: string;
  category: string;
  wing: WingId;
  year?: string;
  language: 'en' | 'hi';
  wikisourcePage?: string;
}

/**
 * ENGLISH SHELF COLLECTION (placed exclusively on LEFT side x < 0 shelves in every wing)
 * Verified real Project Gutenberg public-domain editions.
 */
export const ENGLISH_BOOKS: SeedBook[] = [
  // Saraswati Mandap — English Fiction, Epics & Classics
  { id: 7164, title: 'Gitanjali (Song Offerings)', author: 'Rabindranath Tagore', category: 'English · Indian Classics', wing: 'rotunda', year: '1912', language: 'en' },
  { id: 7166, title: 'The Home and the World', author: 'Rabindranath Tagore', category: 'English · Indian Classics', wing: 'rotunda', year: '1916', language: 'en' },
  { id: 6523, title: 'The Post Office', author: 'Rabindranath Tagore', category: 'English · Drama', wing: 'rotunda', year: '1912', language: 'en' },
  { id: 2502, title: 'Chitra', author: 'Rabindranath Tagore', category: 'English · Drama', wing: 'rotunda', year: '1913', language: 'en' },
  { id: 24869, title: 'The Ramayana of Valmiki', author: 'Valmiki', category: 'English · Epics', wing: 'rotunda', year: 'Ancient', language: 'en' },
  { id: 15474, title: 'The Mahabharata (Adi Parva)', author: 'Vyasa (tr. K. M. Ganguli)', category: 'English · Epics', wing: 'rotunda', year: 'Ancient', language: 'en' },
  { id: 16659, title: 'Shakuntala', author: 'Kalidasa', category: 'English · Drama', wing: 'rotunda', year: 'c. 4th c.', language: 'en' },
  { id: 19956, title: 'The Panchatantra', author: 'Vishnu Sharma', category: 'English · Fables', wing: 'rotunda', year: 'Ancient', language: 'en' },
  { id: 236, title: 'The Jungle Book', author: 'Rudyard Kipling', category: 'English · Fables', wing: 'rotunda', year: '1894', language: 'en' },
  { id: 2226, title: 'Kim', author: 'Rudyard Kipling', category: 'English · Fiction', wing: 'rotunda', year: '1901', language: 'en' },
  { id: 1342, title: 'Pride and Prejudice', author: 'Jane Austen', category: 'English · Fiction', wing: 'rotunda', year: '1813', language: 'en' },
  { id: 2701, title: 'Moby-Dick; or, The Whale', author: 'Herman Melville', category: 'English · Adventure', wing: 'rotunda', year: '1851', language: 'en' },
  { id: 84, title: 'Frankenstein', author: 'Mary Shelley', category: 'English · Mystery', wing: 'rotunda', year: '1818', language: 'en' },
  { id: 1661, title: 'Adventures of Sherlock Holmes', author: 'Arthur Conan Doyle', category: 'English · Mystery', wing: 'rotunda', year: '1892', language: 'en' },
  { id: 345, title: 'Dracula', author: 'Bram Stoker', category: 'English · Mystery', wing: 'rotunda', year: '1897', language: 'en' },
  { id: 174, title: 'The Picture of Dorian Gray', author: 'Oscar Wilde', category: 'English · Fiction', wing: 'rotunda', year: '1890', language: 'en' },
  { id: 11, title: "Alice's Adventures in Wonderland", author: 'Lewis Carroll', category: 'English · Fables', wing: 'rotunda', year: '1865', language: 'en' },
  { id: 98, title: 'A Tale of Two Cities', author: 'Charles Dickens', category: 'English · Fiction', wing: 'rotunda', year: '1859', language: 'en' },
  { id: 1400, title: 'Great Expectations', author: 'Charles Dickens', category: 'English · Fiction', wing: 'rotunda', year: '1861', language: 'en' },
  { id: 1184, title: 'The Count of Monte Cristo', author: 'Alexandre Dumas', category: 'English · Adventure', wing: 'rotunda', year: '1844', language: 'en' },
  { id: 1260, title: 'Jane Eyre', author: 'Charlotte Brontë', category: 'English · Fiction', wing: 'rotunda', year: '1847', language: 'en' },
  { id: 35, title: 'The Time Machine', author: 'H. G. Wells', category: 'English · Sci-Fi', wing: 'rotunda', year: '1895', language: 'en' },
  { id: 36, title: 'The War of the Worlds', author: 'H. G. Wells', category: 'English · Sci-Fi', wing: 'rotunda', year: '1898', language: 'en' },
  { id: 1513, title: 'Romeo and Juliet', author: 'William Shakespeare', category: 'English · Drama', wing: 'rotunda', year: '1597', language: 'en' },
  { id: 1524, title: 'Hamlet', author: 'William Shakespeare', category: 'English · Drama', wing: 'rotunda', year: '1603', language: 'en' },

  // Nalanda Kaksha — English Philosophy, Science & History
  { id: 2388, title: 'The Bhagavad Gita', author: 'Vyasa (tr. Edwin Arnold)', category: 'English · Philosophy', wing: 'obsidian', year: 'Ancient', language: 'en' },
  { id: 3283, title: 'The Upanishads (Part I)', author: 'Max Müller (tr.)', category: 'English · Philosophy', wing: 'obsidian', year: 'Ancient', language: 'en' },
  { id: 13269, title: 'Raja Yoga', author: 'Swami Vivekananda', category: 'English · Yoga', wing: 'obsidian', year: '1896', language: 'en' },
  { id: 13847, title: 'Karma Yoga', author: 'Swami Vivekananda', category: 'English · Yoga', wing: 'obsidian', year: '1896', language: 'en' },
  { id: 2017, title: 'The Dhammapada', author: 'Gautama Buddha', category: 'English · Philosophy', wing: 'obsidian', year: 'Ancient', language: 'en' },
  { id: 7168, title: 'Sadhana: Realisation of Life', author: 'Rabindranath Tagore', category: 'English · Philosophy', wing: 'obsidian', year: '1913', language: 'en' },
  { id: 1497, title: 'The Republic', author: 'Plato', category: 'English · Philosophy', wing: 'obsidian', year: 'c. 375 BC', language: 'en' },
  { id: 2680, title: 'Meditations', author: 'Marcus Aurelius', category: 'English · Philosophy', wing: 'obsidian', year: '180 AD', language: 'en' },
  { id: 1228, title: 'On the Origin of Species', author: 'Charles Darwin', category: 'English · Science', wing: 'obsidian', year: '1859', language: 'en' },
  { id: 5001, title: 'Relativity: Special & General', author: 'Albert Einstein', category: 'English · Science', wing: 'obsidian', year: '1916', language: 'en' },
  { id: 28233, title: 'Principia Mathematica', author: 'Isaac Newton', category: 'English · Science', wing: 'obsidian', year: '1687', language: 'en' },
  { id: 21076, title: 'Elements of Euclid', author: 'Euclid', category: 'English · Mathematics', wing: 'obsidian', year: 'c. 300 BC', language: 'en' },
  { id: 3300, title: 'The Wealth of Nations', author: 'Adam Smith', category: 'English · Economics', wing: 'obsidian', year: '1776', language: 'en' },
  { id: 1232, title: 'The Prince', author: 'Niccolò Machiavelli', category: 'English · Polity', wing: 'obsidian', year: '1532', language: 'en' },
  { id: 132, title: 'The Art of War', author: 'Sun Tzu', category: 'English · History', wing: 'obsidian', year: 'c. 500 BC', language: 'en' },
  { id: 205, title: 'Walden', author: 'Henry David Thoreau', category: 'English · Nature', wing: 'obsidian', year: '1854', language: 'en' },

  // Vriksha Vatika — English Poetry, Folklore & Travel
  { id: 7167, title: 'Fruit-Gathering', author: 'Rabindranath Tagore', category: 'English · Poetry', wing: 'conservatory', year: '1916', language: 'en' },
  { id: 6686, title: 'The Gardener', author: 'Rabindranath Tagore', category: 'English · Poetry', wing: 'conservatory', year: '1913', language: 'en' },
  { id: 7169, title: 'Stray Birds', author: 'Rabindranath Tagore', category: 'English · Poetry', wing: 'conservatory', year: '1916', language: 'en' },
  { id: 19337, title: 'Songs of Kabir', author: 'Kabir (tr. Tagore)', category: 'English · Mystic', wing: 'conservatory', year: '15th c.', language: 'en' },
  { id: 21621, title: 'The Bird of Time', author: 'Sarojini Naidu', category: 'English · Poetry', wing: 'conservatory', year: '1912', language: 'en' },
  { id: 1727, title: 'The Odyssey', author: 'Homer', category: 'English · Epics', wing: 'conservatory', year: 'c. 8th c. BC', language: 'en' },
  { id: 6130, title: 'The Iliad', author: 'Homer', category: 'English · Epics', wing: 'conservatory', year: 'c. 8th c. BC', language: 'en' },
  { id: 1322, title: 'Leaves of Grass', author: 'Walt Whitman', category: 'English · Poetry', wing: 'conservatory', year: '1855', language: 'en' },
  { id: 8800, title: 'The Divine Comedy', author: 'Dante Alighieri', category: 'English · Epics', wing: 'conservatory', year: '1320', language: 'en' },
  { id: 10007, title: 'Around the World in 80 Days', author: 'Jules Verne', category: 'English · Travel', wing: 'conservatory', year: '1872', language: 'en' },
  { id: 164, title: '20,000 Leagues Under the Sea', author: 'Jules Verne', category: 'English · Travel', wing: 'conservatory', year: '1870', language: 'en' },
  { id: 28162, title: 'Indian Fairy Tales', author: 'Joseph Jacobs', category: 'English · Folklore', wing: 'conservatory', year: '1892', language: 'en' },
];

/**
 * HINDI SHELF COLLECTION (placed exclusively on RIGHT side x > 0 shelves in every wing)
 * Real public-domain Devanagari full texts loaded live from hi.wikisource.org!
 */
export const HINDI_BOOKS: SeedBook[] = [
  // Saraswati Mandap — हिन्दी कहानियाँ एवं उपन्यास
  { id: 900101, title: 'ईदगाह', author: 'मुंशी प्रेमचंद', category: 'हिन्दी · कहानियाँ', wing: 'rotunda', year: '1933', language: 'hi', wikisourcePage: 'मानसरोवर १/ईदगाह' },
  { id: 900102, title: 'दो बैलों की कथा', author: 'मुंशी प्रेमचंद', category: 'हिन्दी · कहानियाँ', wing: 'rotunda', year: '1931', language: 'hi', wikisourcePage: 'दो बैलों की कथा' },
  { id: 900103, title: 'सद्गति', author: 'मुंशी प्रेमचंद', category: 'हिन्दी · कहानियाँ', wing: 'rotunda', year: '1931', language: 'hi', wikisourcePage: 'सद्गति' },
  { id: 900104, title: 'अलग्योझा', author: 'मुंशी प्रेमचंद', category: 'हिन्दी · कहानियाँ', wing: 'rotunda', year: '1929', language: 'hi', wikisourcePage: 'मानसरोवर १/अलग्योझा' },
  { id: 900105, title: 'माँ', author: 'मुंशी प्रेमचंद', category: 'हिन्दी · कहानियाँ', wing: 'rotunda', year: '1929', language: 'hi', wikisourcePage: 'मानसरोवर १/माँ' },
  { id: 900106, title: 'नशा', author: 'मुंशी प्रेमचंद', category: 'हिन्दी · कहानियाँ', wing: 'rotunda', year: '1934', language: 'hi', wikisourcePage: 'मानसरोवर १/नशा' },
  { id: 900107, title: 'बूढ़ी काकी', author: 'मुंशी प्रेमचंद', category: 'हिन्दी · कहानियाँ', wing: 'rotunda', year: '1921', language: 'hi', wikisourcePage: 'मानसरोवर ८/बूढ़ी काकी' },
  { id: 900108, title: 'पूस की रात', author: 'मुंशी प्रेमचंद', category: 'हिन्दी · कहानियाँ', wing: 'rotunda', year: '1930', language: 'hi', wikisourcePage: 'मानसरोवर १/पूस की रात' },
  { id: 900109, title: 'ठाकुर का कुआँ', author: 'मुंशी प्रेमचंद', category: 'हिन्दी · कहानियाँ', wing: 'rotunda', year: '1932', language: 'hi', wikisourcePage: 'मानसरोवर १/ठाकुर का कुआँ' },
  { id: 900110, title: 'नमक का दारोगा', author: 'मुंशी प्रेमचंद', category: 'हिन्दी · कहानियाँ', wing: 'rotunda', year: '1914', language: 'hi', wikisourcePage: 'मानसरोवर ८/नमक का दारोगा' },
  { id: 900111, title: 'बड़े घर की बेटी', author: 'मुंशी प्रेमचंद', category: 'हिन्दी · कहानियाँ', wing: 'rotunda', year: '1910', language: 'hi', wikisourcePage: 'मानसरोवर ७/बड़े घर की बेटी' },
  { id: 900112, title: 'पंच परमेश्वर', author: 'मुंशी प्रेमचंद', category: 'हिन्दी · कहानियाँ', wing: 'rotunda', year: '1916', language: 'hi', wikisourcePage: 'मानसरोवर ७/पंच परमेश्वर' },
  { id: 900113, title: 'बड़े भाई साहब', author: 'मुंशी प्रेमचंद', category: 'हिन्दी · कहानियाँ', wing: 'rotunda', year: '1934', language: 'hi', wikisourcePage: 'मानसरोवर १/बड़े भाई साहब' },
  { id: 900114, title: 'कफ़न', author: 'मुंशी प्रेमचंद', category: 'हिन्दी · कहानियाँ', wing: 'rotunda', year: '1936', language: 'hi', wikisourcePage: 'कफ़न' },
  { id: 900115, title: 'गोदान', author: 'मुंशी प्रेमचंद', category: 'हिन्दी · उपन्यास', wing: 'rotunda', year: '1936', language: 'hi', wikisourcePage: 'गोदान' },
  { id: 900116, title: 'गबन', author: 'मुंशी प्रेमचंद', category: 'हिन्दी · उपन्यास', wing: 'rotunda', year: '1931', language: 'hi', wikisourcePage: 'गबन' },
  { id: 900117, title: 'निर्मला', author: 'मुंशी प्रेमचंद', category: 'हिन्दी · उपन्यास', wing: 'rotunda', year: '1927', language: 'hi', wikisourcePage: 'निर्मला' },
  { id: 900118, title: 'काबुलीवाला', author: 'रवींद्रनाथ टैगोर', category: 'हिन्दी · कहानियाँ', wing: 'rotunda', year: '1892', language: 'hi', wikisourcePage: 'काबुलीवाला' },
  { id: 900119, title: 'चंद्रकांता', author: 'देवकीनंदन खत्री', category: 'हिन्दी · उपन्यास', wing: 'rotunda', year: '1888', language: 'hi', wikisourcePage: 'चन्द्रकान्ता' },
  { id: 900120, title: 'गुल्ली-डंडा', author: 'मुंशी प्रेमचंद', category: 'हिन्दी · कहानियाँ', wing: 'rotunda', year: '1929', language: 'hi', wikisourcePage: 'मानसरोवर १/गुल्ली-डंडा' },

  // Nalanda Kaksha — हिन्दी दर्शन, वेद, गीता एवं इतिहास
  { id: 900201, title: 'श्रीमद्भगवद्गीता', author: 'महर्षि वेदव्यास', category: 'हिन्दी · दर्शन व गीता', wing: 'obsidian', year: 'प्राचीन', language: 'hi', wikisourcePage: 'भगवद्गीता' },
  { id: 900202, title: 'रामचरितमानस', author: 'गोस्वामी तुलसीदास', category: 'हिन्दी · महाकाव्य', wing: 'obsidian', year: '1574', language: 'hi', wikisourcePage: 'रामचरितमानस' },
  { id: 900203, title: 'चाणक्य नीति', author: 'आचार्य चाणक्य', category: 'हिन्दी · नीतिशास्त्र', wing: 'obsidian', year: 'प्राचीन', language: 'hi', wikisourcePage: 'चाणक्य नीति' },
  { id: 900204, title: 'विदुर नीति', author: 'महात्मा विदुर', category: 'हिन्दी · नीतिशास्त्र', wing: 'obsidian', year: 'प्राचीन', language: 'hi', wikisourcePage: 'विदुर नीति' },
  { id: 900205, title: 'पंचतंत्र', author: 'विष्णु शर्मा', category: 'हिन्दी · नीति कथाएँ', wing: 'obsidian', year: 'प्राचीन', language: 'hi', wikisourcePage: 'पंचतंत्र' },
  { id: 900206, title: 'मनुस्मृति (परिचय)', author: 'प्राचीन ग्रंथ', category: 'हिन्दी · दर्शन', wing: 'obsidian', year: 'प्राचीन', language: 'hi', wikisourcePage: 'मनुस्मृति' },
  { id: 900207, title: 'सत्यार्थ प्रकाश', author: 'स्वामी दयानंद सरस्वती', category: 'हिन्दी · दर्शन', wing: 'obsidian', year: '1875', language: 'hi', wikisourcePage: 'सत्यार्थ प्रकाश' },
  { id: 900208, title: 'हितोपदेश', author: 'नारायण पंडित', category: 'हिन्दी · नीति कथाएँ', wing: 'obsidian', year: 'प्राचीन', language: 'hi', wikisourcePage: 'हितोपदेश' },
  { id: 900209, title: 'अर्थशास्त्र (परिचय)', author: 'कौटिल्य', category: 'हिन्दी · राजनीति', wing: 'obsidian', year: 'प्राचीन', language: 'hi', wikisourcePage: 'कौटिल्य का अर्थशास्त्र' },
  { id: 900210, title: 'भारत की खोज (संस्कृति)', author: 'आधुनिक निबंध', category: 'हिन्दी · इतिहास', wing: 'obsidian', year: '1946', language: 'hi', wikisourcePage: 'भारत का इतिहास' },

  // Vriksha Vatika — हिन्दी काव्य, भक्ति व दोहे
  { id: 900301, title: 'कबीर के दोहे', author: 'संत कबीरदास', category: 'हिन्दी · भक्ति काव्य', wing: 'conservatory', year: '15वीं सदी', language: 'hi', wikisourcePage: 'कबीर के दोहे' },
  { id: 900302, title: 'रहीम के दोहे', author: 'अब्दुर्रहीम ख़ानख़ाना', category: 'हिन्दी · दोहा संग्रह', wing: 'conservatory', year: '16वीं सदी', language: 'hi', wikisourcePage: 'रहीम के दोहे' },
  { id: 900303, title: 'बिहारी सतसई', author: 'महाकवि बिहारी', category: 'हिन्दी · काव्य', wing: 'conservatory', year: '1662', language: 'hi', wikisourcePage: 'बिहारी सतसई' },
  { id: 900304, title: 'कामायनी', author: 'जयशंकर प्रसाद', category: 'हिन्दी · महाकाव्य', wing: 'conservatory', year: '1936', language: 'hi', wikisourcePage: 'कामायनी' },
  { id: 900305, title: 'साकेत', author: 'मैथिलीशरण गुप्त', category: 'हिन्दी · महाकाव्य', wing: 'conservatory', year: '1931', language: 'hi', wikisourcePage: 'साकेत' },
  { id: 900306, title: 'भारत-भारती', author: 'मैथिलीशरण गुप्त', category: 'हिन्दी · काव्य', wing: 'conservatory', year: '1912', language: 'hi', wikisourcePage: 'भारत-भारती' },
  { id: 900307, title: 'हनुमान चालीसा', author: 'गोस्वामी तुलसीदास', category: 'हिन्दी · भक्ति काव्य', wing: 'conservatory', year: '16वीं सदी', language: 'hi', wikisourcePage: 'हनुमान चालीसा' },
  { id: 900308, title: 'मीराबाई के पद', author: 'संत मीराबाई', category: 'हिन्दी · भक्ति काव्य', wing: 'conservatory', year: '16वीं सदी', language: 'hi', wikisourcePage: 'मीराबाई के पद' },
  { id: 900309, title: 'सूरसागर (पद)', author: 'सूरदास', category: 'हिन्दी · भक्ति काव्य', wing: 'conservatory', year: '16वीं सदी', language: 'hi', wikisourcePage: 'सूरदास के पद' },
  { id: 900310, title: 'गीतांजलि (हिन्दी)', author: 'रवींद्रनाथ टैगोर', category: 'हिन्दी · काव्य', wing: 'conservatory', year: '1912', language: 'hi', wikisourcePage: 'गीतांजलि' },
  { id: 900311, title: 'मधुशाला', author: 'हरिवंश राय बच्चन', category: 'हिन्दी · काव्य', wing: 'conservatory', year: '1935', language: 'hi', wikisourcePage: 'मधुशाला' },
  { id: 900312, title: 'आँसू', author: 'जयशंकर प्रसाद', category: 'हिन्दी · काव्य', wing: 'conservatory', year: '1925', language: 'hi', wikisourcePage: 'आँसू' },
];

export const INDIAN_AND_WORLD_BOOKS: SeedBook[] = [...ENGLISH_BOOKS, ...HINDI_BOOKS];

export function toBookRecord(seed: SeedBook): BookRecord {
  return {
    id: seed.id,
    title: seed.title,
    authors: [{ name: seed.author, birthYear: null, deathYear: null }],
    subjects: [seed.category],
    bookshelves: [seed.category],
    languages: [seed.language],
    downloadCount: 0,
    coverUrl:
      seed.language === 'en'
        ? `https://www.gutenberg.org/cache/epub/${seed.id}/pg${seed.id}.cover.medium.jpg`
        : null,
    textUrl:
      seed.language === 'en'
        ? `https://www.gutenberg.org/cache/epub/${seed.id}/pg${seed.id}.txt`
        : null,
    gutenbergUrl:
      seed.language === 'hi' && seed.wikisourcePage
        ? `https://hi.wikisource.org/wiki/${encodeURIComponent(seed.wikisourcePage)}`
        : `https://www.gutenberg.org/ebooks/${seed.id}`,
    category: seed.category,
    language: seed.language,
    wikisourcePage: seed.wikisourcePage,
  };
}

export function getBooksForWingAndLang(wing: WingId, language: 'en' | 'hi'): SeedBook[] {
  const pool = language === 'hi' ? HINDI_BOOKS : ENGLISH_BOOKS;
  const exact = pool.filter((b) => b.wing === wing);
  return exact.length > 0 ? exact : pool;
}

export function getBooksForWing(wing: WingId): SeedBook[] {
  return INDIAN_AND_WORLD_BOOKS.filter((b) => b.wing === wing);
}
