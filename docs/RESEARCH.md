# AllTrack: Research Review

What the science says about the menstrual cycle, training, nutrition and tracking, and what that means for the app.

*Status: first draft, 29 Nov 2026. Based on abstracts and summaries of the papers listed under References. Before the public release, every figure must be checked against the full text and the content reviewed by a gynecologist or sports-medicine professional.*

---

## Evidence badges

Every tip in the app carries one of these badges and links to its source.

| Badge | Meaning |
|---|---|
| 🟢 **Strong** | Consistent results from large or high-quality studies, or established clinical guidelines |
| 🟡 **Moderate** | Several trials point the same way, but they are small or of mixed quality |
| 🟠 **Weak / emerging** | Small studies, conflicting results or expert opinion. Shown as "might help, try it and see" |
| 🔴 **Not supported** | Popular claim that the evidence does not back. Shown only as a myth-buster |

---

## 1. Cycle basics and predictions

### What counts as normal 🟢
- FIGO, the international gynecology federation, defines normal cycle frequency (first day of one period to first day of the next) as **24–38 days**.
- Its regularity measure is the gap between your shortest and longest cycle:
  - **regular** if the gap is ≤ 7 days at ages 26–41,
  - **regular** if the gap is ≤ 9 days at ages 18–25 and 42–45.
- For practical purposes, normal variation can also be expressed as average length **± 4 days**.

**In the app:** the cycle-health check and the "back to regular" tracker use exactly these thresholds.

### Cycles vary more than people think 🟢
- An analysis of **612,613 cycles from 124,648 women** (Bull et al., 2019):
  - Mean cycle length was **29.3 days**. Only about 13% of cycles were 28 days.
  - The first phase (follicular, up to ovulation) averaged 16.9 days and varied widely (10–30).
  - The second phase (luteal, after ovulation) averaged **12.4 days** and was much more stable (7–17).
- Cycle length shortens slightly with age, and variability is higher in people with a BMI over 35.
- *Caveat: the study was funded by Natural Cycles and used data from that app's users.*

**In the app:**
- Next period is shown as a **likely range** (e.g., "Dec 12–16") instead of one date. The range narrows as more cycles are logged.
- Once ovulation is confirmed (LH test or temperature rise), the app predicts the next period from ovulation day plus your personal luteal length. That is much more accurate.

### Calendar-only ovulation prediction is unreliable 🟢
- In LH-confirmed cycles, the tested apps predicted the actual ovulation day **at best 21% of the time** (Johnson et al., 2018). Ovulation day varies a lot even for the same cycle length.
- For only about **30% of women** does the fertile window fall entirely within the days that clinical guidelines identify. Its timing can be unpredictable even in regular cycles (Wilcox et al., 2000).
- A comparison of 10 popular period apps found they gave conflicting period, ovulation and fertile-window dates. Many assume a textbook 28-day cycle (Worsfold et al., 2021).

**In the app:**
- Without LH tests or temperature data, the fertile window is shown as a wide, clearly labeled **estimate**.
- Users who log LH tests or temperature (manual, or from a watch that measures it) get a confirmed ovulation marker.

### The fertile window 🟢
- Conception occurred only when sex happened during a **6-day window ending on ovulation day**.
- The chance of conception per cycle rose from about 10% (5 days before ovulation) to about 33% (on ovulation day) (Wilcox et al., 1995).

**In the app:**
- The "high fertility" notice covers the estimated 6-day window plus a safety margin.
- It is **never** shown as a "safe day". AllTrack is not a contraceptive, and marketing it as one would require certification as a medical device under EU MDR.

### Temperature and wearables 🟡
- Wrist skin temperature, measured with a fertility bracelet, detected ovulation more sensitively than oral morning temperature (BBT):
  - sensitivity 0.62 vs 0.23,
  - but it also had more false positives (8.8% vs 3.6%),
  - and the positive predictive value was about the same, around 85–86% (Zhu et al., 2021, JMIR).
- BBT only shows ovulation **after** it has happened. Urine LH tests are the common reference standard for predicting it.
- Resting heart rate and skin temperature rise in the mid-to-late luteal phase, and HRV tends to fall (Oura ring study, 2022; Shilaih et al., about +3.8 bpm in the mid-luteal phase).

