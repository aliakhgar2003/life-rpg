// Life RPG — game content: skills, ranks, achievements, XP rules.
// Habits and activities start empty. Each player builds their own catalog.

export const SKILLS = [
  { id: 'body', icon: 'dumbbell', c1: '#fb7185', c2: '#fb923c', en: 'Body', fa: 'بدن' },
  { id: 'know', icon: 'brain', c1: '#38bdf8', c2: '#818cf8', en: 'Knowledge', fa: 'دانش' },
  { id: 'work', icon: 'briefcase', c1: '#fbbf24', c2: '#f59e0b', en: 'Career', fa: 'کار و پول' },
  { id: 'mind', icon: 'shield', c1: '#c084fc', c2: '#f472b6', en: 'Discipline', fa: 'انضباط' },
];

// Built-in catalog is intentionally empty for launch.
export const ACTIVITIES = [];
export const HABITS = [];

// Old personal catalog. Kept only so existing saves and history still resolve names.
export const LEGACY_ITEMS = [
  { id: 'gym', skill: 'body', unit: 'min', xp: 6, def: 45, emoji: '🏋️', en: 'Strength workout', fa: 'تمرین قدرتی' },
  { id: 'cardio', skill: 'body', unit: 'min', xp: 7, def: 30, emoji: '🏃', en: 'Run / Cardio', fa: 'دویدن / هوازی' },
  { id: 'walk', skill: 'body', unit: 'min', xp: 2, def: 30, emoji: '🚶', en: 'Walking', fa: 'پیاده‌روی' },
  { id: 'sport', skill: 'body', unit: 'min', xp: 5, def: 60, emoji: '⚽', en: 'Sports', fa: 'ورزش گروهی' },
  { id: 'pushups', skill: 'body', unit: 'reps', xp: 1, def: 30, emoji: '💥', en: 'Push-ups', fa: 'شنا سوئدی' },
  { id: 'stretch', skill: 'body', unit: 'min', xp: 3, def: 15, emoji: '🤸', en: 'Stretch / Yoga', fa: 'کشش / یوگا' },
  { id: 'meal', skill: 'body', unit: 'times', xp: 25, def: 1, emoji: '🥗', en: 'Healthy meal', fa: 'وعدهٔ سالم' },
  { id: 'water', skill: 'body', unit: 'once', xp: 20, emoji: '💧', en: 'Drank 2L water', fa: '۲ لیتر آب خوردم' },
  { id: 'study', skill: 'know', unit: 'min', xp: 4, def: 60, emoji: '📚', en: 'Study / Class', fa: 'درس / کلاس' },
  { id: 'deep', skill: 'know', unit: 'min', xp: 6, def: 50, emoji: '🎯', en: 'Deep study (no phone)', fa: 'مطالعهٔ عمیق (بدون گوشی)' },
  { id: 'read', skill: 'know', unit: 'min', xp: 3, def: 30, emoji: '📖', en: 'Read a book', fa: 'کتاب خوندن' },
  { id: 'course', skill: 'know', unit: 'min', xp: 3, def: 30, emoji: '🎧', en: 'Course / Lecture', fa: 'دوره / ویدیوی آموزشی' },
  { id: 'lang', skill: 'know', unit: 'min', xp: 4, def: 20, emoji: '🗣️', en: 'Language practice', fa: 'تمرین زبان' },
  { id: 'assign', skill: 'know', unit: 'once', xp: 80, emoji: '✅', en: 'Finished an assignment', fa: 'تمرین/پروژه رو تموم کردم' },
  { id: 'deepwork', skill: 'work', unit: 'min', xp: 3, def: 60, emoji: '💻', en: 'Focused work', fa: 'کار متمرکز' },
  { id: 'sale', skill: 'work', unit: 'times', xp: 40, def: 1, emoji: '💰', en: 'Closed a sale', fa: 'فروش بستم' },
  { id: 'followup', skill: 'work', unit: 'times', xp: 6, def: 5, emoji: '📨', en: 'Customer follow-up', fa: 'پیگیری مشتری' },
  { id: 'skillup', skill: 'work', unit: 'min', xp: 4, def: 30, emoji: '🛠️', en: 'Learn a work skill', fa: 'یادگیری مهارت کاری' },
  { id: 'shift', skill: 'work', unit: 'once', xp: 100, emoji: '🕘', en: 'Completed a full shift', fa: 'شیفت کامل رو زدم' },
  { id: 'sleep', skill: 'mind', unit: 'once', xp: 60, emoji: '😴', en: 'Slept on time', fa: 'به‌موقع خوابیدم' },
  { id: 'wake', skill: 'mind', unit: 'once', xp: 40, emoji: '🌅', en: 'Woke up early', fa: 'زود بیدار شدم' },
  { id: 'meditate', skill: 'mind', unit: 'min', xp: 5, def: 10, emoji: '🧘', en: 'Meditation', fa: 'مدیتیشن' },
  { id: 'postponed', skill: 'mind', unit: 'times', xp: 50, def: 1, emoji: '⚔️', en: 'Did a postponed task', fa: 'کارِ عقب‌افتاده رو انجام دادم' },
  { id: 'cold', skill: 'mind', unit: 'once', xp: 35, emoji: '🧊', en: 'Cold shower', fa: 'دوش آب سرد' },
  { id: 'journal', skill: 'mind', unit: 'min', xp: 4, def: 10, emoji: '📝', en: 'Journal / Plan tomorrow', fa: 'ژورنال / برنامهٔ فردا' },
  { id: 'nophone', skill: 'mind', unit: 'hours', xp: 25, def: 1, emoji: '📵', en: 'Phone-free hour', fa: 'یک ساعت بدون گوشی' },
  { id: 'tidy', skill: 'mind', unit: 'once', xp: 30, emoji: '🧹', en: 'Cleaned my room', fa: 'اتاقمو مرتب کردم' },
  { id: 'porn', skill: 'mind', unit: 'once', xp: -250, emoji: '🔞', bad: true, en: 'Watched porn', fa: 'پورن دیدم' },
  { id: 'scroll', skill: 'mind', unit: 'min', xp: -3, def: 30, emoji: '📱', bad: true, en: 'Doomscrolling', fa: 'اسکرول بی‌هدف' },
  { id: 'allnight', skill: 'mind', unit: 'once', xp: -200, emoji: '🌚', bad: true, en: 'Stayed up all night', fa: 'تا صبح بیدار موندم' },
  { id: 'oversleep', skill: 'mind', unit: 'once', xp: -80, emoji: '🛌', bad: true, en: 'Overslept', fa: 'خواب موندم' },
  { id: 'junk', skill: 'body', unit: 'times', xp: -60, def: 1, emoji: '🍔', bad: true, en: 'Junk food', fa: 'فست‌فود / هله‌هوله' },
  { id: 'skipgym', skill: 'body', unit: 'once', xp: -120, emoji: '🛋️', bad: true, en: 'Skipped planned workout', fa: 'تمرینی که برنامه داشتم رو پیچوندم' },
  { id: 'smoke', skill: 'body', unit: 'times', xp: -80, def: 1, emoji: '🚬', bad: true, en: 'Smoking / Hookah', fa: 'سیگار / قلیون' },
  { id: 'procrast', skill: 'work', unit: 'hours', xp: -40, def: 1, emoji: '🐌', bad: true, en: 'Procrastinated', fa: 'اهمال‌کاری' },
  { id: 'binge', skill: 'mind', unit: 'min', xp: -2, def: 60, emoji: '🎮', bad: true, en: 'Mindless gaming / YouTube', fa: 'گیم / یوتیوبِ بی‌هدف' },
];

