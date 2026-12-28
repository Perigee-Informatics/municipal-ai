"""Fictional baseline survey of school-age children in Dadeldhura district, for the AI for CSOs
data analytics session (Session 9, M12 / Ex 9).

    python3 tests/workshop/data-gen/gen_dadeldhura_baseline.py

Writes public/workshop/cso/data/dadeldhura-baseline-2083-raw.csv (UTF-8 with BOM, so Excel shows
Nepali text) and prints the facilitator key: the planted problems with their counts, and the main
results after the reference clean-up (clean() below). Seeded, so every run gives the same file.

Everything here is invented: names, codes, schools and figures. No real child is in this data.
"""
import csv, os, random, re
from collections import Counter, defaultdict

random.seed(2083)
OUT = os.path.join(os.path.dirname(__file__), "../../../public/workshop/cso/data/dadeldhura-baseline-2083-raw.csv")

# The seven local levels of Dadeldhura: (standard name, wards, remoteness 0 = district HQ … 1 = remote,
# spelling variants the enumerators used).
LL = [
    ("Amargadhi Municipality", 11, 0.1, ["Amargadhi", "amargadhi", "Amargadi", "अमरगढी", "Amargadhi Nagarpalika", "Amargadhi "]),
    ("Parshuram Municipality", 12, 0.35, ["Parshuram", "Parsuram", "Parashuram", "parshuram", "परशुराम"]),
    ("Aalitaal Rural Municipality", 8, 0.8, ["Alital", "Aalital", "aalitaal", "Aalitaal RM", "आलिताल"]),
    ("Ajaymeru Rural Municipality", 6, 0.6, ["Ajaymeru", "Ajayameru", "ajaymeru", "अजयमेरु"]),
    ("Bhageshwar Rural Municipality", 5, 0.75, ["Bhageshwar", "Bhageshwor", "Bhageswar", "भागेश्वर"]),
    ("Ganayapdhura Rural Municipality", 5, 0.9, ["Ganyapdhura", "Gangyapdhura", "Ganayapdhura", "गन्यापधुरा"]),
    ("Nawadurga Rural Municipality", 5, 0.7, ["Navadurga", "Naw Durga", "Nawadurga", "nawadurga", "नवदुर्गा"]),
]
LL_WEIGHT = [0.24, 0.22, 0.12, 0.11, 0.09, 0.09, 0.13]

FIRST_G = ["Sita", "Gita", "Kamala", "Sarita", "Anjali", "Pooja", "Sunita", "Laxmi", "Basanti", "Kalpana", "Manisha", "Dipa",
           "Radha", "Parbati", "Sabina", "Asmita", "Nirmala", "Bimala", "Janaki", "Rekha", "Puja", "Sushma", "Durga", "Ganga"]
FIRST_B = ["Ram", "Hari", "Krishna", "Bikram", "Suresh", "Ramesh", "Dinesh", "Prakash", "Kamal", "Naresh", "Bhupendra", "Gopal",
           "Rajendra", "Santosh", "Ganesh", "Dipak", "Mahesh", "Lalit", "Prem", "Bishnu", "Janak", "Kishor", "Arjun", "Hem"]
LAST = ["Bhatta", "Joshi", "Awasthi", "Bista", "Saud", "Ayer", "Dhami", "Kunwar", "Chand", "Pant", "Bohara", "Bhandari",
        "Negi", "Rawal", "Thagunna", "Bam", "Mahara", "Ojha", "Kathayat", "Dhanuk", "Malla", "Deuba", "Rokaya", "Khadka"]
SOCIAL = [("Brahmin/Chhetri", 0.58), ("Dalit", 0.24), ("Janajati", 0.13), ("Other", 0.05)]
MOTHER_EDU = ["None", "Basic (1-8)", "Secondary (9-12)", "Higher"]
REASONS = ["Distance to school", "Household or farm work", "Cannot afford costs", "Illness", "Looking after siblings",
           "Failed exam", "Migrated with family", "Early marriage", "Not interested", "Disability / no support"]
REASON_VARIANTS = {"Distance to school": ["distance", "School too far", "Distance", "दूरी"],
                   "Household or farm work": ["Housework", "farm work", "घरको काम", "Household work"],
                   "Cannot afford costs": ["No money", "cost", "Cannot afford"]}