**In the app:**
- Temperature and resting-HR trends are used to confirm ovulation after the fact.
- The readiness score adjusts for cycle phase (see section 3).

---

## 2. After stopping the pill

### Fertility comes back quickly 🟢
- Pooled across 22 studies (14,884 women), **83.1%** of women who stopped contraception became pregnant within 12 months. Contraceptive use did not meaningfully delay fertility (Girum & Wasie, 2018).
- Former pill users may see a short delay in the first months, but it is temporary (Barnhart & Schreiber, 2009).
- **Ovulation and pregnancy can happen in the very first cycle after stopping.**

### When to see a doctor 🟢 (clinical convention)
- No period for **3 months or more** counts as secondary amenorrhea and is the usual threshold for seeing a doctor. Pregnancy should be ruled out first.
- Consumer health sources differ, with some saying 4–6 weeks and others up to 6 months. 3 months is the most common cutoff.

### "Back to regular" tracker (in the app)
- Starts from the date of the last pill.
- Labels cycles 1–3 as "settling". Irregularity during this time is expected and is explained to the user.
- From cycle 3 on, it compares cycles against the FIGO thresholds and shows a status: **settling → regular** or **worth a check-up**.
- Doctor alerts:
  - no period 90 days after the last pill or the last period,
  - cycles repeatedly shorter than 24 or longer than 38 days,
  - very heavy bleeding (see section 4).
- Shows a pregnancy-test prompt when a period is late.

---

## 3. Exercise across the cycle

### Performance barely changes across the cycle 🟢
- In a meta-analysis of 78 studies (McNulty et al., 2020):
  - performance was **trivially** lower in the early follicular phase (the period days),
  - the evidence was rated **low quality**,
  - the authors conclude general phase-based exercise guidelines are *not* warranted, and recommend a **personalised** approach.
- An umbrella review found **no influence** of cycle phase on acute strength, or on long-term strength and muscle gains from resistance training (Colenso-Semple et al., 2023).
- One expert opinion piece argues follicular-phase-focused strength training may be superior (Kissow et al., 2022). This is contested 🟠.
- Pill users showed slightly lower performance on average than non-users, but the effect was trivial (Elliott-Sale et al., 2020).

### 🔴 Myth: "cardio (or any workout) is bad during phase X"
No good evidence supports banning any type of exercise in any phase. The app will never label a workout as "forbidden" because of cycle phase.

### Exercise helps period pain 🟡
- A Cochrane review (12 trials, 854 women) found exercise may substantially reduce period pain, about 25 mm less on a 100 mm pain scale. The evidence quality was low.
- Most programs used about **3 sessions a week, 45–60 minutes** (Armour et al., 2019).

**In the app:** on cramp days, gentle movement (walking, yoga, stretching, easy cardio) is suggested as an option, never forced.

### How workout suggestions work (in the app)
1. **Your symptoms first.** If you log "cramps 7/10, tired", you get a gentler suggestion. If you feel great on day 2, you train normally.
2. **Readiness from watch data,** if you have one: sleep, resting heart rate and HRV compared with *your own* average **for that cycle phase**. Resting HR naturally rises a few beats in the luteal phase, and most apps wrongly read that as poor recovery.
3. **Your patterns.** After 2–3 cycles: "your best runs tend to be days 8–13".
4. **Optional experiment mode** 🟠: schedule heavy strength sessions in the follicular phase, clearly labeled as emerging evidence.
5. **Heat and the luteal phase:** core temperature is higher after ovulation, so the app reminds you to drink water during hot or long workouts in that phase. *(Citation to add.)*

---

## 4. Nutrition across the cycle

### Energy needs are slightly higher in the luteal phase 🟡
- Resting metabolic rate was slightly higher in the luteal phase across 26 studies (Benton et al., 2020). The effect was small and not significant in studies from 2000 onward.
- Energy intake was on average about **168 kcal/day higher** in the luteal phase than in the follicular phase (meta-analysis, *Nutrition Reviews*, 2025). The studies had methodological weaknesses.

**In the app (food tracker):**
- Optional "luteal flex": the daily calorie target can rise by about 100–150 kcal in the luteal phase, so cravings don't feel like failure.
- For fat-loss goals, the app explains that the weekly total is what matters.

