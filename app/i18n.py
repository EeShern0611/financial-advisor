"""Explanation text for en / ms / zh. Placeholders are filled from Problem.metrics and Action.params
(see app/ai.py `_fields`); money values already carry the "RM" prefix, percentages the "%" sign.
Disclaimer wording matches web/app.js STRINGS. Benchmarks quoted (6 months, 30-40% DSR, 20% saving) come from
data/rules.json and the PIDM pages in sources/."""

TEXT = {
    "en": {
        "disclaimer": "Estimate only, not financial or tax advice.",
        "ask_unavailable": "I can't answer that right now. Your score and plan above are still correct.",
        "summary": "Your danger score is {total} out of 100 ({label}). {advice}",
        "label_Low": "low danger", "label_Moderate": "moderate danger",
        "label_High": "high danger", "label_Critical": "critical danger",
        "advice_Low": "Your money looks fairly safe for now. Keep it up and tidy the points below.",
        "advice_Moderate": "You are doing some things right, but a few gaps could hurt if something goes wrong.",
        "advice_High": "Your finances are under real pressure. Fix the main problems below first.",
        "advice_Critical": "Your finances are in danger. Start on the first steps of your plan right away.",
        "join_sep": ", ", "join_last": " and ",
        "w_epf": "start contributing to EPF", "w_tax": "file your income tax",
        "w_relief": "claim your tax reliefs",
        # problems
        "cashflow": "You spend {spending} a month and bring in {income}, so spending is {ratio} of your income. "
                    "Try to keep it under about 70%.",
        "cashflow_deficit": "You spend {spending} a month but only bring in {income}, so you are {shortfall} short "
                            "every month (spending is {ratio} of your income).",
        "debt": "Debt repayments take {payments} a month, which is {ratio} of your {income} income. "
                "PIDM advises keeping debt repayments within 30% to 40% of income.",
        "debt_drivers": "Your debt repayments are a manageable share of your income ({ratio}), but {drivers}, "
                        "which raises your risk.",
        "debt_rate_only": "Your debt repayments are a manageable share of your income ({ratio}), but one of your "
                          "debts charges {max_rate} interest. Repay your most expensive debt first before "
                          "saving more.",
        "debt_driver_missed": "you have missed payments ({missed_payments} so far)",
        "debt_driver_rate": "one of your debts charges {max_rate} interest",
        "drv_join": " and ",
        "debt_missed": " You have missed payments ({missed_payments} so far), so catch up on those first.",
        "debt_rate": " Your highest interest rate is {max_rate}, so clear that debt first.",
        "emergency": "Your {liquid} in cash covers only about {months_covered} months of your {spending} monthly "
                     "spending. Aim for around 6 months.",
        "savings_rate": "You save {monthly_saving} a month, which is only {rate} of your {income} income. "
                        "A common rule of thumb is to save around 20%.",
        "protection": "Your medical or accident cover has gaps, so one bad event could badly hurt your savings.",
        "protection_neither": "You have no medical or accident cover, so one bad event (illness or an accident) "
                              "could wipe out your savings.",
        "protection_medical": "You have medical cover but no accident cover, so a serious accident could still "
                              "hit your savings hard.",
        "protection_accident": "You have accident cover but no medical cover, so a hospital bill from an illness "
                               "could wipe out your savings.",
        "cashflow_noincome": "You spend {spending} a month but have no income, so you are {shortfall} short "
                             "every month.",
        "debt_noincome": "Debt repayments take {payments} a month and you have no income to pay them from.",
        "savings_rate_noincome": "You have no income, so there is no savings rate to speak of yet. Once money "
                                 "comes in, saving a share of it every month is the habit to build.",
        "tax_epf": "Still to sort out: {todo}.",
        # actions
        "trim_rent": "Cut your rent or housing cost from {from} to {to} a month, saving {amount}.",
        "trim_food": "Cut your food spending from {from} to {to} a month, saving {amount}.",
        "trim_transport": "Cut your transport cost from {from} to {to} a month, saving {amount}.",
        "trim_phone_internet": "Switch to a cheaper phone or internet plan, from {from} to {to} a month, "
                               "saving {amount}.",
        "trim_subscriptions": "Cancel subscriptions you rarely use, from {from} to {to} a month, saving {amount}.",
        "trim_family_support": "Agree a smaller monthly amount for family, from {from} to {to}, saving {amount}.",
        "trim_other": "Cut your other spending from {from} to {to} a month, saving {amount}.",
        "raise_saving": "Save {amount} more each month (from {from} to {to}).",
        "boost_income": "Raise your side income by {amount} a month (from {from} to {to}) through side work, "
                        "a raise or a better job.",
        "start_medical_cover": "Get basic medical cover so one hospital bill cannot wipe out your savings. This adds "
                               "a monthly premium, so check you can afford it.",
        "start_accident_cover": "Get basic accident cover so a serious accident cannot wipe out your savings. This "
                                "adds a monthly premium, so check you can afford it.",
        "catch_up_missed_payments": "Catch up on your missed payments first ({count} so far) to avoid further "
                                    "penalties and damage to your credit record.",
        "join_epf": "Start contributing to EPF so you are building up retirement savings. This adds a monthly "
                    "contribution taken from your pay.",
        "file_tax": "If your yearly income is above the filing threshold, file your income tax return.",
        "shortfall_cut": "This cuts your monthly shortfall by {amount}.",
        "claim_reliefs": "Claim the tax reliefs you qualify for, such as lifestyle or medical, to lower your tax.",
    },
    "ms": {
        "disclaimer": "Anggaran sahaja, bukan nasihat kewangan atau cukai.",
        "ask_unavailable": "Saya tidak dapat menjawab soalan itu sekarang. Skor dan pelan anda di atas masih betul.",
        "summary": "Skor bahaya anda ialah {total} daripada 100 ({label}). {advice}",
        "label_Low": "bahaya rendah", "label_Moderate": "bahaya sederhana",
        "label_High": "bahaya tinggi", "label_Critical": "bahaya kritikal",
        "advice_Low": "Wang anda nampak agak selamat buat masa ini. Teruskan dan baiki perkara kecil di bawah.",
        "advice_Moderate": "Ada perkara yang anda buat dengan baik, tetapi beberapa kelemahan boleh menyusahkan "
                           "anda jika berlaku sesuatu yang tidak dijangka.",
        "advice_High": "Kewangan anda sedang tertekan. Selesaikan masalah utama di bawah dahulu.",
        "advice_Critical": "Kewangan anda dalam bahaya. Mulakan langkah pertama dalam pelan anda sekarang.",
        "join_sep": ", ", "join_last": " dan ",
        "w_epf": "mula mencarum KWSP", "w_tax": "failkan cukai pendapatan",
        "w_relief": "tuntut pelepasan cukai",
        "cashflow": "Anda berbelanja {spending} sebulan dan pendapatan anda {income}, jadi perbelanjaan ialah "
                    "{ratio} daripada pendapatan. Cuba kekalkan di bawah kira-kira 70%.",
        "cashflow_deficit": "Anda berbelanja {spending} sebulan tetapi pendapatan anda hanya {income}, jadi anda "
                            "kekurangan {shortfall} setiap bulan (perbelanjaan ialah {ratio} daripada pendapatan).",
        "debt": "Bayaran hutang mengambil {payments} sebulan, iaitu {ratio} daripada pendapatan {income} anda. "
                "PIDM menasihatkan agar bayaran hutang dikekalkan dalam lingkungan 30% hingga 40% pendapatan.",
        "debt_drivers": "Bayaran hutang anda ialah bahagian yang munasabah daripada pendapatan ({ratio}), tetapi "
                        "{drivers}, yang meningkatkan risiko anda.",
        "debt_rate_only": "Bayaran hutang anda ialah bahagian yang munasabah daripada pendapatan ({ratio}), tetapi "
                          "salah satu hutang anda dikenakan faedah {max_rate}. Langsaikan hutang yang paling "
                          "mahal dahulu sebelum menyimpan lebih banyak.",
        "debt_driver_missed": "anda ada bayaran tertunggak ({missed_payments} setakat ini)",
        "debt_driver_rate": "salah satu hutang anda dikenakan faedah {max_rate}",
        "drv_join": " dan ",
        "debt_missed": " Anda ada bayaran tertunggak ({missed_payments} setakat ini), jadi selesaikan dahulu.",
        "debt_rate": " Kadar faedah tertinggi anda ialah {max_rate}, jadi langsaikan hutang itu dahulu.",
        "emergency": "Wang tunai {liquid} anda hanya cukup untuk kira-kira {months_covered} bulan daripada "
                     "perbelanjaan bulanan {spending}. Sasarkan sekitar 6 bulan.",
        "savings_rate": "Anda menyimpan {monthly_saving} sebulan, iaitu hanya {rate} daripada pendapatan {income} "
                        "anda. Peraturan asas yang lazim ialah menyimpan sekitar 20%.",
        "protection": "Perlindungan perubatan atau kemalangan anda masih ada kekurangan, jadi satu kejadian buruk "
                      "boleh menjejaskan simpanan anda dengan teruk.",
        "protection_neither": "Anda tiada perlindungan perubatan atau kemalangan, jadi satu kejadian buruk (sakit "
                              "atau kemalangan) boleh menghabiskan simpanan anda.",
        "protection_medical": "Anda ada perlindungan perubatan tetapi tiada perlindungan kemalangan, jadi satu "
                              "kemalangan serius masih boleh menjejaskan simpanan anda dengan teruk.",
        "protection_accident": "Anda ada perlindungan kemalangan tetapi tiada perlindungan perubatan, jadi bil "
                               "hospital akibat penyakit boleh menghabiskan simpanan anda.",
        "cashflow_noincome": "Anda berbelanja {spending} sebulan tetapi tiada pendapatan, jadi anda kekurangan "
                             "{shortfall} setiap bulan.",
        "debt_noincome": "Bayaran hutang mengambil {payments} sebulan dan anda tiada pendapatan untuk membayarnya.",
        "savings_rate_noincome": "Anda tiada pendapatan, jadi belum ada kadar simpanan untuk dibincangkan. Apabila "
                                 "wang mula masuk, menyimpan sebahagiannya setiap bulan ialah tabiat yang perlu "
                                 "dibina.",
        "tax_epf": "Perkara yang masih perlu diselesaikan: {todo}.",
        "trim_rent": "Kurangkan kos sewa atau perumahan daripada {from} kepada {to} sebulan, jimat {amount}.",
        "trim_food": "Kurangkan perbelanjaan makanan daripada {from} kepada {to} sebulan, jimat {amount}.",
        "trim_transport": "Kurangkan kos pengangkutan daripada {from} kepada {to} sebulan, jimat {amount}.",
        "trim_phone_internet": "Tukar ke pelan telefon atau internet yang lebih murah, daripada {from} kepada "
                               "{to} sebulan (jimat {amount}).",
        "trim_subscriptions": "Batalkan langganan yang jarang digunakan: daripada {from} kepada {to} sebulan, "
                              "jimat {amount}.",
        "trim_family_support": "Berbincang dengan keluarga untuk jumlah bulanan yang lebih kecil, daripada {from} "
                               "kepada {to} (jimat {amount}).",
        "trim_other": "Kurangkan perbelanjaan lain daripada {from} kepada {to} sebulan, jimat {amount}.",
        "raise_saving": "Simpan {amount} lebih setiap bulan (daripada {from} kepada {to}).",
        "boost_income": "Tambah pendapatan sampingan sebanyak {amount} sebulan (daripada {from} kepada {to}) "
                        "melalui kerja sampingan, kenaikan gaji atau kerja yang lebih baik.",
        "start_medical_cover": "Dapatkan perlindungan perubatan asas supaya satu bil hospital tidak menghabiskan "
                               "simpanan anda. Ini menambah premium bulanan, jadi pastikan anda mampu.",
        "start_accident_cover": "Dapatkan perlindungan kemalangan asas supaya satu kemalangan serius tidak "
                                "menghabiskan simpanan anda. Ini menambah premium bulanan, jadi pastikan anda "
                                "mampu.",
        "catch_up_missed_payments": "Selesaikan dahulu bayaran tertunggak anda ({count} setakat ini) untuk "
                                    "mengelakkan caj lewat dan kesan buruk pada rekod kredit anda.",
        "join_epf": "Mula mencarum KWSP supaya anda membina simpanan persaraan. Ini menambah caruman bulanan "
                    "yang ditolak daripada gaji anda.",
        "file_tax": "Jika pendapatan tahunan anda melebihi paras minimum untuk memfailkan cukai, failkan borang "
                    "cukai pendapatan anda.",
        "shortfall_cut": "Ini mengurangkan kekurangan bulanan anda sebanyak {amount}.",
        "claim_reliefs": "Tuntut pelepasan cukai yang anda layak, contohnya gaya hidup atau perubatan, untuk "
                         "mengurangkan cukai anda.",
    },
    "zh": {
        "disclaimer": "仅为估算，不构成财务或税务建议。",
        "ask_unavailable": "我现在没办法回答这个问题。上面的分数和行动计划仍然有效。",
        "summary": "你的风险分数是 {total}（满分 100），属于{label}。{advice}",
        "label_Low": "低风险", "label_Moderate": "中等风险", "label_High": "高风险", "label_Critical": "危急",
        "advice_Low": "你目前的财务状况相当安全。继续保持，再处理下面几个小问题就更好了。",
        "advice_Moderate": "你有些方面做得不错，但还有几个漏洞，一旦出状况可能会让你吃亏。",
        "advice_High": "你的财务压力不小。请先解决下面的主要问题。",
        "advice_Critical": "你的财务正处于危险中。请马上从行动计划的第一步开始。",
        "join_sep": "、", "join_last": "和",
        "w_epf": "开始缴纳公积金", "w_tax": "申报所得税", "w_relief": "申请税务减免",
        "cashflow": "你每月开销 {spending}，收入 {income}，开销占收入的 {ratio}。最好控制在 70% 以下。",
        "cashflow_deficit": "你每月开销 {spending}，但收入只有 {income}，每个月都缺 {shortfall}"
                            "（开销占收入的 {ratio}）。",
        "debt": "每月还债 {payments}，占你 {income} 收入的 {ratio}。PIDM 建议还债支出控制在收入的 30% 至 40% 以内。",
        "debt_drivers": "你的还债支出占收入的比例还算合理（{ratio}），但{drivers}，这会提高你的风险。",
        "debt_rate_only": "你的还债支出占收入的比例还算合理（{ratio}），但有一笔债务的年利率高达 {max_rate}。"
                          "请先还清利息最高的那笔债，再考虑多存钱。",
        "debt_driver_missed": "你有逾期未还的款项（目前共 {missed_payments} 次）",
        "debt_driver_rate": "有一笔债务的年利率高达 {max_rate}",
        "drv_join": "，并且",
        "debt_missed": "你有逾期未还的款项（目前共 {missed_payments} 次），请先补上。",
        "debt_rate": "你的最高年利率是 {max_rate}，建议优先还清这笔债。",
        "emergency": "你的现金 {liquid}，只够支付约 {months_covered} 个月的开销（每月 {spending}）。"
                     "目标是大约 6 个月。",
        "savings_rate": "你每月存 {monthly_saving}，只占 {income} 收入的 {rate}。一般的经验法则是存下约 20%。",
        "protection": "你的医疗或意外保障还有缺口，一次突发状况就可能重创你的积蓄。",
        "protection_neither": "你没有医疗或意外保障，一旦生病或出意外，积蓄可能一下子就花光。",
        "protection_medical": "你有医疗保障，但没有意外保障，一次严重的意外仍可能重创你的积蓄。",
        "protection_accident": "你有意外保障，但没有医疗保障，生病住院的账单可能会耗尽你的积蓄。",
        "cashflow_noincome": "你每月开销 {spending}，但目前没有收入，每个月都缺 {shortfall}。",
        "debt_noincome": "每月还债 {payments}，而你目前没有收入来支付。",
        "savings_rate_noincome": "你目前没有收入，所以还谈不上储蓄率。等有收入后，每月存下其中一部分是要养成的习惯。",
        "tax_epf": "还有待处理的事项：{todo}。",
        "trim_rent": "把房租或住房开销从每月 {from} 降到 {to}，每月省 {amount}。",
        "trim_food": "把饮食开销从每月 {from} 降到 {to}，每月省 {amount}。",
        "trim_transport": "把交通开销从每月 {from} 降到 {to}，每月省 {amount}。",
        "trim_phone_internet": "改用更便宜的手机或网络配套，从每月 {from} 降到 {to}，每月省 {amount}。",
        "trim_subscriptions": "取消很少使用的订阅，每月从 {from} 降到 {to}，省 {amount}。",
        "trim_family_support": "和家人商量，把每月给家里的钱从 {from} 减到 {to}，每月少给 {amount}。",
        "trim_other": "减少其他开销，从每月 {from} 降到 {to}，每月省 {amount}。",
        "raise_saving": "每月多存 {amount}（从 {from} 提高到 {to}）。",
        "boost_income": "每月多赚 {amount} 的副业收入（从 {from} 增加到 {to}），可以靠副业、加薪或换更好的工作。",
        "start_medical_cover": "购买基本医疗保障，这样一张医院账单就不会耗尽你的积蓄。这会增加每月的保费，请先确认自己负担得起。",
        "start_accident_cover": "购买基本意外保障，这样一次严重意外就不会耗尽你的积蓄。这会增加每月的保费，请先确认自己负担得起。",
        "catch_up_missed_payments": "先补上逾期未还的款项（目前共 {count} 次），避免更多罚款和对信用记录的不良影响。",
        "join_epf": "开始缴纳公积金（EPF），为退休慢慢存下一笔钱。这会增加每月从你薪水中扣除的缴款。",
        "file_tax": "如果你的全年收入超过报税门槛，请申报你的所得税。",
        "shortfall_cut": "这样每月的缺口可减少 {amount}。",
        "claim_reliefs": "申请你符合资格的税务减免，例如生活方式或医疗减免，以减少税款。",
    },
}