READ = ["None", "Letter", "Word", "Paragraph", "Story"]
MATH = ["None", "Number recognition", "Addition", "Subtraction", "Division"]
ENUM = ["E%02d" % i for i in range(1, 13)]

def pick(pairs):
    r, acc = random.random(), 0
    for v, w in pairs:
        acc += w
        if r < acc: return v
    return pairs[-1][0]

def clamp(x, lo, hi): return max(lo, min(hi, x))

# ---------------------------------------------------------------- clean records (the truth)
def make_child(i):
    k = random.choices(range(7), LL_WEIGHT)[0]
    name, wards, remote, _ = LL[k]
    sex = "Girl" if random.random() < 0.5 else "Boy"
    age = random.randint(5, 16)
    social = pick(SOCIAL)
    disability = random.random() < 0.045
    # Enrolment: lower for older children, remote places, Dalit girls, children with disability.
    p_out = 0.03 + 0.16 * remote * (age >= 12) + 0.05 * (age >= 14)
    if social == "Dalit": p_out += 0.04 + (0.14 if sex == "Girl" and age >= 12 else 0)
    if disability: p_out += 0.25
    enrolled = random.random() > p_out
    grade = clamp(age - 4 + random.choice([-1, 0, 0, 0, -1, -2]), 1, 10) if enrolled else None
    travel = int(clamp(random.gauss(15 + 70 * remote, 12 + 15 * remote), 3, 150))
    school_days = 24
    if enrolled:
        base = 21.5 - 6 * remote - (travel > 60) * 2.5 - disability * 3
        attended = int(clamp(round(random.gauss(base, 3.5)), 0, school_days))
    else:
        attended = None
    mig = random.random() < 0.30 + 0.25 * remote
    work = 0
    if age >= 8:
        work = int(clamp(random.gauss(3 + 8 * remote + (0 if enrolled else 14) + (2 if mig else 0), 4), 0, 50))
    if enrolled:
        g = grade
        lvl = clamp(int(round(g / 2.2 + random.gauss(0.6 - 1.3 * remote, 1.0))), 0, 4)
        mlv = clamp(int(round(g / 2.4 + random.gauss(0.5 - 1.2 * remote, 1.0))), 0, 4)
    else:
        lvl = clamp(int(round(random.gauss(1.0, 1.0))), 0, 4); mlv = clamp(int(round(random.gauss(0.8, 1.0))), 0, 4)
    reason = ""
    if not enrolled:
        w = [3 + 4 * remote, 4 + 3 * (work > 15), 3, 1, 2 + (sex == "Girl"), 1.5 * (age >= 11), 1 + 2 * mig,
             (1.2 if sex == "Girl" and age >= 14 else 0.05), 1, 8 * disability + 0.1]
        reason = random.choices(REASONS, w)[0]
    elif attended is not None and attended < 15:
        reason = random.choices(REASONS[:5], [3 + 4 * remote, 4, 1, 3, 2])[0]
    return {
        "respondent_id": "DDL-%04d" % i,
        "survey_date_bs": "2083-%02d-%02d" % (random.choice([4, 4, 5, 5, 5]), random.randint(1, 30)),
        "enumerator": random.choice(ENUM),
        "municipality": name,
        "ward": random.randint(1, wards),
        "child_name": (random.choice(FIRST_G) if sex == "Girl" else random.choice(FIRST_B)) + " " + random.choice(LAST),
        "sex": sex,
        "age": age,
        "grade": grade,
        "social_group": social,
        "disability": "Yes" if disability else "No",
        "enrolled": "Yes" if enrolled else "No",
        "school_type": (("Institutional" if random.random() < 0.12 * (1 - remote) + 0.02 else "Community") if enrolled else None),
        "days_attended_last_month": attended,
        "school_days_last_month": school_days if enrolled else None,
        "travel_time_min": travel,
        "main_reason_absent_or_out": reason,
        "nepali_reading_level": READ[lvl],
        "maths_level": MATH[mlv],
        "child_club_member": ("Yes" if random.random() < 0.28 - 0.12 * remote else "No") if enrolled else "No",
        "birth_registered": "Yes" if random.random() < 0.9 - 0.15 * remote else "No",
        "scholarship": ("Yes" if random.random() < (0.55 if social == "Dalit" else 0.12) + 0.3 * (sex == "Girl") * 0.3 else "No") if enrolled else None,
        "mid_day_meal": ("Yes" if grade is not None and grade <= 5 and random.random() < 0.92 else "No") if enrolled else None,
        "household_size": int(clamp(round(random.gauss(5.6 + 0.8 * remote, 1.6)), 2, 14)),
        "mother_education": random.choices(MOTHER_EDU, [0.38 + 0.2 * remote, 0.34, 0.22 - 0.1 * remote, 0.06 - 0.03 * remote])[0],
        "work_hours_per_week": work,
        "parent_migrated": (random.choice(["Yes - India", "Yes - India", "Yes - India", "Yes - Gulf/Malaysia"]) if mig else "No"),
        "remarks": "",
    }

