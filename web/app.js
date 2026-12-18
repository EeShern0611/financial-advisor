'use strict';
// Grad Money Check frontend. Plain JS, no storage, nothing logged.

const STRINGS = {
  en: {
    skip: 'Skip to content', title: 'Grad Money Check',
    subtitle: 'How safe is your money in your first years of work?',
    privacy: 'Nothing is stored. Your answers are only used to work out your score.',
    demo: 'Just looking? Try an example:',
    'persona.stable': 'Stable grad', 'persona.stretched': 'Stretched grad', 'persona.crisis': 'Grad in crisis',
    stepOf: 'Step {n} of {m}', back: 'Back', next: 'Next', calc: 'See my score', busy: 'Working...',
    'step.about': 'About you', 'step.income': 'Income', 'step.expenses': 'Monthly expenses', 'step.debts': 'Debts',
    'step.savings': 'Savings', 'step.tax': 'Tax and EPF', 'step.protection': 'Protection', 'step.goals': 'Goals (optional)',
    rm: 'RM', perMonth: 'per month',
    'f.about.city': 'City', 'f.about.months_since_graduation': 'Months since graduation',
    'f.about.living': 'Where do you live?', 'f.about.dependants': 'People who depend on you',
    'o.family': 'With family', 'o.rent': 'Renting', 'o.own': 'Own home',
    'f.income.net_monthly': 'Take-home pay (after EPF and tax)', 'f.income.side_monthly': 'Side income',
    'f.expenses.rent': 'Rent or housing', 'f.expenses.food': 'Food', 'f.expenses.transport': 'Transport',
    'f.expenses.phone_internet': 'Phone and internet', 'f.expenses.subscriptions': 'Subscriptions',
    'f.expenses.family_support': 'Money to family', 'f.expenses.other': 'Everything else',
    'debt.title': 'Debt {n}', 'debt.none': 'No debts added. Skip this step if you have none.', 'debt.add': 'Add a debt', 'debt.remove': 'Remove',
    'o.ptptn': 'PTPTN', 'o.credit_card': 'Credit card', 'o.bnpl': 'Buy now pay later', 'o.personal_loan': 'Personal loan',
    'o.car_loan': 'Car loan', 'o.other': 'Other',
    'f.debt.kind': 'Type', 'f.debt.balance': 'Amount still owed', 'f.debt.monthly_payment': 'Monthly payment',
    'f.debt.annual_rate': 'Interest rate per year (%)', 'f.debt.missed_payments': 'Payments missed',
    'f.savings.liquid': 'Cash you can reach now (savings, e-wallet)', 'f.savings.monthly_saving': 'Saved each month',
    'f.tax_epf.epf_contributing': 'I am contributing to EPF', 'f.tax_epf.tax_filed': 'I have filed my income tax',
    'f.tax_epf.reliefs_claimed': 'Tax reliefs I have claimed',
    'o.lifestyle': 'Lifestyle', 'o.medical': 'Medical', 'o.education': 'Education fees', 'o.parents': 'Parents', 'o.epf_insurance': 'EPF and life insurance',
    'f.protection.has_medical': 'I have medical cover', 'f.protection.has_accident': 'I have accident cover',
    'f.goals': 'What do you want to work towards?',
    'o.emergency_fund': 'Build an emergency fund', 'o.clear_debt': 'Clear my debts', 'o.buy_home': 'Buy a home',
    'o.further_study': 'Study further', 'o.travel': 'Travel', 'o.support_family': 'Support my family',
    resultTitle: 'Your result', edit: 'Edit my answers', scoreHint: 'Higher means more danger.',
    subscores: 'Where the score comes from', summary: 'In plain words',
    problems: 'What is hurting your score', actions: 'Your plan, best value first',
    noActionsLow: 'Nothing urgent to fix right now. Keep your habits going.',
    noActionsHigh: 'No single quick change lowers your score right now. Start with the problems listed above.',
    'a.catch_up_missed_payments': 'Catch up on your missed payments', 'a.catch_up_missed_payments_n': 'Catch up on your {count} missed payment(s)',
    'a.start_accident_cover': 'Get basic accident cover (adds a monthly premium)',
    'p.protection.medical_only': 'You have medical cover but no accident cover, so an accident could still wipe out your savings.',
    'p.protection.accident_only': 'You have accident cover but no medical cover, so a hospital bill could still wipe out your savings.',
    whatifNote: 'Changing income also changes how much you save, in the same share, so your savings rate stays the same.',
    miniWi: 'What-if score {n} ({b})', miniReal: 'Your real score {n}', langLabel: 'Language',
    'bandShort.Low': 'Low', 'bandShort.Moderate': 'Moderate', 'bandShort.High': 'High', 'bandShort.Critical': 'Critical',
    whatif: 'What if...?', whatifHint: 'Move a slider to see how the score would change. Nothing is saved.', reset: 'Reset',
    sources: 'Official sources:', cites: 'Sources',
    'band.Low': 'Low danger', 'band.Moderate': 'Moderate danger', 'band.High': 'High danger', 'band.Critical': 'Critical danger',
    scoreOf: 'Danger score {n} out of 100, {b}', was: 'What-if score. Your real score is {n}.',
    'sub.cashflow': 'Monthly cash flow', 'sub.debt': 'Debt load', 'sub.emergency': 'Emergency fund',
    'sub.savings_rate': 'Savings rate', 'sub.protection': 'Protection', 'sub.tax_epf': 'Tax and EPF',
    'p.cashflow': 'You spend as much as, or more than, you earn each month.',
    'p.debt': 'Debt repayments take too big a share of your income, or payments have been missed.',
    'p.emergency': 'Your emergency fund covers too few months of spending.',
    'p.savings_rate': 'You are saving too small a share of your income.',
    'p.protection': 'You have no medical or accident cover, so one bad event could wipe out your savings.',
    'p.tax_epf': 'Your EPF, tax filing or tax reliefs need attention.',
    'a.trim_rent': 'Cut your rent or housing cost', 'a.trim_food': 'Cut your food spending',
    'a.trim_transport': 'Cut your transport cost', 'a.trim_phone_internet': 'Switch to a cheaper phone or internet plan',
    'a.trim_subscriptions': 'Cancel subscriptions you rarely use', 'a.trim_family_support': 'Agree a smaller monthly amount for family',
    'a.trim_other': 'Cut your other spending', 'a.raise_saving': 'Save more each month',
    'a.boost_income': 'Raise your income (side work, raise, better job)', 'a.start_medical_cover': 'Get basic medical cover (adds a monthly premium)',
    'a.join_epf': 'Start contributing to EPF (adds a monthly contribution)',
    'a.file_tax': 'If your yearly income is above the filing threshold, file your income tax return', 'a.claim_reliefs': 'Claim the tax reliefs you qualify for',
    shortfallPill: 'Shortfall -{n}', shortfallLine: 'This cuts your monthly shortfall by {n}.', sentSep: '. ',
    'p.debt.rate_only': 'One of your debts charges {rate} interest. Repay your most expensive debt first before saving more.',
    'unit.months': 'months', 'unit.payments': 'payments',
    errField: 'Please check “{f}” (step {n}).', errStep: 'Please check step {n}: {s}.',
    points: '-{n} points', after: 'Score after: {n}', effort: 'Effort: {e}', 'effort.1': 'low', 'effort.2': 'medium', 'effort.3': 'high',
    'wi.net': 'Take-home pay', 'wi.saving': 'Saved each month', 'wi.debt': 'Payment: {k}',
    'ai': 'Written by AI from your numbers and official sources.', 'tpl': 'Generated from your numbers and official sources.',
    errServer: 'Could not get your score. Check your connection and try again.',
    errInvalid: 'Some answers look invalid. Please go back and check them.',
    askTitle: 'Ask about your result', askLabel: 'Your question',
    askHint: 'Ask about your score, your plan or a "what if". Answers use only your numbers and official sources. Please do not type personal details.',
    askPh: 'e.g. What if I cut my food spending?', askBtn: 'Ask', askBusy: 'Thinking...',
    askEmpty: 'Type a question first.', askLong: 'Please keep your question under 500 characters.',
    askErr: 'Could not get an answer. Check your connection and try again.',
    askLimit: 'Too many questions, wait a minute and try again.',
    disclaimer: 'Estimate only, not financial or tax advice.'
  },
  ms: {
    skip: 'Langkau ke kandungan', title: 'Semakan Wang Graduan',
    subtitle: 'Sejauh mana wang anda selamat pada tahun-tahun awal bekerja?',
    privacy: 'Tiada data disimpan. Jawapan anda hanya digunakan untuk mengira skor.',
    demo: 'Sekadar melihat? Cuba contoh:',
    'persona.stable': 'Graduan stabil', 'persona.stretched': 'Graduan terhimpit', 'persona.crisis': 'Graduan dalam krisis',
    stepOf: 'Langkah {n} daripada {m}', back: 'Kembali', next: 'Seterusnya', calc: 'Lihat skor saya', busy: 'Sedang mengira...',
    'step.about': 'Tentang anda', 'step.income': 'Pendapatan', 'step.expenses': 'Perbelanjaan bulanan', 'step.debts': 'Hutang',
    'step.savings': 'Simpanan', 'step.tax': 'Cukai dan KWSP', 'step.protection': 'Perlindungan', 'step.goals': 'Matlamat (pilihan)',
    rm: 'RM', perMonth: 'sebulan',
    'f.about.city': 'Bandar', 'f.about.months_since_graduation': 'Bulan sejak bergraduat',
    'f.about.living': 'Anda tinggal di mana?', 'f.about.dependants': 'Orang yang bergantung pada anda',
    'o.family': 'Bersama keluarga', 'o.rent': 'Menyewa', 'o.own': 'Rumah sendiri',
    'f.income.net_monthly': 'Gaji bersih (selepas KWSP dan cukai)', 'f.income.side_monthly': 'Pendapatan sampingan',
    'f.expenses.rent': 'Sewa atau perumahan', 'f.expenses.food': 'Makanan', 'f.expenses.transport': 'Pengangkutan',
    'f.expenses.phone_internet': 'Telefon dan internet', 'f.expenses.subscriptions': 'Langganan',
    'f.expenses.family_support': 'Wang untuk keluarga', 'f.expenses.other': 'Lain-lain',
    'debt.title': 'Hutang {n}', 'debt.none': 'Tiada hutang ditambah. Langkau jika anda tiada hutang.', 'debt.add': 'Tambah hutang', 'debt.remove': 'Buang',
    'o.ptptn': 'PTPTN', 'o.credit_card': 'Kad kredit', 'o.bnpl': 'Beli sekarang bayar kemudian', 'o.personal_loan': 'Pinjaman peribadi',
    'o.car_loan': 'Pinjaman kereta', 'o.other': 'Lain-lain',
    'f.debt.kind': 'Jenis', 'f.debt.balance': 'Baki hutang', 'f.debt.monthly_payment': 'Bayaran bulanan',
    'f.debt.annual_rate': 'Kadar faedah setahun (%)', 'f.debt.missed_payments': 'Bayaran tertunggak',
    'f.savings.liquid': 'Wang tunai yang boleh diakses (simpanan, e-dompet)', 'f.savings.monthly_saving': 'Simpanan setiap bulan',
    'f.tax_epf.epf_contributing': 'Saya mencarum KWSP', 'f.tax_epf.tax_filed': 'Saya telah memfailkan cukai pendapatan',
    'f.tax_epf.reliefs_claimed': 'Pelepasan cukai yang telah saya tuntut',
    'o.lifestyle': 'Gaya hidup', 'o.medical': 'Perubatan', 'o.education': 'Yuran pendidikan', 'o.parents': 'Ibu bapa', 'o.epf_insurance': 'KWSP dan insurans hayat',
    'f.protection.has_medical': 'Saya ada perlindungan perubatan', 'f.protection.has_accident': 'Saya ada perlindungan kemalangan',
    'f.goals': 'Apa yang anda mahu capai?',
    'o.emergency_fund': 'Bina dana kecemasan', 'o.clear_debt': 'Langsaikan hutang', 'o.buy_home': 'Beli rumah',
    'o.further_study': 'Sambung belajar', 'o.travel': 'Melancong', 'o.support_family': 'Menyara keluarga',
    resultTitle: 'Keputusan anda', edit: 'Ubah jawapan saya', scoreHint: 'Lebih tinggi bermaksud lebih bahaya.',
    subscores: 'Dari mana skor ini datang', summary: 'Dalam bahasa mudah',
    problems: 'Apa yang menjejaskan skor anda', actions: 'Pelan anda, paling berbaloi dahulu',
    noActionsLow: 'Tiada yang mendesak untuk dibaiki sekarang. Teruskan tabiat baik anda.',
    noActionsHigh: 'Tiada satu perubahan cepat yang boleh menurunkan skor anda sekarang. Mulakan dengan masalah yang disenaraikan di atas.',
    'a.catch_up_missed_payments': 'Langsaikan bayaran anda yang tertunggak', 'a.catch_up_missed_payments_n': 'Langsaikan {count} bayaran anda yang tertunggak',
    'a.start_accident_cover': 'Dapatkan perlindungan kemalangan asas (menambah premium bulanan)',
    'p.protection.medical_only': 'Anda ada perlindungan perubatan tetapi tiada perlindungan kemalangan, jadi satu kemalangan masih boleh menghabiskan simpanan anda.',
    'p.protection.accident_only': 'Anda ada perlindungan kemalangan tetapi tiada perlindungan perubatan, jadi satu bil hospital masih boleh menghabiskan simpanan anda.',
    whatifNote: 'Mengubah pendapatan juga mengubah jumlah simpanan anda dalam kadar yang sama, jadi kadar simpanan kekal sama.',
    miniWi: 'Skor andaian {n} ({b})', miniReal: 'Skor sebenar anda {n}', langLabel: 'Bahasa',
    'bandShort.Low': 'Rendah', 'bandShort.Moderate': 'Sederhana', 'bandShort.High': 'Tinggi', 'bandShort.Critical': 'Kritikal',
    whatif: 'Bagaimana jika...?', whatifHint: 'Gerakkan peluncur untuk lihat perubahan skor. Tiada apa disimpan.', reset: 'Set semula',
    sources: 'Sumber rasmi:', cites: 'Sumber',
    'band.Low': 'Bahaya rendah', 'band.Moderate': 'Bahaya sederhana', 'band.High': 'Bahaya tinggi', 'band.Critical': 'Bahaya kritikal',
    scoreOf: 'Skor bahaya {n} daripada 100, {b}', was: 'Skor andaian. Skor sebenar anda ialah {n}.',
    'sub.cashflow': 'Aliran tunai bulanan', 'sub.debt': 'Beban hutang', 'sub.emergency': 'Dana kecemasan',
    'sub.savings_rate': 'Kadar simpanan', 'sub.protection': 'Perlindungan', 'sub.tax_epf': 'Cukai dan KWSP',
    'p.cashflow': 'Perbelanjaan anda sama atau lebih daripada pendapatan setiap bulan.',
    'p.debt': 'Bayaran hutang mengambil bahagian terlalu besar daripada pendapatan, atau ada bayaran tertunggak.',
    'p.emergency': 'Dana kecemasan anda hanya cukup untuk beberapa bulan perbelanjaan.',
    'p.savings_rate': 'Bahagian pendapatan yang anda simpan terlalu kecil.',
    'p.protection': 'Anda tiada perlindungan perubatan atau kemalangan, jadi satu kejadian boleh menghabiskan simpanan.',
    'p.tax_epf': 'KWSP, pemfailan cukai atau pelepasan cukai anda perlu diberi perhatian.',
    'a.trim_rent': 'Kurangkan kos sewa atau perumahan', 'a.trim_food': 'Kurangkan perbelanjaan makanan',
    'a.trim_transport': 'Kurangkan kos pengangkutan', 'a.trim_phone_internet': 'Tukar ke pelan telefon atau internet yang lebih murah',
    'a.trim_subscriptions': 'Batalkan langganan yang jarang digunakan', 'a.trim_family_support': 'Berbincang untuk jumlah bulanan yang lebih kecil kepada keluarga',
    'a.trim_other': 'Kurangkan perbelanjaan lain', 'a.raise_saving': 'Simpan lebih setiap bulan',
    'a.boost_income': 'Tambah pendapatan (kerja sampingan, naik gaji, kerja lebih baik)', 'a.start_medical_cover': 'Dapatkan perlindungan perubatan asas (menambah premium bulanan)',
    'a.join_epf': 'Mula mencarum KWSP (menambah caruman bulanan)',
    'a.file_tax': 'Jika pendapatan tahunan anda melebihi paras minimum untuk memfailkan cukai, failkan borang cukai pendapatan anda', 'a.claim_reliefs': 'Tuntut pelepasan cukai yang anda layak',
    shortfallPill: 'Kekurangan -{n}', shortfallLine: 'Ini mengurangkan kekurangan bulanan anda sebanyak {n}.', sentSep: '. ',
    'p.debt.rate_only': 'Salah satu hutang anda dikenakan faedah {rate}. Langsaikan hutang yang paling mahal dahulu sebelum menyimpan lebih banyak.',
    'unit.months': 'bulan', 'unit.payments': 'bayaran',
    errField: 'Sila semak “{f}” (langkah {n}).', errStep: 'Sila semak langkah {n}: {s}.',
    points: '-{n} mata', after: 'Skor selepas: {n}', effort: 'Usaha: {e}', 'effort.1': 'rendah', 'effort.2': 'sederhana', 'effort.3': 'tinggi',
    'wi.net': 'Gaji bersih', 'wi.saving': 'Simpanan setiap bulan', 'wi.debt': 'Bayaran: {k}',
    'ai': 'Ditulis oleh AI berdasarkan nombor anda dan sumber rasmi.', 'tpl': 'Dijana daripada nombor anda dan sumber rasmi.',
    errServer: 'Tidak dapat mengira skor. Semak sambungan anda dan cuba lagi.',
    errInvalid: 'Sesetengah jawapan kelihatan tidak sah. Sila kembali dan semak.',
    askTitle: 'Tanya tentang keputusan anda', askLabel: 'Soalan anda',
    askHint: 'Tanya tentang skor, pelan atau senario "bagaimana jika". Jawapan hanya menggunakan nombor anda dan sumber rasmi. Jangan taip butiran peribadi.',
    askPh: 'cth. Bagaimana jika saya kurangkan perbelanjaan makanan?', askBtn: 'Tanya', askBusy: 'Sedang berfikir...',
    askEmpty: 'Sila taip soalan dahulu.', askLong: 'Sila pastikan soalan kurang daripada 500 aksara.',
    askErr: 'Tidak dapat mendapatkan jawapan. Semak sambungan anda dan cuba lagi.',
    askLimit: 'Terlalu banyak soalan, tunggu seminit dan cuba lagi.',
    disclaimer: 'Anggaran sahaja, bukan nasihat kewangan atau cukai.'
  },
  zh: {
    skip: '跳到主要内容', title: '毕业生财务检测',
    subtitle: '刚工作的头几年，你的财务有多安全？',
    privacy: '我们不会保存任何数据。你的答案只用于计算分数。',
    demo: '只想看看？试试示例：',
    'persona.stable': '稳定型毕业生', 'persona.stretched': '吃紧型毕业生', 'persona.crisis': '危机型毕业生',
    stepOf: '第 {n} 步，共 {m} 步', back: '上一步', next: '下一步', calc: '查看我的分数', busy: '计算中...',
    'step.about': '关于你', 'step.income': '收入', 'step.expenses': '每月开销', 'step.debts': '债务',
    'step.savings': '储蓄', 'step.tax': '税务与公积金', 'step.protection': '保障', 'step.goals': '目标（选填）',
    rm: 'RM', perMonth: '每月',
    'f.about.city': '城市', 'f.about.months_since_graduation': '毕业后几个月',
    'f.about.living': '你住在哪里？', 'f.about.dependants': '需要你供养的人数',
    'o.family': '和家人同住', 'o.rent': '租房', 'o.own': '自己的房子',
    'f.income.net_monthly': '实得薪水（扣除公积金和税后）', 'f.income.side_monthly': '副业收入',
    'f.expenses.rent': '房租或住房', 'f.expenses.food': '饮食', 'f.expenses.transport': '交通',
    'f.expenses.phone_internet': '手机和网络', 'f.expenses.subscriptions': '订阅服务',
    'f.expenses.family_support': '给家人的钱', 'f.expenses.other': '其他开销',
    'debt.title': '债务 {n}', 'debt.none': '还没有添加债务。如果没有债务可直接跳过。', 'debt.add': '添加债务', 'debt.remove': '删除',
    'o.ptptn': 'PTPTN 教育贷款', 'o.credit_card': '信用卡', 'o.bnpl': '先买后付', 'o.personal_loan': '个人贷款',
    'o.car_loan': '车贷', 'o.other': '其他',
    'f.debt.kind': '类型', 'f.debt.balance': '尚欠金额', 'f.debt.monthly_payment': '每月还款',
    'f.debt.annual_rate': '年利率（%）', 'f.debt.missed_payments': '逾期未还次数',
    'f.savings.liquid': '随时可用的现金（储蓄、电子钱包）', 'f.savings.monthly_saving': '每月存下的钱',
    'f.tax_epf.epf_contributing': '我有缴纳公积金（EPF）', 'f.tax_epf.tax_filed': '我已申报所得税',
    'f.tax_epf.reliefs_claimed': '我已申请的税务减免',
    'o.lifestyle': '生活方式', 'o.medical': '医疗', 'o.education': '教育费', 'o.parents': '父母', 'o.epf_insurance': '公积金与人寿保险',
    'f.protection.has_medical': '我有医疗保障', 'f.protection.has_accident': '我有意外保障',
    'f.goals': '你想朝什么目标努力？',
    'o.emergency_fund': '建立应急基金', 'o.clear_debt': '还清债务', 'o.buy_home': '买房',
    'o.further_study': '继续深造', 'o.travel': '旅行', 'o.support_family': '供养家人',
    resultTitle: '你的结果', edit: '修改我的答案', scoreHint: '分数越高，风险越大。',
    subscores: '分数的构成', summary: '简单来说',
    problems: '拉低你分数的问题', actions: '你的行动计划（性价比最高的在前）',
    noActionsLow: '目前没有需要紧急处理的事项。继续保持你的好习惯。',
    noActionsHigh: '目前没有哪一项快速改动能降低你的分数。请先从上面列出的问题着手。',
    'a.catch_up_missed_payments': '补缴你逾期未还的款项', 'a.catch_up_missed_payments_n': '补缴你 {count} 笔逾期未还的款项',
    'a.start_accident_cover': '购买基本意外保障（会增加每月保费）',
    'p.protection.medical_only': '你有医疗保障，但没有意外保障，一次意外仍可能耗尽积蓄。',
    'p.protection.accident_only': '你有意外保障，但没有医疗保障，一笔医药费仍可能耗尽积蓄。',
    whatifNote: '调整收入时，你的储蓄也会按相同比例变化，所以储蓄率保持不变。',
    miniWi: '假设分数 {n}（{b}）', miniReal: '你的实际分数 {n}', langLabel: '语言',
    'bandShort.Low': '低', 'bandShort.Moderate': '中等', 'bandShort.High': '高', 'bandShort.Critical': '危急',
    whatif: '如果……会怎样？', whatifHint: '拖动滑块查看分数如何变化。不会保存任何内容。', reset: '重置',
    sources: '官方来源：', cites: '来源',
    'band.Low': '低风险', 'band.Moderate': '中等风险', 'band.High': '高风险', 'band.Critical': '危急',
    scoreOf: '风险分数 {n}（满分 100），{b}', was: '这是假设分数。你的实际分数是 {n}。',
    'sub.cashflow': '每月现金流', 'sub.debt': '债务负担', 'sub.emergency': '应急基金',
    'sub.savings_rate': '储蓄率', 'sub.protection': '保障', 'sub.tax_epf': '税务与公积金',
    'p.cashflow': '你每月的开销已经等于或超过收入。',
    'p.debt': '还债占收入的比例过高，或者有逾期未还的款项。',
    'p.emergency': '你的应急基金只够支付很少几个月的开销。',
    'p.savings_rate': '你存下的钱占收入的比例太低。',
    'p.protection': '你没有医疗或意外保障，一次意外就可能耗尽积蓄。',
    'p.tax_epf': '你的公积金、报税或税务减免需要处理。',
    'a.trim_rent': '降低房租或住房开销', 'a.trim_food': '减少饮食开销',
    'a.trim_transport': '降低交通开销', 'a.trim_phone_internet': '改用更便宜的手机或网络配套',
    'a.trim_subscriptions': '取消很少使用的订阅', 'a.trim_family_support': '与家人商量减少每月给的金额',
    'a.trim_other': '减少其他开销', 'a.raise_saving': '每月多存一点',
    'a.boost_income': '增加收入（副业、加薪、更好的工作）', 'a.start_medical_cover': '购买基本医疗保障（会增加每月保费）',
    'a.join_epf': '开始缴纳公积金（会增加每月缴款）',
    'a.file_tax': '如果你的全年收入超过报税门槛，请申报你的所得税', 'a.claim_reliefs': '申请你符合资格的税务减免',
    shortfallPill: '缺口 -{n}', shortfallLine: '这样每月的缺口可减少 {n}。', sentSep: '。',
    'p.debt.rate_only': '有一笔债务的年利率高达 {rate}。请先还清利息最高的那笔债，再考虑多存钱。',
    'unit.months': '个月', 'unit.payments': '次',
    errField: '请检查“{f}”（第 {n} 步）。', errStep: '请检查第 {n} 步：{s}。',
    points: '-{n} 分', after: '之后的分数：{n}', effort: '难度：{e}', 'effort.1': '低', 'effort.2': '中', 'effort.3': '高',
    'wi.net': '实得薪水', 'wi.saving': '每月存下的钱', 'wi.debt': '还款：{k}',
    'ai': '由 AI 根据你的数字和官方来源撰写。', 'tpl': '根据你的数字和官方来源生成。',
    errServer: '无法取得分数。请检查网络后重试。',
    errInvalid: '部分答案似乎无效。请返回检查。',
    askTitle: '就你的结果提问', askLabel: '你的问题',
    askHint: '可以问你的分数、行动计划或“如果……会怎样”。回答只会用到你的数字和官方来源。请不要输入个人资料。',
    askPh: '例如：如果我减少饮食开销会怎样？', askBtn: '提问', askBusy: '思考中...',
    askEmpty: '请先输入问题。', askLong: '问题请控制在 500 字以内。',
    askErr: '暂时无法得到回答。请检查网络后重试。',
    askLimit: '提问太频繁，请等一分钟再试。',
    disclaimer: '仅为估算，不构成财务或税务建议。'
  }
};