### Iron when bleeding is heavy 🟢
- Women with heavy menstrual bleeding lose about **5–6 times more iron** per cycle. In one study, about 30% of women with heavy bleeding had iron deficiency.
- Heavy bleeding is often underdiagnosed.

**In the app:**
- On logged heavy-flow days, the app suggests iron-rich meals and recipes, paired with vitamin C to improve absorption.
- If heavy flow repeats over several cycles, it suggests asking a doctor for a ferritin test. *(Vitamin C/iron absorption citation to add.)*

### PMS
- **Calcium** 🟡: a large RCT (497 women, 1200 mg/day for 3 months) significantly reduced total PMS symptoms (Thys-Jacobs et al., 1998). Food sources: dairy, fortified plant milks, tofu, leafy greens.
- **Vitamin B6** 🟠: trials are split about half and half. High doses over long periods can cause nerve damage, so the app never suggests high doses.
- **Magnesium** 🟠: mixed, insufficient evidence.
- **Zinc** 🟠: positive for psychological PMS symptoms in a recent review.

### Period pain
- **Omega-3 fatty acids** 🟡: two meta-analyses found reduced pain. One rated the effect mild, the other large. Doses were 300–1800 mg/day over 2–3 months, studies were of mixed quality, and supplements were well tolerated. Food sources: oily fish, walnuts, flax, chia.

### 🔴 Not supported (myth-buster cards)
- **"Seed cycling"** (different seeds in each phase to "balance hormones"): no clinical trials identified. *(To be confirmed with a dedicated search.)*
- **Phase-specific "hormone-balancing" diets:** a systematic review found insufficient evidence for PMS-specific diets.

### Supplements
- AllTrack reminds you to take supplements *you* choose.
- It only *suggests* supplements with 🟡 or 🟢 evidence, always with "check with your doctor or pharmacist", and never in doses above established upper limits.

---

## 5. Wearable data access (technical research)

| Source | How AllTrack gets the data | Notes |
|---|---|---|
| iPhone (steps, sleep), Apple Watch, Garmin, Oura… | **Apple Health (HealthKit)** | Garmin and many others can sync into Apple Health. Requires a development build ($99/year Apple developer account). |
| Android phones and watches | **Health Connect** | Standard on modern Android. |
| **Fitbit** | **Google Health API** | The legacy Fitbit Web API was shut down in autumn 2026. The new API uses Google sign-in, requires each user to consent again, and its scopes are classed as "Restricted", which means Google requires a **privacy and security review** before publishing. Fitbit does not write to Apple Health on iPhone. |
| No watch | Manual logging, plus phone step counts | Everything works without a watch. |

**Consequence:** Fitbit support needs extra time and a Google security review before public launch. It is planned for stage 3.

---

## 6. Limitations of this review
- Many cycle studies are small, use self-reported phases, and include mostly young, healthy, regularly cycling women.
- This draft was compiled from abstracts and research summaries. Before publication, figures must be checked against full texts, and the open citations (marked *citation to add*) must be filled in.
- AllTrack gives general wellness information, **not medical advice or contraception**. Before launch, a medical advisor should review the content.

---

## 7. Calorie & protein plan

### Daily energy needs 🟢
- Resting energy is estimated with the **Mifflin–St Jeor equation**: 10 × weight (kg) + 6.25 × height (cm) − 5 × age, then −161 for women or +5 for men (Mifflin et al., 1990).
- A systematic review found it the most accurate common equation for healthy adults, both with and without obesity (Frankenfield et al., 2005).
- The result is multiplied by an activity factor: 1.2 sitting, 1.375 light, 1.55 active, 1.725 very active.

### Weight-loss pace 🟡
- **Deficit:** the plan subtracts about 7,700 kcal per kg of the weekly goal: 275 kcal/day for 0.25 kg/week and 550 kcal/day for 0.5 kg/week.
- **Caveat:** this classic rule overestimates long-term weight loss, because the body adapts (Hall et al., 2011). The app treats it as a starting point and does not promise results.
- **Floor:** the target never goes below **1,200 kcal/day for women** (1,500 for men). That is the lower end of guideline diets used without medical supervision (Jensen et al., 2013 AHA/ACC/TOS guideline).
- **Underweight:** for people with a BMI under 18.5, the app refuses a weight-loss deficit and suggests talking to a doctor.