N = 3000
truth = [make_child(i + 1) for i in range(N)]
COLS = list(truth[0].keys())

# ---------------------------------------------------------------- plant the problems
planted = Counter()
rows = [dict(r) for r in truth]
def some(frac, cond=lambda r: True):
    pool = [r for r in rows if cond(r)]
    return random.sample(pool, int(round(len(pool) * frac)))

for r in some(0.22):                                   # municipality written differently
    r["municipality"] = random.choice(next(v for n, _, _, v in LL if n == r["municipality"])); planted["municipality spelling"] += 1
SEXV = {"Girl": ["F", "female", "Female", "girl", "केटी", "G"], "Boy": ["M", "male", "Male", "boy", "केटा", "B"]}
for r in some(0.18):
    r["sex"] = random.choice(SEXV[r["sex"]]); planted["sex coded differently"] += 1
YN = {"Yes": ["Y", "yes", "1", "हो", "YES", "Yes "], "No": ["N", "no", "0", "होइन", "NO"]}
for col, frac in [("enrolled", 0.08), ("child_club_member", 0.06), ("birth_registered", 0.06), ("scholarship", 0.05), ("disability", 0.05)]:
    for r in some(frac, lambda r: r[col] in ("Yes", "No")):
        r[col] = random.choice(YN[r[col]]); planted["yes/no coded differently"] += 1
for r in some(0.10):                                    # dates in other formats
    y, m, d = r["survey_date_bs"].split("-")
    r["survey_date_bs"] = random.choice([f"{y}/{int(m)}/{int(d)}", f"{d}/{m}/{y}", f"{y}.{m}.{d}", f"{int(d)}-{int(m)}-{y}"]); planted["date in another format"] += 1
for r in some(0.004):
    r["survey_date_bs"] = random.choice(["2038-05-12", "2082-04-15", "2083-13-02", "2083-05-35"]); planted["impossible date"] += 1
for r in some(0.012):                                   # age typed as text or with a typo
    a = r["age"]; r["age"] = random.choice([f"{a} yrs", f"{a} years", f"{a}y", f"{a}{a % 10}"]); planted["age as text or typo"] += 1
for r in some(0.006):
    r["age"] = random.choice([0, 1, 2, 3, 21, 25, 45]); planted["age out of range"] += 1
for r in some(0.01, lambda r: r["grade"] is not None):
    g = r["grade"]; r["grade"] = random.choice([f"Class {g}", f"grade {g}", f"{g}th", ["one","two","three","four","five","six","seven","eight","nine","ten"][g-1]]); planted["grade as text"] += 1
for r in some(0.02, lambda r: isinstance(r["days_attended_last_month"], int)):
    r["days_attended_last_month"] = random.choice([25, 26, 28, 30, 31, 42]); planted["attended more days than school was open"] += 1
for r in some(0.03):
    t = r["travel_time_min"]; r["travel_time_min"] = random.choice([f"{t} min", f"{t} minutes", f"{round(t/60,1)} hr" if t >= 45 else f"{t}m", "1 hour" if 50 <= t <= 70 else f"{t} mins"]); planted["travel time as text"] += 1
