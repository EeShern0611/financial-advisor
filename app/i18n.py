"""Explanation text (English only). Placeholders are filled from Problem.metrics and Action.params
(see app/ai.py `_fields`); money values already carry the "RM" prefix, percentages the "%" sign.
Disclaimer wording matches web/app.js STRINGS. Benchmarks quoted (6 months, 30-40% DSR, 20% saving) come from
data/rules.json and the PIDM pages in sources/."""

TEXT = {
    "disclaimer": "Estimate only, not financial or tax advice.",
    "ask_unavailable": "I can't answer that right now. Your score and plan above still apply.",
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
    "debt_driver_uncovered": "some of your repayments do not even cover the monthly interest, so those debts keep growing",
    "drv_join": " and ",
    "debt_missed": " You have missed payments ({missed_payments} so far), so catch up on those first.",
    "debt_uncovered": " Some of your repayments do not even cover the monthly interest, so those debts keep growing; pay more than the interest first.",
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
}
