// Life RPG — game content: skills, activities, habits, ranks, quests, achievements
export const SKILLS = [
  { id: 'body', icon: 'dumbbell', c1: '#ff4d6d', c2: '#ff9e40', en: 'Body', fa: 'بدن' },
  { id: 'know', icon: 'brain', c1: '#38bdf8', c2: '#818cf8', en: 'Knowledge', fa: 'دانش' },
  { id: 'work', icon: 'briefcase', c1: '#facc15', c2: '#fb923c', en: 'Career', fa: 'کار و پول' },
  { id: 'mind', icon: 'shield', c1: '#a855f7', c2: '#ec4899', en: 'Discipline', fa: 'انضباط' },
];

// unit: min | reps | times | hours | once ; xp = per unit
export const ACTIVITIES = [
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
];

// Bad habits: xp is negative per unit
export const HABITS = [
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

// Rank ladder. tier drives avatar/frame visuals.
export const RANKS = [
  { min: -1e9, tier: 0, en: 'Rock Bottom', fa: 'تهِ چاه',
    ten: 'Below zero. Even your couch is disappointed in you.', tfa: 'زیرِ صفر. حتی مبلت هم ازت ناامیده.' },
  { min: 1, tier: 1, en: 'Couch Parasite', fa: 'انگلِ مبل',
    ten: "You don't live. You just consume oxygen and Wi-Fi.", tfa: 'زندگی نمی‌کنی؛ فقط اکسیژن و وای‌فای مصرف می‌کنی.' },
  { min: 3, tier: 1, en: 'Pathetic Zombie', fa: 'زامبیِ بی‌عرضه',
    ten: 'Awake, technically. Alive? Debatable.', tfa: 'بیداری، ولی زنده؟ جای بحث داره.' },
  { min: 5, tier: 1, en: 'Excuse Machine', fa: 'ماشینِ بهانه‌تراشی',
    ten: 'Infinite excuses. Zero results.', tfa: 'بهانه‌هات بی‌نهایته، نتیجه‌ت صفر.' },
  { min: 7, tier: 1, en: 'All Talk, No Action', fa: 'حرّافِ بی‌عمل',
    ten: 'Big plans, tiny actions. Prove you are more than talk.', tfa: 'نقشه‌های بزرگ، کارهای کوچیک. ثابت کن فقط حرف نیستی.' },
  { min: 9, tier: 2, en: 'Rookie', fa: 'تازه‌کار',
    ten: 'You finally showed up. Now keep showing up.', tfa: 'بالاخره پیدات شد. حالا همین‌طور ادامه بده.' },
  { min: 12, tier: 2, en: 'Awakened', fa: 'بیدارشده',
    ten: 'The fog is lifting. You can see the path.', tfa: 'مه داره کنار می‌ره؛ مسیر رو می‌بینی.' },
  { min: 15, tier: 3, en: 'Disciplined', fa: 'منضبط',
    ten: "You do it even when you don't feel like it.", tfa: 'حتی وقتی حسش نیست، انجامش می‌دی.' },
  { min: 19, tier: 3, en: 'Grinder', fa: 'سخت‌کوش',
    ten: 'Reps on reps. Day after day.', tfa: 'تکرار پشت تکرار، روز پشت روز.' },
  { min: 24, tier: 4, en: 'Warrior', fa: 'جنگجو',
    ten: 'Pain is just XP with a bad attitude.', tfa: 'درد فقط XPـیه که اخلاقش بده.' },
  { min: 30, tier: 5, en: 'Machine', fa: 'ماشین',
    ten: 'Unstoppable routine. Feelings optional.', tfa: 'روتینِ توقف‌ناپذیر. احساسات اختیاری.' },
  { min: 37, tier: 6, en: 'Elite', fa: 'نخبه',
    ten: 'Top 1% habits. People are starting to notice.', tfa: 'عادت‌های یک درصدی. آدما دارن متوجه می‌شن.' },
  { min: 45, tier: 7, en: 'Titan', fa: 'تایتان',
    ten: 'You carry weight others cannot even lift.', tfa: 'باری رو می‌بری که بقیه حتی نمی‌تونن بلندش کنن.' },
  { min: 55, tier: 8, en: 'Legend', fa: 'افسانه',
    ten: 'Stories get told about people like you.', tfa: 'دربارهٔ آدمایی مثل تو قصه می‌گن.' },
  { min: 70, tier: 9, en: 'Mythic', fa: 'اسطوره',
    ten: 'Half human, half discipline.', tfa: 'نیمی انسان، نیمی انضباط.' },
  { min: 90, tier: 10, en: 'Ascended', fa: 'فرازمینی',
    ten: 'Beyond motivation. You ARE the habit.', tfa: 'فراتر از انگیزه. خودت عادت شدی.' },
];
export const PRESTIGE_START = 115, PRESTIGE_STEP = 25;

// Daily quest pool. kind: skillMin | actQty | xp | skills | clean
export const QUESTS = [
  { id: 'q_body30', kind: 'skillMin', skill: 'body', target: 30, reward: 60, en: 'Move your body for 30 min', fa: '۳۰ دقیقه بدنتو تکون بده' },
  { id: 'q_body60', kind: 'skillMin', skill: 'body', target: 60, reward: 100, en: 'Train your body for 60 min', fa: '۶۰ دقیقه تمرین بدنی' },
  { id: 'q_know45', kind: 'skillMin', skill: 'know', target: 45, reward: 70, en: 'Study for 45 min', fa: '۴۵ دقیقه درس بخون' },
  { id: 'q_know90', kind: 'skillMin', skill: 'know', target: 90, reward: 120, en: 'Deep dive: 90 min of learning', fa: 'شیرجهٔ عمیق: ۹۰ دقیقه یادگیری' },
  { id: 'q_work60', kind: 'skillMin', skill: 'work', target: 60, reward: 60, en: '60 min of focused work', fa: '۶۰ دقیقه کار متمرکز' },
  { id: 'q_post', kind: 'actQty', act: 'postponed', target: 1, reward: 60, en: 'Slay one postponed task', fa: 'یه کارِ عقب‌افتاده رو نابود کن' },
  { id: 'q_med', kind: 'actQty', act: 'meditate', target: 10, reward: 50, en: 'Meditate for 10 min', fa: '۱۰ دقیقه مدیتیشن' },
  { id: 'q_read', kind: 'actQty', act: 'read', target: 20, reward: 50, en: 'Read a book for 20 min', fa: '۲۰ دقیقه کتاب بخون' },
  { id: 'q_push', kind: 'actQty', act: 'pushups', target: 50, reward: 60, en: 'Do 50 push-ups', fa: '۵۰ تا شنا برو' },
  { id: 'q_walk', kind: 'actQty', act: 'walk', target: 40, reward: 50, en: 'Walk for 40 min', fa: '۴۰ دقیقه پیاده‌روی' },
  { id: 'q_plan', kind: 'actQty', act: 'journal', target: 5, reward: 40, en: 'Plan tomorrow (5 min)', fa: 'فردا رو برنامه‌ریزی کن (۵ دقیقه)' },
  { id: 'q_follow', kind: 'actQty', act: 'followup', target: 5, reward: 50, en: 'Follow up with 5 customers', fa: 'با ۵ تا مشتری پیگیری کن' },
  { id: 'q_xp300', kind: 'xp', target: 300, reward: 80, en: 'Earn 300 XP today', fa: 'امروز ۳۰۰ XP بگیر' },
  { id: 'q_3skills', kind: 'skills', target: 3, reward: 80, en: 'Train 3 different skills', fa: '۳ مهارت مختلف رو تمرین بده' },
  { id: 'q_clean', kind: 'clean', target: 1, reward: 100, en: 'Clean day: zero bad habits (claim after 21:00)', fa: 'روز پاک: صفر عادت بد (بعد از ۲۱:۰۰ بگیر)' },
];
export const SWEEP_BONUS = 50;

// Achievements. check(st) where st = computed stats
export const ACHIEVEMENTS = [
  { id: 'first', icon: '👣', en: ['First Step', 'Log your first activity'], fa: ['قدم اول', 'اولین فعالیتت رو ثبت کن'], check: s => s.goodCount >= 1 },
  { id: 'notparasite', icon: '🪳', en: ['Not a Parasite Anymore', 'Reach Rookie rank'], fa: ['دیگه انگل نیستی', 'به رتبهٔ تازه‌کار برس'], check: s => s.level >= 9 },
  { id: 'lvl15', icon: '🛡️', en: ['Disciplined', 'Reach level 15'], fa: ['منضبط', 'به لول ۱۵ برس'], check: s => s.level >= 15 },
  { id: 'lvl24', icon: '⚔️', en: ['Warrior Born', 'Reach level 24'], fa: ['جنگجو متولد شد', 'به لول ۲۴ برس'], check: s => s.level >= 24 },
  { id: 'lvl37', icon: '💎', en: ['Elite Club', 'Reach level 37'], fa: ['باشگاه نخبه‌ها', 'به لول ۳۷ برس'], check: s => s.level >= 37 },
  { id: 'lvl55', icon: '👑', en: ['Living Legend', 'Reach level 55'], fa: ['افسانهٔ زنده', 'به لول ۵۵ برس'], check: s => s.level >= 55 },
  { id: 'streak3', icon: '🔥', en: ['Warming Up', '3-day streak'], fa: ['گرم شدن', 'استریک ۳ روزه'], check: s => s.bestStreak >= 3 },
  { id: 'streak7', icon: '🔥', en: ['On Fire', '7-day streak'], fa: ['آتیشی', 'استریک ۷ روزه'], check: s => s.bestStreak >= 7 },
  { id: 'streak30', icon: '☄️', en: ['Unbreakable', '30-day streak'], fa: ['شکست‌ناپذیر', 'استریک ۳۰ روزه'], check: s => s.bestStreak >= 30 },
  { id: 'streak100', icon: '🌋', en: ['Force of Nature', '100-day streak'], fa: ['نیروی طبیعت', 'استریک ۱۰۰ روزه'], check: s => s.bestStreak >= 100 },
  { id: 'clean7', icon: '🧼', en: ['One Clean Week', '7 days porn-free'], fa: ['یک هفته پاک', '۷ روز بدون پورن'], check: s => s.pornBest >= 7 },
  { id: 'clean30', icon: '🗿', en: ['Monk Mode', '30 days porn-free'], fa: ['حالت راهب', '۳۰ روز بدون پورن'], check: s => s.pornBest >= 30 },
  { id: 'clean90', icon: '🦁', en: ['Rewired', '90 days porn-free'], fa: ['مغزت ریست شد', '۹۰ روز بدون پورن'], check: s => s.pornBest >= 90 },
  { id: 'study10', icon: '📚', en: ['Bookworm', '10 hours of learning'], fa: ['کرم کتاب', '۱۰ ساعت یادگیری'], check: s => s.min.know >= 600 },
  { id: 'study100', icon: '🎓', en: ['Scholar', '100 hours of learning'], fa: ['دانشمند', '۱۰۰ ساعت یادگیری'], check: s => s.min.know >= 6000 },
  { id: 'body20', icon: '🏋️', en: ['Iron Will', '20 hours of training'], fa: ['ارادهٔ آهنی', '۲۰ ساعت تمرین بدنی'], check: s => s.min.body >= 1200 },
  { id: 'sales10', icon: '💰', en: ['Closer', 'Close 10 sales'], fa: ['فروشندهٔ قهار', '۱۰ تا فروش ببند'], check: s => (s.qty.sale || 0) >= 10 },
  { id: 'slayer', icon: '🗡️', en: ['Procrastination Slayer', 'Do 25 postponed tasks'], fa: ['قاتل اهمال‌کاری', '۲۵ کار عقب‌افتاده انجام بده'], check: s => (s.qty.postponed || 0) >= 25 },
  { id: 'sleeper', icon: '🌙', en: ['Sleep Master', 'Sleep on time 10 times'], fa: ['استاد خواب', '۱۰ بار به‌موقع بخواب'], check: s => (s.qty.sleep || 0) >= 10 },
  { id: 'quests30', icon: '📜', en: ['Quest Hunter', 'Complete 30 daily quests'], fa: ['شکارچی مأموریت', '۳۰ مأموریت روزانه'], check: s => s.questCount >= 30 },
  { id: 'sweep', icon: '🧹', en: ['Clean Sweep', 'Finish all 3 quests in one day'], fa: ['جاروی کامل', 'هر ۳ مأموریتِ یک روز رو تموم کن'], check: s => s.sweeps >= 1 },
  { id: 'phoenix', icon: '🐦‍🔥', en: ['Phoenix', 'Lose a level, then win it back'], fa: ['ققنوس', 'لول از دست بده و دوباره پسش بگیر'], check: s => !!s.phoenix },
  { id: 'balanced', icon: '☯️', en: ['Renaissance', 'All 4 skills at level 10'], fa: ['همه‌فن‌حریف', 'هر ۴ مهارت به لول ۱۰'], check: s => s.minSkill >= 10 },
];
