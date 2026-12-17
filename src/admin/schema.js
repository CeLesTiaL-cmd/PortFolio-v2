/** Declarative description of every editable entity. The dashboard UI is generated from this. */
const BI = (k, label, o = {}) => ({ k, label, type: 'bitext', ...o });
const ICONS = ['github', 'linkedin', 'facebook', 'codeforces', 'leetcode', 'codechef', 'c', 'cplusplus', 'openjdk', 'python', 'javascript', 'react', 'nodedotjs', 'express', 'nextdotjs', 'html5', 'css3', 'mongodb', 'mysql', 'supabase', 'firebase', 'vercel', 'git', 'ms-word', 'ms-excel', 'ms-powerpoint'];

export const ENTITIES = {
  projects: {
    table: 'projects', title: 'Projects', single: 'project', order: 'sort_order', publishKey: 'published', gallery: true,
    label: (r) => r.name, sub: (r) => `${r.kind === 'other' ? 'Also built' : 'Featured'} · ${r.status}`,
    defaults: { kind: 'main', status: 'live', published: false, featured: true, tech: [] },
    fields: [
      { k: 'name', label: 'Name', type: 'text', req: true },
      { k: 'slug', label: 'URL slug (a-z, 0-9, -)', type: 'slug', req: true },
      { k: 'kind', label: 'Type', type: 'select', options: [['main', 'Main project (story + gallery)'], ['other', 'Also built (small list)']] },
      { k: 'status', label: 'Status', type: 'select', options: [['live', 'Live'], ['ongoing', 'Ongoing'], ['completed', 'Completed'], ['archived', 'Archived']] },
      BI('summary', 'Short description', { req: true }),
      { k: 'description', label: 'Overview', type: 'bitextarea' },
      { k: 'purpose', label: 'Problem / purpose', type: 'bitextarea' },
      { k: 'highlights', label: 'Features / highlights (one per line)', type: 'bilist' },
      { k: 'contribution', label: 'My contribution', type: 'bitextarea' },
      { k: 'tech', label: 'Technologies (comma separated)', type: 'tags' },
      { k: 'live_url', label: 'Live link', type: 'url' },
      { k: 'github_url', label: 'GitHub link', type: 'url' },
      { k: 'cover', label: 'Cover image', type: 'image', folder: 'projects' },
      { k: 'featured', label: 'Featured', type: 'bool' },
      { k: 'published', label: 'Published (visible on the website)', type: 'bool' },
    ],
  },
  skill_categories: {
    table: 'skill_categories', title: 'Skill categories', single: 'category', order: 'sort_order', publishKey: 'published',
    label: (r) => (r.name?.en || r.key), sub: (r) => r.key, defaults: { published: true },
    fields: [
      { k: 'key', label: 'Key (a-z, -)', type: 'slug', req: true },
      BI('name', 'Name', { req: true }),
      { k: 'published', label: 'Published', type: 'bool' },
    ],
  },
  skills: {
    table: 'skills', title: 'Skills', single: 'skill', order: 'sort_order', publishKey: 'published',
    label: (r) => r.name, sub: (r, ctx) => ctx.catName(r.category_id), defaults: { published: true },
    fields: [
      { k: 'name', label: 'Name', type: 'text', req: true },
      { k: 'category_id', label: 'Category', type: 'category', req: true },
      { k: 'icon', label: 'Logo (optional)', type: 'select', options: [['', 'No logo (text chip)'], ...ICONS.map((i) => [i, i])] },
      { k: 'url', label: 'Link', type: 'url' },
      { k: 'is_new', label: 'Mark as new', type: 'bool' },
      { k: 'published', label: 'Published', type: 'bool' },
    ],
  },
  education: {
    table: 'education', title: 'Education', single: 'entry', order: 'sort_order', publishKey: 'published',
    label: (r) => r.institution?.en || r.code, sub: (r) => r.period?.en || '', defaults: { published: true },
    fields: [
      { k: 'code', label: 'Short code (fallback when no logo)', type: 'text' },
      BI('institution', 'Institution', { req: true }),
      BI('level', 'Level / degree', { req: true }),
      BI('period', 'Period (e.g. 2024 – Present)'),
      { k: 'description', label: 'Description', type: 'bitextarea' },
      BI('result', 'Result (e.g. GPA 5.00)'),
      { k: 'courses', label: 'Highlighted courses (one per line)', type: 'bilist' },
      { k: 'logo', label: 'Institution logo', type: 'image', folder: 'logos' },
      { k: 'certificate', label: 'Certificate (image or PDF)', type: 'image', folder: 'certificates', pdf: true },
      { k: 'published', label: 'Published', type: 'bool' },
    ],
  },
  achievements: {
    table: 'achievements', title: 'Achievements', single: 'achievement', order: 'sort_order', publishKey: 'published',
    label: (r) => r.title?.en, sub: (r) => r.period, defaults: { published: true },
    fields: [
      { k: 'period', label: 'Date (YYYY or YYYY-MM)', type: 'text', req: true, pattern: /^\d{4}(-\d{2})?$/ },
      BI('title', 'Title', { req: true }),
      { k: 'details', label: 'Details (one per line)', type: 'bilist' },
      { k: 'certificate', label: 'Certificate (image or PDF)', type: 'image', folder: 'certificates', pdf: true },
      { k: 'published', label: 'Published', type: 'bool' },
    ],
  },
  story_chapters: {
    table: 'story_chapters', title: 'Story chapters', single: 'chapter', order: 'sort_order', publishKey: 'enabled', publishLabel: 'Enabled',
    label: (r) => r.title?.en || r.key, sub: (r) => `scene: ${r.key}`, defaults: { enabled: true, key: 'custom' },
    fields: [
      { k: 'key', label: 'Scene type', type: 'select', options: [['intro', '00 Intro'], ['who', '01 Who I am'], ['education', '02 Education'], ['journey', '03 Development journey'], ['products', '04 Projects showcase'], ['achievements', '05 Achievements'], ['now', '06 Building now'], ['ending', '07 Ending'], ['custom', 'Custom text scene']] },
      BI('title', 'Chapter title', { req: true }),
      { k: 'body', label: 'Headline / lead text', type: 'bitextarea' },
      { k: 'image', label: 'Image (used by ending & custom scenes)', type: 'image', folder: 'story' },
      { k: 'enabled', label: 'Enabled (show in story)', type: 'bool' },
    ],
  },
  notes: {
    table: 'notes', title: 'Notes (blog)', single: 'note', order: 'sort_order', publishKey: 'published',
    label: (r) => r.title?.en || r.slug, sub: (r) => `${(r.published_at || '').slice(0, 10)} · /${r.slug}`, defaults: { published: false },
    fields: [
      BI('title', 'Title', { req: true }),
      { k: 'slug', label: 'URL slug (a-z, 0-9, -)', type: 'slug', req: true },
      { k: 'excerpt', label: 'Short summary (shown in the list)', type: 'bitextarea' },
      { k: 'body', label: 'Body. Markdown: ## heading, **bold**, *italic*, `code`, - list, > quote, ``` code block, [text](https://link)', type: 'bitextarea', rows: 16 },
      { k: 'tags', label: 'Tags (comma separated)', type: 'tags' },
      { k: 'cover', label: 'Cover image (optional)', type: 'image', folder: 'notes' },
      { k: 'published_at', label: 'Date (YYYY-MM-DD)', type: 'text', pattern: /^\d{4}-\d{2}-\d{2}/ },
      { k: 'published', label: 'Published (visible on the website)', type: 'bool' },
    ],
  },
  social_links: {
    table: 'social_links', title: 'Social links', single: 'link', order: 'sort_order', publishKey: 'published',
    label: (r) => r.label, sub: (r) => r.url, defaults: { published: true },
    fields: [
      { k: 'label', label: 'Label', type: 'text', req: true },
      { k: 'icon', label: 'Icon', type: 'select', options: ICONS.slice(0, 6).map((i) => [i, i]) },
      { k: 'url', label: 'URL', type: 'url', req: true },
      { k: 'published', label: 'Published', type: 'bool' },
    ],
  },
};