for r in some(0.04, lambda r: r["main_reason_absent_or_out"] in REASON_VARIANTS):
    r["main_reason_absent_or_out"] = random.choice(REASON_VARIANTS[r["main_reason_absent_or_out"]]); planted["reason written differently"] += 1
for r in some(0.06, lambda r: r["enrolled"] in ("No", "N", "no", "0", "होइन", "NO")):
    r["grade"] = random.randint(3, 8); r["days_attended_last_month"] = random.randint(10, 22); r["school_days_last_month"] = 24
    planted["skip-logic error: out of school but grade and attendance filled"] += 1
skip_err_ids = {r["respondent_id"] for r in rows if r["grade"] is not None and str(r["enrolled"]).strip().lower() in ("no", "n", "0", "होइन")}
for r in some(0.05):                                   # stray spaces and capitals in text
    c = random.choice(["social_group", "mother_education", "nepali_reading_level", "maths_level", "parent_migrated"])
    if isinstance(r[c], str) and r[c]:
        r[c] = random.choice([" " + r[c], r[c] + "  ", r[c].upper(), r[c].lower()]); planted["extra spaces or capitals"] += 1

# missing data: blanks and missing codes, different rates by column
MISS = {"ward": 0.012, "age": 0.018, "social_group": 0.035, "travel_time_min": 0.05, "nepali_reading_level": 0.065,
        "maths_level": 0.07, "household_size": 0.04, "mother_education": 0.09, "work_hours_per_week": 0.055,
        "parent_migrated": 0.03, "birth_registered": 0.02, "disability": 0.015, "sex": 0.006}
CODES = {"ward": ["", "", "99"], "age": ["", "", "99", "NA"], "travel_time_min": ["", "999", "-"], "household_size": ["", "99", "-"],
         "work_hours_per_week": ["", "99", "NA"], "nepali_reading_level": ["", "", "Not tested", "-"], "maths_level": ["", "", "Not tested", "-"],
         "mother_education": ["", "", "Don't know", "NA"], "birth_registered": ["", "Don't know"], "parent_migrated": ["", "NA"]}
true_missing = Counter()
for c, frac in MISS.items():
    for r in some(frac):
        r[c] = random.choice(CODES.get(c, [""])); true_missing[c] += 1
for r in some(0.04):
    r["remarks"] = random.choice(["Guardian absent, child answered", "Child shy, teacher helped", "बुबा भारत गएको",
                                  "Re-visit needed", "Data from school register", "आमाले जवाफ दिनुभयो", "Phone survey"])

# duplicates: 38 exact copies (entered twice), 9 IDs reused for a different child
dups = random.sample(rows, 38)
for r in dups: rows.append(dict(r))
planted["exact duplicate rows"] = 38
reused = random.sample(rows[:N], 9)
for r in reused:
    other = make_child(0); other["respondent_id"] = r["respondent_id"]; rows.append(other)
planted["same ID used for a different child"] = 9
random.shuffle(rows)

def fmt(v): return "" if v is None else str(v)
os.makedirs(os.path.dirname(OUT), exist_ok=True)
with open(OUT, "w", encoding="utf-8-sig", newline="") as f:
    w = csv.DictWriter(f, fieldnames=COLS); w.writeheader()
    for r in rows: w.writerow({k: fmt(r[k]) for k in COLS})

# ---------------------------------------------------------------- reference clean-up (the key)
def norm_ll(v):
    s = str(v).strip().lower()
    for n, _, _, vs in LL:
        if s == n.lower() or s in [x.strip().lower() for x in vs]: return n
    return None
def yn(v):
    s = str(v).strip().lower()
    return "Yes" if s in ("yes", "y", "1", "हो") else "No" if s in ("no", "n", "0", "होइन") else None
def sexn(v):
    s = str(v).strip().lower()
    return "Girl" if s in ("girl", "f", "female", "केटी", "g") else "Boy" if s in ("boy", "m", "male", "केटा", "b") else None
def num(v, lo, hi, codes=("99", "999", "na", "-", "")):
    s = str(v).strip().lower()
    if s in codes: return None
    m = re.match(r"^(\d+(?:\.\d+)?)\s*(hr|hour|hours)?", s)
    if not m: return None
    x = float(m.group(1)) * (60 if m.group(2) else 1)
    return x if lo <= x <= hi else "OUT"