### Protein 🟢
- Gains in muscle mass from resistance training plateau at about **1.6 g protein per kg body weight per day** (Morton et al., 2018 meta-analysis).
- The International Society of Sports Nutrition recommends 1.4–2.0 g/kg for active people (Jäger et al., 2017).
- **In the app:**
  - 1.6 g/kg when losing or gaining weight,
  - 1.4 g/kg when maintaining,
  - for higher body weights, calculated from the weight at a BMI of 25, so the target stays realistic.
- Fat is set at 30% of calories, and carbohydrates make up the rest.

### Cycle-aware option 🟡
- Optional **+100 kcal in the luteal phase**, based on the small rise in resting energy use and appetite in that phase (section 4: Benton 2020, Nutrition Reviews 2025).

### Workout calories 🟠
- Calories burned can be added to the daily budget, as in common apps.
- When no number is entered, the app estimates calories from MET values. That is a rough estimate, and wearable data (next version) will be more accurate.

### Safety wording
- The plan is labeled as an estimate.
- It advises seeing a doctor or dietitian when pregnant or breastfeeding, with medical conditions, or with a history of eating disorders.

### References (section 7)
- Mifflin MD, St Jeor ST, et al. *A new predictive equation for resting energy expenditure in healthy individuals.* Am J Clin Nutr. 1990;51(2):241–247.
- Frankenfield D, Roth-Yousey L, Compher C. *Comparison of predictive equations for resting metabolic rate in healthy nonobese and obese adults: a systematic review.* J Am Diet Assoc. 2005;105(5):775–789.
- Hall KD, et al. *Quantification of the effect of energy imbalance on bodyweight.* Lancet. 2011;378(9793):826–837.
- Jensen MD, et al. *2013 AHA/ACC/TOS Guideline for the Management of Overweight and Obesity in Adults.* Circulation. 2014;129(25 Suppl 2):S102–S138.
- Morton RW, et al. *A systematic review, meta-analysis and meta-regression of the effect of protein supplementation on resistance training-induced gains in muscle mass and strength in healthy adults.* Br J Sports Med. 2018;52(6):376–384.
- Jäger R, et al. *International Society of Sports Nutrition Position Stand: protein and exercise.* J Int Soc Sports Nutr. 2017;14:20.

*These section 7 references were added from memory of the literature. Like the rest of this draft, they must be checked against the full texts before the public release.*

---

## References