// colours are CSS tokens (see styles.css) so the bands follow light, dark and increased contrast
const BANDS = {
  Low: ['var(--band-low)', 'var(--band-low-text)', '✓'], Moderate: ['var(--band-mod)', 'var(--band-mod-text)', '!'],
  High: ['var(--band-high)', 'var(--band-high-text)', '▲'], Critical: ['var(--band-crit)', 'var(--band-crit-text)', '✖']
};
const EXPENSES = ['rent', 'food', 'transport', 'phone_internet', 'subscriptions', 'family_support', 'other'];
const DEBT_KINDS = ['ptptn', 'credit_card', 'bnpl', 'personal_loan', 'car_loan', 'other'];
const RELIEFS = ['lifestyle', 'medical', 'education', 'parents', 'epf_insurance'];
const GOALS = ['emergency_fund', 'clear_debt', 'buy_home', 'further_study', 'travel', 'support_family'];
const SUBS = ['cashflow', 'debt', 'emergency', 'savings_rate', 'protection', 'tax_epf'];

const MAX_MONEY = 10000000; // same cap as the server
const money = (p) => ({ p, type: 'money' });
const STEPS = [
  { id: 'about', fields: [{ p: 'about.city', type: 'text' }, { p: 'about.months_since_graduation', type: 'int', max: 600, unit: 'months' },
    { p: 'about.living', type: 'select', opts: ['family', 'rent', 'own'] }, { p: 'about.dependants', type: 'int', max: 20 }] },
  { id: 'income', fields: [money('income.net_monthly'), money('income.side_monthly')] },
  { id: 'expenses', fields: EXPENSES.map((k) => money('expenses.' + k)) },
  { id: 'debts', custom: 'debts' },
  { id: 'savings', fields: [money('savings.liquid'), money('savings.monthly_saving')] },
  { id: 'tax', fields: [{ p: 'tax_epf.epf_contributing', type: 'bool' }, { p: 'tax_epf.tax_filed', type: 'bool' },
    { p: 'tax_epf.reliefs_claimed', type: 'multi', opts: RELIEFS }] },
  { id: 'protection', fields: [{ p: 'protection.has_medical', type: 'bool' }, { p: 'protection.has_accident', type: 'bool' }] },
  { id: 'goals', fields: [{ p: 'goals', type: 'multi', opts: GOALS }] }
];