export const UNIT_CHIPS = {
  min: [5, 10, 15, 20, 30, 45, 60, 90, 120, 180],
  reps: [10, 20, 30, 50, 100, 150],
  times: [1, 2, 3, 5, 10],
  hours: [1, 2, 3, 4, 6],
  once: [],
};

// Suggested XP when a player creates an item. Time is the unit of effort:
// 1 focused minute = 2 XP, so 30 minutes = 60 XP.
export const XP_RULES = {
  rates: {
    min: { good: 2, bad: -2 },
    hours: { good: 100, bad: -80 },
    reps: { good: 1, bad: -1 },
    times: { good: 20, bad: -25 },
    once: { good: 25, bad: -40 },
  },
  fullMinutes: 60,
  halfMinutes: 120,
  streakMin: 40,
  questXp: 150,
};

export function suggestedXp(unit, bad = false) {
  const row = XP_RULES.rates[unit] || XP_RULES.rates.once;
  return bad ? row.bad : row.good;
}

export function defaultQty(unit) {
  return { min: 30, reps: 20, times: 1, hours: 1, once: 1 }[unit] || 1;
}

// Rank ladder. Names stay encouraging so a public launch does not shame new players.
export const RANKS = [
  { min: -1e9, tier: 0, en: 'In Debt', fa: 'بدهکار',
    ten: 'XP went below zero. One honest log starts the climb.', tfa: 'XP زیر صفر رفت. با یک ثبت صادقانه دوباره بالا می‌آیی.' },
  { min: 1, tier: 1, en: 'Wanderer', fa: 'رهرو',
    ten: 'You opened the map. The first steps count.', tfa: 'نقشه را باز کردی. قدم‌های اول حساب می‌شوند.' },
  { min: 3, tier: 1, en: 'Initiate', fa: 'تازه‌وارد',
    ten: 'A routine is forming. Keep showing up.', tfa: 'یک روتین دارد شکل می‌گیرد. همین‌طور ادامه بده.' },
  { min: 5, tier: 2, en: 'Apprentice', fa: 'شاگرد',
    ten: 'You are learning the craft of consistency.', tfa: 'داری فنِ استمرار را یاد می‌گیری.' },
  { min: 8, tier: 2, en: 'Pathfinder', fa: 'مسیریاب',
    ten: 'The fog is lifting. You can see the path.', tfa: 'مه کنار می‌رود و مسیر دیده می‌شود.' },
  { min: 12, tier: 3, en: 'Adept', fa: 'ماهر',
    ten: 'You do the work even on ordinary days.', tfa: 'حتی در روزهای معمولی هم کار را انجام می‌دهی.' },
  { min: 16, tier: 3, en: 'Disciplined', fa: 'منضبط',
    ten: "You do it even when you don't feel like it.", tfa: 'حتی وقتی حسش نیست، انجامش می‌دهی.' },
  { min: 22, tier: 4, en: 'Veteran', fa: 'کهنه‌کار',
    ten: 'Reps on reps. Day after day.', tfa: 'تکرار پشت تکرار، روز پشت روز.' },
  { min: 28, tier: 5, en: 'Elite', fa: 'نخبه',
    ten: 'Your habits are becoming part of who you are.', tfa: 'عادت‌هایت دارد بخشی از خودت می‌شود.' },
  { min: 36, tier: 6, en: 'Champion', fa: 'قهرمان',
    ten: 'People notice the standard you keep.', tfa: 'استانداردی که نگه می‌داری به چشم می‌آید.' },
  { min: 45, tier: 7, en: 'Master', fa: 'استاد',
    ten: 'You carry weight others still postpone.', tfa: 'باری را می‌بری که بقیه هنوز عقب می‌اندازند.' },
  { min: 55, tier: 8, en: 'Legend', fa: 'افسانه',
    ten: 'Stories get told about people like you.', tfa: 'دربارهٔ آدم‌هایی مثل تو قصه می‌گویند.' },
  { min: 70, tier: 9, en: 'Mythic', fa: 'اسطوره',
    ten: 'Half human, half discipline.', tfa: 'نیمی انسان، نیمی انضباط.' },
  { min: 90, tier: 10, en: 'Ascended', fa: 'فرازآمده',
    ten: 'Beyond motivation. You are the habit.', tfa: 'فراتر از انگیزه. خودت عادت شده‌ای.' },
];
export const PRESTIGE_START = 115, PRESTIGE_STEP = 25;