WORDS = {w: i + 1 for i, w in enumerate(["one","two","three","four","five","six","seven","eight","nine","ten"])}

def clean(raw):
    seen, out, log = set(), [], Counter()
    for r in raw:
        key = tuple(fmt(r[c]) for c in COLS)
        if key in seen: log["exact duplicates removed"] += 1; continue
        seen.add(key); out.append(dict(r))
    ids = Counter(r["respondent_id"] for r in out)
    for r in out:
        r["_dup_id"] = ids[r["respondent_id"]] > 1
        r["municipality"] = norm_ll(r["municipality"]); r["sex"] = sexn(r["sex"])
        for c in ("enrolled", "disability", "child_club_member", "birth_registered", "scholarship"): r[c] = yn(r[c])
        a = num(r["age"], 5, 17, ("99", "na", "")) if not re.match(r"^\d{3,}$", str(r["age"])) else "OUT"
        r["age"] = None if a == "OUT" else a
        g = str(r["grade"]).strip().lower()
        g = WORDS.get(g) or (int(re.search(r"\d+", g).group()) if re.search(r"\d+", g) else None)
        r["grade"] = g
        d = num(r["days_attended_last_month"], 0, 24, ("",)); r["days_attended_last_month"] = None if d == "OUT" else d
        t = num(r["travel_time_min"], 1, 240); r["travel_time_min"] = None if t == "OUT" else t
        h = num(r["household_size"], 1, 20); r["household_size"] = h
        if r["enrolled"] == "No": r["grade"] = None; r["days_attended_last_month"] = None
    return out, log

clean_rows, log = clean(rows)
ok = [r for r in clean_rows if not r["_dup_id"]]

def pct(a, b): return f"{100 * a / b:.1f}%" if b else "–"
print("ROWS IN FILE:", len(rows), " columns:", len(COLS))
print("\nPLANTED PROBLEMS"); [print(f"  {k}: {v}") for k, v in planted.items()]
print("  skip-logic error rows:", len(skip_err_ids))
print("\nMISSING (blank or code) by column"); [print(f"  {k}: {v}  ({pct(v, N)})") for k, v in true_missing.most_common()]
print("\nAFTER CLEAN-UP: rows", len(clean_rows), "| rows with a reused ID", sum(r["_dup_id"] for r in clean_rows), "| analysed", len(ok))
tab = defaultdict(lambda: [0, 0])
for r in ok:
    if r["enrolled"] is None or r["municipality"] is None: continue
    for key in (r["municipality"], "District"):
        tab[key][0] += r["enrolled"] == "Yes"; tab[key][1] += 1
print("\nENROLMENT RATE (enrolled / children with an answer)")
for k, (a, b) in sorted(tab.items(), key=lambda x: -x[1][0] / x[1][1]): print(f"  {k}: {a}/{b} = {pct(a, b)}")
sx = defaultdict(lambda: [0, 0])
for r in ok:
    if r["enrolled"] and r["sex"]:
        k = r["sex"] + (" 12-17" if r["age"] and r["age"] >= 12 else " 5-11" if r["age"] else " age?")
        sx[k][0] += r["enrolled"] == "Yes"; sx[k][1] += 1
        if r["social_group"] and r["social_group"].strip().lower() == "dalit":
            sx["Dalit " + r["sex"]][0] += r["enrolled"] == "Yes"; sx["Dalit " + r["sex"]][1] += 1
print("\nENROLMENT BY SEX/AGE/GROUP"); [print(f"  {k}: {pct(a, b)} (n={b})") for k, (a, b) in sorted(sx.items())]
att = defaultdict(lambda: [0, 0])
for r in ok:
    if r["enrolled"] == "Yes" and r["days_attended_last_month"] is not None and r["municipality"]:
        for key in (r["municipality"], "District"):
            att[key][0] += r["days_attended_last_month"]; att[key][1] += 24