1. McNulty KL, Elliott-Sale KJ, et al. *The Effects of Menstrual Cycle Phase on Exercise Performance in Eumenorrheic Women: A Systematic Review and Meta-Analysis.* Sports Med. 2020;50:1813–1827. https://pmc.ncbi.nlm.nih.gov/articles/PMC7497427/
2. Colenso-Semple LM, D'Souza AC, Elliott-Sale KJ, Phillips SM. *Current evidence shows no influence of women's menstrual cycle phase on acute strength performance or adaptations to resistance exercise training.* Front Sports Act Living. 2023;5:1054542. https://pmc.ncbi.nlm.nih.gov/articles/PMC10076834/
3. Kissow J, et al. *Effects of Follicular and Luteal Phase-Based Menstrual Cycle Resistance Training on Muscle Strength and Mass.* Sports Med. 2022;52:2813–2819. https://link.springer.com/10.1007/s40279-022-01679-y
4. Elliott-Sale KJ, et al. *The Effects of Oral Contraceptives on Exercise Performance in Women: A Systematic Review and Meta-analysis.* Sports Med. 2020. https://irep.ntu.ac.uk/id/eprint/41201
5. Bull JR, Rowland SP, et al. *Real-world menstrual cycle characteristics of more than 600,000 menstrual cycles.* npj Digit Med. 2019;2:83. https://pmc.ncbi.nlm.nih.gov/articles/PMC6710244
6. FIGO 2018 menstrual parameters, as summarised in: Merck Manual Professional, *Normal Menstrual Parameters*. https://www.merckmanuals.com/professional/multimedia/table/normal-menstrual-parameters ; StatPearls, *Physiology, Menstrual Cycle*. https://www.ncbi.nlm.nih.gov/books/NBK500020
7. Johnson S, Marriott L, Zinaman M. *Can apps and calendar methods predict ovulation with accuracy?* Curr Med Res Opin. 2018;34(9):1587–1594. https://www.tandfonline.com/doi/10.1080/03007995.2018.1475348
8. Worsfold L, Marriott L, Johnson S, Harper JC. *Period tracker applications: What menstrual cycle information are they giving women?* Womens Health. 2021. https://pmc.ncbi.nlm.nih.gov/articles/PMC8504278
9. Wilcox AJ, Weinberg CR, Baird DD. *Timing of sexual intercourse in relation to ovulation.* N Engl J Med. 1995;333:1517–1521.
10. Wilcox AJ, Dunson D, Baird DD. *The timing of the "fertile window" in the menstrual cycle: day specific estimates from a prospective study.* BMJ. 2000;321:1259. https://www.bmj.com/lookup/volpage/321/1259
11. Zhu TY, et al. *The Accuracy of Wrist Skin Temperature in Detecting Ovulation Compared to Basal Body Temperature.* J Med Internet Res. 2021;23(6):e20710. https://pmc.ncbi.nlm.nih.gov/articles/PMC8238491/
12. Alzueta E, et al. *Tracking sleep, temperature, heart rate, and daily symptoms across the menstrual cycle with the Oura ring in healthy women.* Int J Womens Health. 2022. https://pmc.ncbi.nlm.nih.gov/articles/PMC9005074
13. Shilaih M, et al. *Pulse rate measurement during sleep using wearable sensors, and its correlation with the menstrual cycle phases.* https://pmc.ncbi.nlm.nih.gov/articles/PMC5431053
14. Girum T, Wasie A. *Return of fertility after discontinuation of contraception: a systematic review and meta-analysis.* Contracept Reprod Med. 2018;3:9. https://pmc.ncbi.nlm.nih.gov/articles/PMC6055351
15. Barnhart KT, Schreiber CA. *Return to fertility following discontinuation of oral contraceptives.* Fertil Steril. 2009. https://pubmed.ncbi.nlm.nih.gov/19268187/
16. Cleveland Clinic. *Amenorrhea.* https://my.clevelandclinic.org/health/diseases/3924-amenorrhea
17. Armour M, et al. *Exercise for dysmenorrhoea.* Cochrane Database Syst Rev. 2019;9:CD004142. https://www.cochrane.org/CD004142
18. Benton MJ, Hutchins AM, Dawes JJ. *Effect of menstrual cycle on resting metabolism: A systematic review and meta-analysis.* PLoS One. 2020;15(7):e0236025. https://pmc.ncbi.nlm.nih.gov/articles/PMC7357764
19. *The Effect of the Menstrual Cycle on Energy Intake: A Systematic Review and Meta-analysis.* Nutr Rev. 2025. https://pubmed.ncbi.nlm.nih.gov/39008822/
20. Iron deficiency and heavy menstrual bleeding. Adv Ther. 2020. https://link.springer.com/10.1007/s12325-020-01564-y ; https://pmc.ncbi.nlm.nih.gov/articles/PMC7695235
21. Thys-Jacobs S, Starkey P, Bernstein D, Tian J. *Calcium carbonate and the premenstrual syndrome.* Am J Obstet Gynecol. 1998;179(2):444–452.
22. Supplements for PMS: Whelan AM, Jurgens TM, Naylor H. *Herbs, vitamins and minerals in the treatment of premenstrual syndrome: a systematic review.* Can J Clin Pharmacol. 2009 (calcium, B6, magnesium; *full reference to verify*); calcium trial: https://pubmed.ncbi.nlm.nih.gov/19574172/ ; recent supplement review: https://pmc.ncbi.nlm.nih.gov/articles/PMC11723155/
23. Omega-3 and primary dysmenorrhea meta-analyses: Eur J Clin Pharmacol 2022, https://pubmed.ncbi.nlm.nih.gov/35059756/ ; Nutr Diet 2023, https://pubmed.ncbi.nlm.nih.gov/37545015/
24. Google. *About the Google Health API* (Fitbit Web API migration). https://developers.google.com/health/about ; Fitbit developer notice: https://dev.fitbit.com/build/