// Daily quests are generated from the player's own catalog.
export const QUESTS = [];
export const SWEEP_BONUS = 30;

export const ACHIEVEMENTS = [
  { id: 'first', icon: '👣', en: ['First Step', 'Log your first activity'], fa: ['قدم اول', 'اولین فعالیتت را ثبت کن'], check: s => s.goodCount >= 1 },
  { id: 'catalog', icon: '🗂️', en: ['Your Board', 'Add 3 habits or activities'], fa: ['تختهٔ خودت', '۳ عادت یا فعالیت اضافه کن'], check: s => s.catalogCount >= 3 },
  { id: 'lvl5', icon: '🛡️', en: ['Apprentice', 'Reach level 5'], fa: ['شاگرد', 'به لول ۵ برس'], check: s => s.level >= 5 },
  { id: 'lvl12', icon: '⚔️', en: ['Adept', 'Reach level 12'], fa: ['ماهر', 'به لول ۱۲ برس'], check: s => s.level >= 12 },
  { id: 'lvl22', icon: '💎', en: ['Veteran', 'Reach level 22'], fa: ['کهنه‌کار', 'به لول ۲۲ برس'], check: s => s.level >= 22 },
  { id: 'lvl36', icon: '👑', en: ['Champion', 'Reach level 36'], fa: ['قهرمان', 'به لول ۳۶ برس'], check: s => s.level >= 36 },
  { id: 'lvl55', icon: '🌟', en: ['Living Legend', 'Reach level 55'], fa: ['افسانهٔ زنده', 'به لول ۵۵ برس'], check: s => s.level >= 55 },
  { id: 'streak3', icon: '🔥', en: ['Warming Up', '3-day streak'], fa: ['گرم شدن', 'استریک ۳ روزه'], check: s => s.bestStreak >= 3 },
  { id: 'streak7', icon: '🔥', en: ['On Fire', '7-day streak'], fa: ['آتیشی', 'استریک ۷ روزه'], check: s => s.bestStreak >= 7 },
  { id: 'streak30', icon: '☄️', en: ['Unbreakable', '30-day streak'], fa: ['شکست‌ناپذیر', 'استریک ۳۰ روزه'], check: s => s.bestStreak >= 30 },
  { id: 'streak100', icon: '🌋', en: ['Force of Nature', '100-day streak'], fa: ['نیروی طبیعت', 'استریک ۱۰۰ روزه'], check: s => s.bestStreak >= 100 },
  { id: 'clean7', icon: '🧼', en: ['One Clean Week', '7 days without a tracked slip'], fa: ['یک هفته پاک', '۷ روز بدون لغزشِ پیگیری‌شده'], check: s => s.cleanBest >= 7 },
  { id: 'clean30', icon: '🗿', en: ['Clear Month', '30 days without a tracked slip'], fa: ['ماه پاک', '۳۰ روز بدون لغزشِ پیگیری‌شده'], check: s => s.cleanBest >= 30 },
  { id: 'clean90', icon: '🦁', en: ['Rewired', '90 days without a tracked slip'], fa: ['بازنویسی', '۹۰ روز بدون لغزشِ پیگیری‌شده'], check: s => s.cleanBest >= 90 },
  { id: 'study10', icon: '📚', en: ['Bookworm', '10 hours of learning'], fa: ['کرم کتاب', '۱۰ ساعت یادگیری'], check: s => s.min.know >= 600 },
  { id: 'study100', icon: '🎓', en: ['Scholar', '100 hours of learning'], fa: ['دانشمند', '۱۰۰ ساعت یادگیری'], check: s => s.min.know >= 6000 },
  { id: 'body20', icon: '🏋️', en: ['Iron Will', '20 hours of training'], fa: ['ارادهٔ آهنی', '۲۰ ساعت تمرین بدنی'], check: s => s.min.body >= 1200 },
  { id: 'work20', icon: '💼', en: ['Deep Work', '20 hours of focused work'], fa: ['کار عمیق', '۲۰ ساعت کار متمرکز'], check: s => s.min.work >= 1200 },
  { id: 'mind10', icon: '🧘', en: ['Inner Order', '10 hours of discipline practice'], fa: ['نظم درونی', '۱۰ ساعت تمرین انضباط'], check: s => s.min.mind >= 600 },
  { id: 'quests30', icon: '📜', en: ['Quest Hunter', 'Complete 30 daily quests'], fa: ['شکارچی مأموریت', '۳۰ مأموریت روزانه'], check: s => s.questCount >= 30 },
  { id: 'sweep', icon: '🧹', en: ['Clean Sweep', 'Finish all 3 quests in one day'], fa: ['جاروی کامل', 'هر ۳ مأموریتِ یک روز را تمام کن'], check: s => s.sweeps >= 1 },
  { id: 'phoenix', icon: '🐦‍🔥', en: ['Phoenix', 'Lose a level, then win it back'], fa: ['ققنوس', 'لول از دست بده و دوباره پس بگیر'], check: s => !!s.phoenix },
  { id: 'balanced', icon: '☯️', en: ['Renaissance', 'All 4 skills at level 8'], fa: ['همه‌فن‌حریف', 'هر ۴ مهارت به لول ۸'], check: s => s.minSkill >= 8 },
];