export const PROFILE_FIELDS = [
  { k: 'name', label: 'Full name', type: 'text', req: true },
  { k: 'location', label: 'Location', type: 'text' },
  { k: 'portrait', label: 'Profile image (use a transparent PNG/WebP for the big hero cut-out)', type: 'image', folder: 'profile' },
  { k: 'roles', label: 'Roles (one per line)', type: 'bilist' },
  BI('kicker', 'Short tagline'),
  { k: 'intro', label: 'Introduction paragraphs (one per line)', type: 'bilist' },
  { k: 'about', label: 'Biography lead', type: 'bitextarea' },
  { k: 'facts', label: 'Quick facts (age, education…)', type: 'facts' },
  { k: 'story', label: 'My story paragraphs (one per line)', type: 'bilist' },
  { k: 'interests', label: 'Current interests (one per line)', type: 'bilist' },
];

export const SETTINGS_FIELDS = [
  { k: 'site_title', label: 'Site title (SEO)', type: 'text' },
  { k: 'site_description', label: 'Meta description (SEO)', type: 'textarea' },
  { k: 'og_image', label: 'Social share image', type: 'image', folder: 'site' },
  { k: 'contact_email', label: 'Public contact email (leave empty to hide)', type: 'text' },
  { k: 'form_endpoint', label: 'Contact form endpoint (Formspree URL)', type: 'url' },
  { k: 'available', label: 'Show "Available for work" badge', type: 'bool' },
  { k: 'created_at', label: 'Portfolio created (ISO date)', type: 'text' },
  { k: 'deployed_at', label: 'Portfolio deployed (ISO date, drives the uptime counter)', type: 'text' },
];