print("\nATTENDANCE RATE (days attended / school days)"); [print(f"  {k}: {pct(a, b)}") for k, (a, b) in sorted(att.items(), key=lambda x: -x[1][0] / x[1][1])]
rd = Counter(); n_rd = 0
for r in ok:
    v = str(r["nepali_reading_level"]).strip().capitalize()
    if r["grade"] in (3, 4, 5) and v in READ: rd[v] += 1; n_rd += 1
print("\nREADING LEVEL, GRADES 3-5 (n=%d)" % n_rd); [print(f"  {k}: {pct(rd[k], n_rd)}") for k in READ]
rs = Counter()
for r in ok:
    if r["enrolled"] == "No":
        s = str(r["main_reason_absent_or_out"]).strip().lower()
        for k, vs in REASON_VARIANTS.items():
            if s in [x.lower() for x in vs]: s = k.lower()
        rs[s] += 1
print("\nREASONS OUT OF SCHOOL (n=%d)" % sum(rs.values())); [print(f"  {k}: {v}") for k, v in rs.most_common()]
mg = Counter(str(r["parent_migrated"]).strip() for r in ok)
print("\nPARENT MIGRATED:", dict(mg))

# What the learners see in the missing-data report (after removing exact duplicates):
# real blanks (COUNTBLANK finds these) and missing codes (COUNTBLANK misses these).
dedup, seen = [], set()
for r in rows:
    k = tuple(fmt(r[c]) for c in COLS)
    if k not in seen: seen.add(k); dedup.append(r)
print("\nMISSING REPORT ON", len(dedup), "ROWS: column | blank | code (99, 999, NA, -, Don't know, Not tested) | total")
MCODES = {"99", "999", "na", "-", "don't know", "not tested"}
for c in COLS:
    if c in ("remarks",): continue
    b = sum(fmt(r[c]).strip() == "" for r in dedup)
    k = sum(fmt(r[c]).strip().lower() in MCODES for r in dedup)
    if b or k: print(f"  {c} | {b} | {k} | {b + k} ({100 * (b + k) / len(dedup):.1f}%)")

# The same data as an Excel workbook: dates stay text (Excel would turn 2083-05-23 into a Gregorian
# date), whole numbers are numbers, everything else is exactly as entered. A "Read me" sheet first.
try:
    from openpyxl import Workbook
    from openpyxl.styles import Font, PatternFill
    wb = Workbook(); rm = wb.active; rm.title = "Read me"
    for line in [
        ["Baseline survey of school-age children, Dadeldhura district, Shrawan–Bhadra 2083"],
        ["FICTIONAL TRAINING DATA for the AI for CSOs workshop (Session 9). No real child is in this file."],
        [""],
        ["Rows", len(rows)], ["Columns", len(COLS)],
        ["Sheet 'raw_data'", "The data exactly as it came from the field tablets: do not edit this sheet. Copy it first."],
        ["child_name", "Remove this column before you share the file or upload it to any AI tool (red rule)."],
        ["Missing codes used by enumerators", "blank, 99, 999, NA, -, Don't know, Not tested"],
        ["School days last month", "24 (the school was open 24 days)"],
        ["Step-by-step guide", "Workshop page → Ex 9: Data analytics lab"],
    ]: rm.append(line)
    rm["A1"].font = Font(bold=True, size=14); rm.column_dimensions["A"].width = 34; rm.column_dimensions["B"].width = 90
    ws = wb.create_sheet("raw_data"); ws.append(COLS)
    for c in ws[1]: c.font = Font(bold=True, color="FFFFFF"); c.fill = PatternFill("solid", fgColor="1E2A44")
    for r in rows:
        ws.append([(int(v) if k != "survey_date_bs" and re.fullmatch(r"\d+", fmt(v)) else fmt(v)) for k, v in ((k, r[k]) for k in COLS)])
    ws.freeze_panes = "A2"
    for i, c in enumerate(COLS):
        ws.column_dimensions[ws.cell(1, i + 1).column_letter].width = max(10, min(28, len(c) + 2))
    wb.save(OUT.replace(".csv", ".xlsx"))
    print("\nwrote", OUT.replace(".csv", ".xlsx"))
except ImportError:
    print("openpyxl not installed: skipped the .xlsx copy")
