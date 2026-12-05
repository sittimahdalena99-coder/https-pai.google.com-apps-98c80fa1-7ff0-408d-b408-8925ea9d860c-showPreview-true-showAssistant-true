import type { MaterialItem, PracticeItem, QuizQuestion } from '../types/pai';

export const STEP_NAMES = [
  'Presensi',
  'Materi',
  'Evaluasi Awal',
  'Refleksi',
  'Praktik',
  'Evaluasi Akhir',
  'Hasil',
] as const;

export const LEARNING_OBJECTIVES = [
  'Menyebutkan 6 rukun iman secara berurutan dan maknanya.',
  'Menyebutkan 5 rukun Islam beserta pengamalan pokoknya.',
  'Mengaitkan perilaku sehari-hari dengan rukun yang sesuai.',
] as const;

export const RUKUN_LIST = [
  'Iman kepada Allah',
  'Iman kepada malaikat',
  'Iman kepada kitab Allah',
  'Iman kepada rasul',
  'Iman kepada hari akhir',
  'Iman kepada qada dan qadar',
  'Syahadat',
  'Salat',
  'Zakat',
  'Puasa Ramadan',
  'Haji',
] as const;

export const RUKUN_IMAN_ITEMS: MaterialItem[] = [
  {
    title: 'Iman kepada Allah',
    description: 'Meyakini Allah Maha Esa, tidak ada sekutu bagi-Nya.',
  },
  {
    title: 'Iman kepada malaikat',
    description: 'Meyakini malaikat makhluk Allah yang taat, misalnya Jibril pembawa wahyu.',
  },
  {
    title: 'Iman kepada kitab Allah',
    description:
      'Meyakini Taurat, Zabur, Injil, dan Al-Qur’an sebagai kitab Allah; Al-Qur’an menjadi pedoman umat Islam.',
  },
  {
    title: 'Iman kepada rasul',
    description: 'Meyakini para rasul sebagai utusan Allah dan meneladani akhlak mereka.',
  },
  {
    title: 'Iman kepada hari akhir',
    description: 'Meyakini adanya kiamat dan kehidupan akhirat, sehingga terdorong berbuat baik.',
  },
  {
    title: 'Iman kepada qada dan qadar',
    description: 'Meyakini ketentuan Allah, disertai ikhtiar, sabar, dan tawakal.',
  },
];

export const RUKUN_ISLAM_ITEMS: MaterialItem[] = [
  {
    title: 'Syahadat',
    description: 'Bersaksi bahwa tidak ada tuhan selain Allah dan Nabi Muhammad saw utusan Allah.',
    arabic: 'أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللّٰهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللّٰهِ',
  },
  {
    title: 'Salat',
    description: 'Mendirikan salat lima waktu sehari semalam.',
  },
  {
    title: 'Zakat',
    description: 'Menunaikan zakat kepada yang berhak menerimanya.',
  },
  {
    title: 'Puasa Ramadan',
    description:
      'Berpuasa di bulan Ramadan, menahan diri dari makan, minum, dan hal yang membatalkan sejak fajar hingga magrib.',
  },
  {
    title: 'Haji',
    description: 'Berhaji ke Baitullah bagi yang mampu.',
  },
];

export const EVALUASI_AWAL_QUESTIONS: QuizQuestion[] = [
  {
    prompt: 'Berapa jumlah rukun iman?',
    options: ['4', '5', '6', '7'],
    correctIndex: 2,
    indicator: 'iman',
  },
  {
    prompt: 'Rukun Islam yang pertama adalah…',
    options: ['Salat', 'Syahadat', 'Zakat', 'Puasa'],
    correctIndex: 1,
    indicator: 'islam',
  },
  {
    prompt: 'Zakat adalah rukun Islam yang ke…',
    options: ['2', '3', '4', '5'],
    correctIndex: 1,
    indicator: 'islam',
  },
  {
    prompt: 'Beriman kepada malaikat termasuk…',
    options: ['Rukun iman', 'Rukun Islam', 'Syarat wudu', 'Sunah salat'],
    correctIndex: 0,
    indicator: 'iman',
  },
];

export const EVALUASI_AKHIR_QUESTIONS: QuizQuestion[] = [
  {
    prompt: 'Meyakini adanya kiamat dan kehidupan akhirat termasuk iman kepada…',
    options: ['Kitab Allah', 'Hari akhir', 'Rasul', 'Malaikat'],
    correctIndex: 1,
    indicator: 'iman',
  },
  {
    prompt: 'Puasa Ramadan adalah rukun Islam yang ke…',
    options: ['2', '3', '4', '5'],
    correctIndex: 2,
    indicator: 'islam',
  },
  {
    prompt: 'Haji diwajibkan bagi orang yang…',
    options: ['Berusia tua', 'Mampu', 'Tinggal di Makkah', 'Sudah berzakat'],
    correctIndex: 1,
    indicator: 'islam',
  },
  {
    prompt: 'Kitab Injil diturunkan kepada…',
    options: ['Nabi Musa as', 'Nabi Daud as', 'Nabi Isa as', 'Nabi Muhammad saw'],
    correctIndex: 2,
    indicator: 'iman',
  },
  {
    prompt: 'Meyakini bahwa segala sesuatu atas ketentuan Allah disertai ikhtiar disebut iman kepada…',
    options: ['Qada dan qadar', 'Malaikat', 'Kitab', 'Rasul'],
    correctIndex: 0,
    indicator: 'iman',
  },
  {
    prompt: 'Salat lima waktu adalah rukun Islam yang ke…',
    options: ['1', '2', '3', '4'],
    correctIndex: 1,
    indicator: 'islam',
  },
];

export const PRAKTIK_ITEMS: PracticeItem[] = [
  { statement: 'Meyakini Allah satu dan tidak ada sekutu bagi-Nya', rukunIndex: 0 },
  { statement: 'Meyakini Jibril sebagai pembawa wahyu', rukunIndex: 1 },
  { statement: 'Membaca dan mengamalkan Al-Qur’an sebagai pedoman', rukunIndex: 2 },
  { statement: 'Meneladani akhlak Nabi Muhammad saw', rukunIndex: 3 },
  { statement: 'Berbuat baik karena yakin amal akan diperhitungkan', rukunIndex: 4 },
  { statement: 'Bersabar dan berusaha karena yakin ketentuan Allah adalah yang terbaik', rukunIndex: 5 },
  { statement: 'Mengucapkan dua kalimat syahadat', rukunIndex: 6 },
  { statement: 'Mendirikan salat lima waktu', rukunIndex: 7 },
  { statement: 'Memberikan harta tertentu kepada yang berhak', rukunIndex: 8 },
  { statement: 'Menahan makan dan minum dari fajar hingga magrib', rukunIndex: 9 },
  { statement: 'Pergi ke Baitullah bagi yang mampu', rukunIndex: 10 },
];