const blankProfile = () => ({
  about: { city: 'Kuala Lumpur', months_since_graduation: 6, living: 'rent', dependants: 0 },
  income: { net_monthly: 0, side_monthly: 0 },
  expenses: Object.fromEntries(EXPENSES.map((k) => [k, 0])),
  debts: [],
  savings: { liquid: 0, monthly_saving: 0 },
  tax_epf: { epf_contributing: false, tax_filed: false, reliefs_claimed: [] },
  protection: { has_medical: false, has_accident: false },
  goals: []
});

let lang = 'en';
let step = 0;
let profile = blankProfile();
let base = null;      // result for the real profile
let current = null;   // result currently shown (base or what-if)
let explain = null;   // last /api/explain payload or null
let wi = {};          // what-if slider values by dotted path
let wiTimer = 0;
let wiSeq = 0;
let askErrKey = null; // translation key of the visible ask error, so a language switch re-translates it
let askBusy = false;
let askSeq = 0; // bumped on every new ask and every new result, so a late reply for an old one is dropped
let submitSeq = 0; // same idea for evaluate and explain: only the latest request may update the screen
let explainSeq = 0;
let askAvailable = true; // false when the server has no AI key

const $ = (id) => document.getElementById(id);
const t = (k, vars) => {
  let s = STRINGS[lang][k] ?? STRINGS.en[k] ?? k;
  for (const v in vars || {}) s = s.replace('{' + v + '}', vars[v]);
  return s;
};
const h = (tag, attrs, ...kids) => {
  const e = document.createElement(tag);
  for (const k in attrs || {}) {
    if (k === 'class') e.className = attrs[k];
    else if (k === 'text') e.textContent = attrs[k];
    else if (attrs[k] === true) e.setAttribute(k, '');
    else if (attrs[k] !== false && attrs[k] != null) e.setAttribute(k, attrs[k]);
  }
  for (const c of kids.flat()) if (c != null) e.append(c);
  return e;
};
const get = (o, p) => p.split('.').reduce((a, k) => a?.[k], o);
const set = (o, p, v) => { const ks = p.split('.'); const l = ks.pop(); ks.reduce((a, k) => a[k], o)[l] = v; };
const fmt = (n) => 'RM ' + Math.round(n).toLocaleString('en-MY');
const bandOf = (n) => (n <= 25 ? 'Low' : n <= 50 ? 'Moderate' : n <= 75 ? 'High' : 'Critical');

