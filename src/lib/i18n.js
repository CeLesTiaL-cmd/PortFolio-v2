import { store } from './util.js';

const UI = {
  en: {
    nav_home: 'Home', nav_about: 'About', nav_skills: 'Skills', nav_projects: 'Projects',
    nav_education: 'Education', nav_achievements: 'Achievements', nav_contact: 'Contact', nav_notes: 'Notes',
    menu: 'Menu', menu_close: 'Close menu', menu_sections: 'Sections', menu_settings: 'Preferences',
    lang: 'Language', theme: 'Theme', theme_to_dark: 'Switch to dark theme', theme_to_light: 'Switch to light theme',
    admin: 'Admin', old_site: 'Old version', story_replay: 'Replay story', story_skip: 'Skip story', story_start: 'Start exploring',
    story_enter: 'Enter portfolio', story_scroll: 'Scroll', story_chapter: 'Chapter',
    skip_main: 'Skip to content',
    nb_book: 'Engineering notebook', nb_no: 'No.', nb_entry: 'Entry', nb_page: 'p.', fig: 'Fig.',
    idx_title: 'Index', idx_exp: 'experiments', idx_miles: 'milestones', idx_tools: 'tools', idx_notes: 'notes',
    mn_author: 'Fig. 0 — the author', mn_tools: 'the tools I reach for first', mn_log: 'dated entries, newest first',
    mn_form: 'I read every message', mn_notes: 'things I write down',
    notes_title: 'Notes', notes_sub: 'Short write-ups and things I learned.', note_back: 'Back to notes', note_min: 'min read', notes_empty: 'No notes yet.',
    shipped: 'Shipped', in_progress: 'In progress', read: 'Read',

    hero_cta_projects: 'View projects', hero_cta_contact: 'Get in touch', hero_available: 'Available for work',
    hero_selected: 'Selected work', hero_all: 'All projects', hero_based: 'Based in',
    about_title: 'About', about_sub: 'A little about me.', about_story: 'My story', about_interests: 'Interests',
    up_title: 'uptime', up_live: 'This portfolio has been live for', up_days: 'days', up_hours: 'hours', up_min: 'min', up_sec: 'sec',
    up_since: 'Started building {d} days ago.', up_dates: 'First created {a}. Deployed {b}.',
    skills_title: 'Skills', skills_sub: 'The languages, web stack and tools I work with.',
    projects_title: 'Projects', projects_sub: 'Products I have built and shipped.', also_built: 'Also built',
    status_live: 'Live', status_ongoing: 'Ongoing', status_completed: 'Completed', status_archived: 'Archived',
    live_link: 'Live link', repo: 'GitHub repo', details: 'Details', back: 'Back to projects',
    overview: 'Abstract', purpose: 'Objective', features: 'Results', tech: 'Apparatus (stack)',
    contribution: 'My part', screenshots: 'Screenshots', soon: 'Live link coming soon', prev: 'Previous', next: 'Next',
    edu_title: 'Education', edu_sub: 'Where I studied.', certificate: 'Certificate',
    ach_title: 'Achievements', ach_sub: 'Contests, events and milestones.',
    contact_title: 'Contact', contact_sub: 'Send me a message and I’ll get back to you.',
    f_name: 'Your name', f_email: 'Your email', f_message: 'Your message', f_send: 'Send message',
    f_sending: 'Sending…', f_ok: 'Sent. Thanks, I’ll reply soon.', f_err: 'Couldn’t send right now. Please try again a little later.',
    f_required: 'This field is required.', f_email_invalid: 'Please enter a valid email address.', f_short: 'Please write a little more.',
    find_me: 'Find me online', rights: 'All rights reserved',
    s_scene: 'Scene', s_progress: 'Story progress', s_at: 'Chapter {n} of {m}: {t}',
    s_also: 'Also', s_open: 'Open', s_visit: 'Visit live',
    loading: 'Loading…', empty: 'Nothing here yet.',
  },
  bn: {
    nav_home: 'হোম', nav_about: 'পরিচিতি', nav_skills: 'দক্ষতা', nav_projects: 'প্রজেক্ট',
    nav_education: 'শিক্ষা', nav_achievements: 'অর্জন', nav_contact: 'যোগাযোগ', nav_notes: 'নোট',
    menu: 'মেনু', menu_close: 'মেনু বন্ধ করুন', menu_sections: 'বিভাগ', menu_settings: 'পছন্দ',
    lang: 'ভাষা', theme: 'থিম', theme_to_dark: 'ডার্ক থিমে যান', theme_to_light: 'লাইট থিমে যান',
    admin: 'অ্যাডমিন', old_site: 'পুরনো ভার্সন', story_replay: 'গল্প আবার দেখুন', story_skip: 'গল্প এড়িয়ে যান', story_start: 'দেখা শুরু করুন',
    story_enter: 'পোর্টফোলিওতে যান', story_scroll: 'স্ক্রল', story_chapter: 'অধ্যায়',
    skip_main: 'মূল অংশে যান',
    nb_book: 'ইঞ্জিনিয়ারিং নোটবুক', nb_no: 'নং', nb_entry: 'এন্ট্রি', nb_page: 'পৃ.', fig: 'চিত্র',
    idx_title: 'সূচি', idx_exp: 'পরীক্ষা', idx_miles: 'মাইলফলক', idx_tools: 'টুল', idx_notes: 'নোট',
    mn_author: 'চিত্র ০ — লেখক', mn_tools: 'যেগুলো আগে হাতে নিই', mn_log: 'তারিখসহ এন্ট্রি, নতুনটা আগে',
    mn_form: 'প্রতিটা বার্তা আমি পড়ি', mn_notes: 'যা লিখে রাখি',
    notes_title: 'নোট', notes_sub: 'ছোট লেখা আর যা শিখেছি।', note_back: 'নোটে ফিরে যান', note_min: 'মিনিটের পাঠ', notes_empty: 'এখনো কোনো নোট নেই।',
    shipped: 'রিলিজ হয়েছে', in_progress: 'চলছে', read: 'পড়ুন',

    hero_cta_projects: 'প্রজেক্ট দেখুন', hero_cta_contact: 'যোগাযোগ করুন', hero_available: 'কাজের জন্য উপলব্ধ',
    hero_selected: 'বাছাই করা কাজ', hero_all: 'সব প্রজেক্ট', hero_based: 'অবস্থান',
    about_title: 'পরিচিতি', about_sub: 'আমার সম্পর্কে কিছু কথা।', about_story: 'আমার গল্প', about_interests: 'আগ্রহ',
    up_title: 'আপটাইম', up_live: 'এই পোর্টফোলিও লাইভ আছে', up_days: 'দিন', up_hours: 'ঘণ্টা', up_min: 'মিনিট', up_sec: 'সেকেন্ড',
    up_since: 'তৈরি শুরু হয়েছে {d} দিন আগে।', up_dates: 'প্রথম তৈরি {a}। ডেপ্লয় {b}।',
    skills_title: 'দক্ষতা', skills_sub: 'যে ভাষা, ওয়েব স্ট্যাক ও টুল নিয়ে কাজ করি।',
    projects_title: 'প্রজেক্ট', projects_sub: 'যে প্রোডাক্টগুলো বানিয়েছি ও রিলিজ করেছি।', also_built: 'আরও যা বানিয়েছি',
    status_live: 'লাইভ', status_ongoing: 'চলমান', status_completed: 'সম্পন্ন', status_archived: 'আর্কাইভ',
    live_link: 'লাইভ লিংক', repo: 'GitHub রিপো', details: 'বিস্তারিত', back: 'প্রজেক্টে ফিরে যান',
    overview: 'সারসংক্ষেপ', purpose: 'উদ্দেশ্য', features: 'ফলাফল', tech: 'ব্যবহৃত যন্ত্রপাতি (স্ট্যাক)',
    contribution: 'আমার অংশ', screenshots: 'স্ক্রিনশট', soon: 'লাইভ লিংক শিগগিরই আসছে', prev: 'আগেরটি', next: 'পরেরটি',
    edu_title: 'শিক্ষা', edu_sub: 'যেখানে পড়াশোনা করেছি।', certificate: 'সনদ',
    ach_title: 'অর্জন', ach_sub: 'প্রতিযোগিতা, ইভেন্ট ও মাইলফলক।',
    contact_title: 'যোগাযোগ', contact_sub: 'একটি বার্তা পাঠান, আমি উত্তর দেব।',
    f_name: 'আপনার নাম', f_email: 'আপনার ইমেইল', f_message: 'আপনার বার্তা', f_send: 'বার্তা পাঠান',
    f_sending: 'পাঠানো হচ্ছে…', f_ok: 'পাঠানো হয়েছে। ধন্যবাদ, শীঘ্রই উত্তর দেব।', f_err: 'এখন পাঠানো যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।',
    f_required: 'এই ঘরটি পূরণ করা আবশ্যক।', f_email_invalid: 'সঠিক ইমেইল ঠিকানা দিন।', f_short: 'আরেকটু বিস্তারিত লিখুন।',
    find_me: 'অনলাইনে আমাকে পাবেন', rights: 'সর্বস্বত্ব সংরক্ষিত',
    s_scene: 'দৃশ্য', s_progress: 'গল্পের অগ্রগতি', s_at: 'অধ্যায় {n}/{m}: {t}',
    s_also: 'আরও', s_open: 'খুলুন', s_visit: 'লাইভ দেখুন',
    loading: 'লোড হচ্ছে…', empty: 'এখানে এখনো কিছু নেই।',
  },
};

let lang = store.get('lang') === 'bn' ? 'bn' : 'en';
const subs = new Set();
document.documentElement.lang = lang;

export const getLang = () => lang;
export function setLang(l) {
  if (l !== 'en' && l !== 'bn') return;
  if (l === lang) return;
  lang = l;
  store.set('lang', l);
  document.documentElement.lang = l;
  subs.forEach((f) => f(l));
}
export const onLang = (f) => { subs.add(f); return () => subs.delete(f); };

export const t = (k, vars) => {
  let s = UI[lang][k] ?? UI.en[k] ?? k;
  if (vars) for (const [a, b] of Object.entries(vars)) s = s.replace(`{${a}}`, b);
  return s;
};
/** Pick the current language from a bilingual {en, bn} value (falls back to English). */
export const L = (o) => (o == null ? '' : typeof o === 'string' ? o : o[lang] || o.en || '');
/** Same for bilingual lists {en: [], bn: []}. */
export const LA = (o) => {
  if (!o) return [];
  if (Array.isArray(o)) return o;
  return o[lang]?.length ? o[lang] : o.en || [];
};
export const digits = (s) => (lang === 'bn' ? String(s).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]) : String(s));
export const locale = () => (lang === 'bn' ? 'bn-BD' : 'en-US');