async function api(path, body) {
  const r = await fetch(path, body === undefined ? undefined
    : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) {
    const e = new Error('http'); e.status = r.status;
    if (r.status === 422) e.detail = await r.json().then((j) => j.detail, () => null);
    throw e;
  }
  return r.json();
}

// ---------- static text and language ----------
function applyStatic() {
  document.documentElement.lang = lang;
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const b of document.querySelectorAll('.lang button')) b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
  document.title = t('title');
  $('foot-disclaimer').textContent = t('disclaimer');
  $('disclaimer').textContent = t('disclaimer');
  $('lang-group').setAttribute('aria-label', t('langLabel'));
  setWiError(wiErrKey);
  setAskError(askErrKey);
  $('ask-q').placeholder = t('askPh');
  renderPersonas();
  renderStep();
  if (current) { renderResult(); renderWhatIf(); renderExplain(); }
}

document.querySelector('.lang').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-lang]');
  if (!b || b.dataset.lang === lang) return;
  lang = b.dataset.lang;
  explain = null; clearAnswer(); // old-language text must not sit under the new-language headings
  applyStatic();
  if (base) loadExplain();
});

// ---------- personas ----------
let personas = [];
function renderPersonas() {
  const box = $('personas');
  $('demo').hidden = !personas.length;
  box.replaceChildren(...personas.map((p) =>
    h('button', { type: 'button', class: 'chip', 'data-name': p.name, text: t('persona.' + p.name) })));
}
$('personas').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-name]');
  if (!b) return;
  const p = personas.find((x) => x.name === b.dataset.name);
  if (!p) return;
  profile = structuredClone(p.profile);
  step = STEPS.length - 1;
  renderStep();
  submitProfile();
});
// No AI key on the server: the Ask card could only ever say "unavailable", so hide it for good.
api('/api/health').then((d) => { if (d?.ai_enabled === false) { askAvailable = false; $('ask-card').hidden = true; } })
  .catch(() => { /* unknown: leave the card visible */ });
api('/api/personas').then((d) => { personas = Array.isArray(d) ? d : []; renderPersonas(); }).catch(() => { /* demo buttons simply stay hidden */ });

// ---------- form ----------
function fieldEl(f, path, idPrefix) {
  const id = idPrefix + path.replace(/\./g, '-');
  const label = t('f.' + (f.key || path));
  const val = get(profile, path);
  if (f.type === 'bool') {
    return h('label', { class: 'check' }, h('input', { type: 'checkbox', 'data-p': path, 'data-t': 'bool', checked: !!val }), h('span', { text: label }));
  }
  if (f.type === 'multi') {
    return h('fieldset', { class: 'group' }, h('legend', { text: label }),
      h('div', { class: 'checks' }, f.opts.map((o) =>
        h('label', { class: 'check' }, h('input', { type: 'checkbox', 'data-p': path, 'data-t': 'multi', value: o, checked: val.includes(o) }), h('span', { text: t('o.' + o) })))));
  }
  let input;
  if (f.type === 'select') {
    input = h('select', { id, 'data-p': path, 'data-t': 'text' }, f.opts.map((o) => h('option', { value: o, selected: o === val, text: t('o.' + o) })));
  } else if (f.type === 'text') {
    input = h('input', { id, type: 'text', 'data-p': path, 'data-t': 'text', value: val, list: 'cities', autocomplete: 'off', maxlength: 60 });
  } else {
    const rate = f.type === 'rate';
    const shown = rate ? Math.round(val * 10000) / 100 : val;
    input = h('input', { id, type: 'number', inputmode: f.type === 'int' ? 'numeric' : 'decimal', min: 0, max: rate ? 100 : f.type === 'money' ? MAX_MONEY : f.max,
      step: f.type === 'int' ? 1 : rate ? 0.1 : 'any', 'data-p': path, 'data-t': f.type, value: shown ? String(shown) : '', placeholder: '0' });
    if (f.type === 'money') input = h('span', { class: 'money' }, h('span', { class: 'rm', 'aria-hidden': 'true', text: t('rm') }), input);
    if (f.unit) {
      input.setAttribute('aria-describedby', id + '-unit');
      input = h('span', { class: 'money unit-after' }, input, h('span', { class: 'rm unit', id: id + '-unit', text: t('unit.' + f.unit) }));
    }
  }
  return h('div', { class: 'field' }, h('label', { for: id, text: label }), input);
}

function renderDebts() {
  const rows = profile.debts.map((d, i) => {
    const pre = 'debts.' + i + '.';
    const fs = [{ p: pre + 'kind', key: 'debt.kind', type: 'select', opts: DEBT_KINDS },
      { p: pre + 'balance', key: 'debt.balance', type: 'money' }, { p: pre + 'monthly_payment', key: 'debt.monthly_payment', type: 'money' },
      { p: pre + 'annual_rate', key: 'debt.annual_rate', type: 'rate' }, { p: pre + 'missed_payments', key: 'debt.missed_payments', type: 'int', max: 600, unit: 'payments' }];
    return h('fieldset', { class: 'debt' }, h('legend', { text: t('debt.title', { n: i + 1 }) }),
      h('div', { class: 'fields' }, fs.map((f) => fieldEl(f, f.p, 'f-'))),
      h('button', { type: 'button', class: 'btn secondary small', 'data-remove': i, text: t('debt.remove') }));
  });
  return h('div', null, profile.debts.length ? rows : h('p', { class: 'muted', text: t('debt.none') }),
    h('button', { type: 'button', class: 'btn secondary', 'data-add': '1', text: t('debt.add') }));
}

function renderStep() {
  const s = STEPS[step];
  $('step-title').textContent = t('step.' + s.id);
  $('step-label').textContent = t('stepOf', { n: step + 1, m: STEPS.length });
  const pb = $('progress-bar');
  pb.setAttribute('aria-valuenow', step + 1);
  pb.firstElementChild.style.width = ((step + 1) / STEPS.length * 100) + '%';
  $('step').replaceChildren(s.custom ? renderDebts() : h('div', { class: 'fields' }, s.fields.map((f) => fieldEl(f, f.p, 'f-'))));
  $('back').hidden = step === 0;
  $('next').textContent = step === STEPS.length - 1 ? t('calc') : t('next');
  $('form-error').hidden = true;
}

const form = $('form');
form.addEventListener('input', (e) => {
  const el = e.target, p = el.dataset.p;
  if (!p) return;
  const ty = el.dataset.t;
  if (ty === 'bool') set(profile, p, el.checked);
  else if (ty === 'multi') {
    const list = get(profile, p);
    const i = list.indexOf(el.value);
    if (el.checked && i < 0) list.push(el.value);
    if (!el.checked && i >= 0) list.splice(i, 1);
  } else if (ty === 'text') set(profile, p, el.value);
  else {
    let n = Math.min(Number(el.max) || Infinity, Math.max(0, Number(el.value) || 0));
    if (ty === 'int') n = Math.floor(n);
    if (el.value !== '' && Number.isFinite(Number(el.value)) && Number(el.value) !== n) el.value = String(n); // show the clamped value
    set(profile, p, ty === 'rate' ? n / 100 : n);
  }
});
form.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if ('add' in b.dataset) {
    profile.debts.push({ kind: 'ptptn', balance: 0, monthly_payment: 0, annual_rate: 0, missed_payments: 0 });
    renderStep();
    $('step').querySelector('.debt:last-of-type select')?.focus();
  } else if ('remove' in b.dataset) {
    profile.debts.splice(Number(b.dataset.remove), 1);
    renderStep();
    $('step').querySelector('[data-add]').focus();
  }
});
$('back').addEventListener('click', () => { step = Math.max(0, step - 1); renderStep(); $('step-title').focus(); });
form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (step < STEPS.length - 1) { step++; renderStep(); $('step-title').focus(); }
  else submitProfile();
});

// Friendly 422 message: name the field and step from the first error location, e.g. ["body","income","net_monthly"].
function invalidMessage(detail) {
  const loc = (Array.isArray(detail) && detail[0]?.loc || []).filter((x) => x !== 'body');
  const sec = loc[0] === 'tax_epf' ? 'tax' : loc[0];
  const i = STEPS.findIndex((s) => s.id === sec);
  if (i < 0) return t('errInvalid');
  const field = loc[0] === 'debts' ? 'f.debt.' + loc[2] : 'f.' + loc.slice(0, 2).join('.');
  const label = t(field);
  return label !== field ? t('errField', { f: label, n: i + 1 }) : t('errStep', { n: i + 1, s: t('step.' + STEPS[i].id) });
}

async function submitProfile() {
  const btn = $('next');
  const seq = ++submitSeq;
  explainSeq++; // anything still in flight belongs to the previous answers
  btn.disabled = true; btn.textContent = t('busy');
  let result;
  try {
    result = await api('/api/evaluate', profile);
  } catch (err) {
    if (seq !== submitSeq) return;
    const msg = err.status === 422 ? invalidMessage(err.detail) : t('errServer');
    $('form-error').textContent = msg; $('form-error').hidden = false;
    btn.disabled = false; btn.textContent = t('calc');
    return;
  }
  if (seq !== submitSeq) return; // a newer submission superseded this one
  base = result;
  btn.disabled = false; btn.textContent = t('calc');
  wi = {}; current = base; explain = null;
  resetAsk();
  $('form-view').hidden = true; $('result-view').hidden = false;
  setWiError(null);
  renderResult(); renderWhatIf(); renderExplain();
  $('result-title').focus();
  window.scrollTo(0, 0);
  loadExplain();
}

$('edit').addEventListener('click', () => {
  $('result-view').hidden = true; $('form-view').hidden = false;
  step = 0; renderStep(); $('step-title').focus(); window.scrollTo(0, 0);
});

// ---------- result ----------
function renderResult() {
  $('dial-card').classList.remove('loading');
  $('ask-card').hidden = !askAvailable;
  const sc = current.score;
  const [ring, text, glyph] = BANDS[sc.band] || BANDS.Moderate;
  const card = $('dial-card');
  card.style.setProperty('--band', ring);
  card.style.setProperty('--band-text', text);
  const C = 2 * Math.PI * 84;
  const arc = $('arc');
  arc.style.strokeDasharray = C;
  arc.style.strokeDashoffset = C * (1 - Math.max(0, Math.min(100, sc.total)) / 100);
  $('score').textContent = Math.round(sc.total);
  const bandLabel = t('band.' + sc.band);
  $('band').replaceChildren(h('span', { class: 'glyph', 'aria-hidden': 'true', text: glyph }), bandLabel);
  $('score-live').textContent = t('scoreOf', { n: Math.round(sc.total), b: bandLabel });
  const delta = $('delta');
  delta.hidden = current === base;
  if (current !== base) delta.textContent = t('was', { n: Math.round(base.score.total) });

  $('subs').replaceChildren(...SUBS.map((k) => {
    const v = Math.round(sc.subscores[k] ?? 0);
    const [c] = BANDS[bandOf(v)];
    return h('li', null,
      h('div', { class: 'sub-row' }, h('span', { text: t('sub.' + k) }), h('strong', { text: String(v) })),
      h('div', { class: 'meter', 'aria-hidden': 'true' }, h('i', { style: `width:${v}%;background:${c}` })));
  }));

  const ex = current === base ? explain : null; // the explain text describes the real answers, not a what-if
  $('problems').replaceChildren(...sc.problems.map((p) => {
    const ai = ex?.problems?.find((x) => x.code === p.code)?.text;
    return h('li', null, h('span', { class: 'tag', text: t('sub.' + p.code) }), ' ', ai || problemText(p));
  }));

  const acts = current.actions.map((a) => {
    const ai = ex?.plan?.find((x) => x.code === a.code)?.text;
    const key = 'a.' + a.code + (a.params?.count != null && STRINGS.en['a.' + a.code + '_n'] ? '_n' : '');
    // the 51 floor can hide every score change: then the action is shown by the RM it takes off the monthly shortfall
    const cut = a.delta <= 0 && a.shortfall_reduction > 0 ? fmt(a.shortfall_reduction) : null;
    const text = ai || t(key, a.params) + (cut ? t('sentSep') + t('shortfallLine', { n: cut }) : '');
    return h('li', null,
      h('div', { class: 'act-head' }, h('span', { class: 'act-text', text }),
        h('span', { class: 'pts', text: cut ? t('shortfallPill', { n: cut }) : t('points', { n: Math.round(a.delta * 10) / 10 }) })),
      h('div', { class: 'muted small', text: t('after', { n: Math.round(a.score_after) }) + ' · ' + t('effort', { e: t('effort.' + a.effort) }) }));
  });
  // Empty plan: either nothing to fix, or the score is floored (e.g. missed payments) so no single change helps.
  $('actions').replaceChildren(...(acts.length ? acts : [h('li', { class: 'empty', text: t(sc.total <= 25 ? 'noActionsLow' : 'noActionsHigh') })]));

  // when rounding hides a small change, show one decimal so the sliders do not look dead
  const fine = current !== base && sc.total !== base.score.total && Math.round(sc.total) === Math.round(base.score.total);
  const shown = (n) => (fine ? n.toFixed(1) : String(Math.round(n)));
  $('wi-mini').replaceChildren(
    h('strong', { style: `color:${text}`, text: t('miniWi', { n: shown(sc.total), b: t('bandShort.' + sc.band) }) }),
    h('span', { text: t('miniReal', { n: shown(base.score.total) }) }));
}

function problemText(p) {
  let k = 'p.' + p.code;
  const m = p.metrics || {};
  if (p.code === 'protection' && 'has_medical' in m && 'has_accident' in m && (m.has_medical || m.has_accident)) {
    k += m.has_medical ? '.medical_only' : '.accident_only'; // both covered: not a problem; neither: generic text
  }
  // debt listed only for its rate (server rule: max_rate >= 15%, ratio under the 30% safe level, nothing missed)
  if (p.code === 'debt' && m.income > 0 && m.missed_payments === 0 && m.max_rate >= 0.15 && m.ratio <= 0.3) k += '.rate_only';
  const s = t(k, { rate: Math.round((m.max_rate || 0) * 100) + '%' });
  return s === k ? p.code : s;
}

let wiErrKey = null;
function setWiError(key) {
  wiErrKey = key;
  $('wi-error').hidden = !key;
  $('wi-error').textContent = key ? t(key) : '';
}

function renderExplain() {
  const box = $('explain');
  box.hidden = !explain;
  if (!explain) { $('explain-summary').textContent = ''; $('explain-source').textContent = ''; $('explain-cites').replaceChildren(); return; }
  $('explain-summary').textContent = explain.summary || '';
  $('explain-source').textContent = explain.source === 'ai' ? t('ai') : t('tpl');
  const urls = [...new Set([...(explain.problems || []), ...(explain.plan || [])].flatMap((x) => x.citations || []))]
    .filter((u) => /^https?:\/\//i.test(u));
  $('explain-cites').replaceChildren(...urls.map((u) => h('li', null, h('a', { href: u, target: '_blank', rel: 'noopener', text: u.replace(/^https?:\/\/(www\.)?/, '') }))));
}

async function loadExplain() {
  const seq = ++explainSeq;
  let d = null;
  try { d = await api('/api/explain', { profile, lang }); } catch { /* no explain card: the short texts show */ }
  if (seq !== explainSeq) return; // a newer answer set or language was requested meanwhile
  explain = d;
  if (current) { renderResult(); renderExplain(); }
}

// ---------- what-if ----------
function wiDefs() {
  const defs = [{ p: 'income.net_monthly', label: t('wi.net'), min: 5000 }];
  EXPENSES.forEach((k) => defs.push({ p: 'expenses.' + k, label: t('f.expenses.' + k), min: 1000 }));
  defs.push({ p: 'savings.monthly_saving', label: t('wi.saving'), min: 1000 });
  profile.debts.forEach((d, i) => defs.push({ p: `debts.${i}.monthly_payment`, label: t('wi.debt', { k: t('o.' + d.kind) }), min: 500 }));
  return defs;
}

function renderWhatIf() {
  $('wi-list').replaceChildren(...wiDefs().map((d) => {
    const orig = get(profile, d.p) || 0;
    const val = wi[d.p] ?? orig;
    const max = Math.ceil(Math.max(orig * 2, d.min) / 100) * 100;
    const id = 'wi-' + d.p.replace(/\./g, '-');
    const out = h('output', { for: id, text: fmt(val) });
    const input = h('input', { id, type: 'range', min: 0, max, step: 10, value: val, 'data-p': d.p, 'aria-valuetext': fmt(val) });
    return h('div', { class: 'wi' }, h('div', { class: 'sub-row' }, h('label', { for: id, text: d.label }), out), input);
  }));
}

$('wi-list').addEventListener('input', (e) => {
  const el = e.target, p = el.dataset.p;
  if (!p) return;
  const v = Number(el.value);
  el.setAttribute('aria-valuetext', fmt(v));
  el.closest('.wi').querySelector('output').textContent = fmt(v);
  if (v === (get(profile, p) || 0)) delete wi[p]; else wi[p] = v;
  clearTimeout(wiTimer);
  $('dial-card').classList.add('loading');
  wiTimer = setTimeout(runWhatIf, 250);
});

async function runWhatIf() {
  const seq = ++wiSeq;
  if (!Object.keys(wi).length) { current = base; setWiError(null); renderResult(); return; }
  try {
    const r = await api('/api/whatif', { profile, changes: wi });
    if (seq !== wiSeq) return; // a newer slider move superseded this one
    current = r;
    setWiError(null);
    renderResult();
  } catch (err) {
    if (seq !== wiSeq) return;
    $('dial-card').classList.remove('loading');
    setWiError(err.status === 422 ? 'errInvalid' : 'errServer');
  }
}

$('wi-reset').addEventListener('click', () => {
  wi = {}; wiSeq++; clearTimeout(wiTimer);
  current = base; setWiError(null); renderResult(); renderWhatIf();
});

applyStatic();

// ---------- ask about your result ----------
function setAskError(key) {
  askErrKey = key;
  $('ask-error').hidden = !key;
  $('ask-error').textContent = key ? t(key) : '';
}

function clearAnswer() {
  askSeq++; askBusy = false;  // abandon any in-flight ask
  $('ask-btn').disabled = false; $('ask-btn').textContent = t('askBtn');
  $('ask-answer').removeAttribute('aria-busy');
  $('ask-text').textContent = '';
  $('ask-cites').replaceChildren();
}

function resetAsk() {
  clearAnswer();
  $('ask-q').value = '';
  $('ask-count').textContent = '0/500';
  setAskError(null);
}

$('ask-q').addEventListener('input', () => {
  const q = $('ask-q').value;
  $('ask-count').textContent = q.length + '/500';
  if ((askErrKey === 'askEmpty' || askErrKey === 'askLong') && q.trim() && q.trim().length <= 500) setAskError(null);
});

$('ask-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (askBusy) return;
  const question = $('ask-q').value.trim();
  setAskError(null);
  if (!question) { setAskError('askEmpty'); $('ask-q').focus(); return; }
  if (question.length > 500) { setAskError('askLong'); $('ask-q').focus(); return; }
  askBusy = true;
  const seq = ++askSeq;
  const btn = $('ask-btn');
  btn.disabled = true; btn.textContent = t('askBusy');
  $('ask-text').textContent = ''; $('ask-cites').replaceChildren();
  $('ask-answer').setAttribute('aria-busy', 'true');
  try {
    // the real profile, never the what-if state
    const d = await api('/api/ask', { profile, question, lang });
    if (seq !== askSeq) return;
    $('ask-text').textContent = d.text || '';
    const urls = [...new Set(d.citations || [])].filter((u) => /^https?:\/\//i.test(u));
    $('ask-cites').replaceChildren(...urls.map((u) => h('li', null,
      h('a', { href: u, target: '_blank', rel: 'noopener noreferrer', text: u.replace(/^https?:\/\/(www\.)?/, '') }))));
  } catch (err) {
    if (seq !== askSeq) return;
    if (err.status === 404 || err.status === 405) { askAvailable = false; $('ask-card').hidden = true; }  // older server without /api/ask
    else setAskError(err.status === 429 ? 'askLimit' : 'askErr');
  } finally {
    if (seq === askSeq) {  // a stale request must not touch the state of a newer one
      askBusy = false;
      btn.disabled = false; btn.textContent = t('askBtn');
      $('ask-answer').removeAttribute('aria-busy');
    }
  }
});
