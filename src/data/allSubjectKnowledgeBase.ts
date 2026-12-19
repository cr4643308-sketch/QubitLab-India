import { matchCyberKnowledge } from './cyberKnowledgeBase';

export type SubjectDomain =
  | 'maths'
  | 'physics'
  | 'chemistry'
  | 'biology'
  | 'history'
  | 'geography'
  | 'civics'
  | 'economics'
  | 'english'
  | 'gk'
  | 'coding';

export interface SubjectTopicEntry {
  id: string;
  domain: SubjectDomain;
  title: string;
  keywords: string[];
  hinglish: string;
  english: string;
}

export const ALL_SUBJECT_KNOWLEDGE_BASE: SubjectTopicEntry[] = [
  // =========================================================================
  // MATHEMATICS
  // =========================================================================
  {
    id: 'bodmas-fractions',
    domain: 'maths',
    title: 'BODMAS Rule, Fractions & Percentages',
    keywords: ['bodmas', 'pemdas', 'fractions', 'percentage', 'order of operations', 'maths problem', 'math help', 'solve a maths'],
    hinglish: `**BODMAS** order of operations batata hai ki kisi bhi math expression ko kis sequence mein solve karein:
- **B**rackets → **O**rders (powers / roots) → **D**ivision → **M**ultiplication → **A**ddition → **S**ubtraction.

### Key Formulas
\`\`\`text
Percentage = (Part / Total) × 100
a/b + c/d  = (ad + bc) / bd
a/b ÷ c/d  = (a/b) × (d/c)
\`\`\`

### Example
- Expression: \`10 + 2 × (6 - 3)²\`
- Step 1 (Bracket): \`6 - 3 = 3\`
- Step 2 (Order): \`3² = 9\`
- Step 3 (Multiply): \`2 × 9 = 18\`
- Step 4 (Add): \`10 + 18 = 28\`

**Tip:** Direct equations ya arithmetic jaise \`20% of 450\`, \`2x + 5 = 15\`, \`x^2 - 5x + 6 = 0\`, ya \`sqrt(144)\` type karo — Instant Math Engine 0ms mein step-by-step solve kar dega!`,
    english: `**BODMAS** defines the exact sequence for evaluating mathematical expressions:
- **B**rackets → **O**rders (powers/roots) → **D**ivision → **M**ultiplication → **A**ddition → **S**ubtraction.

### Essential Formulas
\`\`\`text
Percentage = (Part / Total) × 100
a/b + c/d  = (ad + bc) / bd
a/b ÷ c/d  = (a/b) × (d/c)
\`\`\`

### Worked Example
- Expression: \`10 + 2 × (6 - 3)²\`
- Step 1 (Brackets): \`6 - 3 = 3\`
- Step 2 (Order): \`3² = 9\`
- Step 3 (Multiply): \`2 × 9 = 18\`
- Step 4 (Add): \`10 + 18 = 28\`

**Tip:** Type any expression directly—like \`20% of 450\`, \`2x + 5 = 15\`, \`x^2 - 5x + 6 = 0\`, or \`sqrt(144)\`—for an instant 0ms step-by-step answer.`,
  },
  {
    id: 'algebra-quadratic',
    domain: 'maths',
    title: 'Algebra — Linear & Quadratic Equations',
    keywords: ['algebra', 'quadratic', 'linear equation', 'discriminant', 'roots', 'polynomial', 'factorization'],
    hinglish: `**Algebra** mein unknown numbers ko variables (\`x\`, \`y\`) se represent karte hain.

### Linear Equation: \`ax + b = c\`
- Variables ek side, constants doosri side: \`x = (c - b) / a\`.

### Quadratic Equation: \`ax² + bx + c = 0\`
\`\`\`text
Discriminant (D) = b² - 4ac
x = (-b ± √D) / (2a)
\`\`\`
- \`D > 0\`: 2 distinct real roots
- \`D = 0\`: 1 equal real root
- \`D < 0\`: 2 complex roots

**Try typing:** \`x^2 - 5x + 6 = 0\` ya \`3x + 7 = 22\` aur turant answer dekho!`,
    english: `**Algebra** models unknown values with variables such as \`x\` and \`y\`.

### Linear Equation: \`ax + b = c\`
- Isolate the variable: \`x = (c - b) / a\`.

### Quadratic Equation: \`ax² + bx + c = 0\`
\`\`\`text
Discriminant (D) = b² - 4ac
x = (-b ± √D) / (2a)
\`\`\`
- \`D > 0\`: Two distinct real roots
- \`D = 0\`: One repeated real root
- \`D < 0\`: Two complex conjugate roots

**Try typing:** \`x^2 - 5x + 6 = 0\` or \`3x + 7 = 22\` for an instant step-by-step breakdown.`,
  },
  {
    id: 'trigonometry-geometry',
    domain: 'maths',
    title: 'Trigonometry, Geometry & Mensuration Formulas',
    keywords: ['trigonometry', 'sin', 'cos', 'tan', 'geometry', 'mensuration', 'area', 'perimeter', 'volume', 'pythagoras'],
    hinglish: `Right-angled triangle mein **Trigonometry** aur **Pythagoras Theorem** exam favorites hain!

### Core Trig Ratios (SOH-CAH-TOA)
\`\`\`text
sin(θ) = Perpendicular / Hypotenuse
cos(θ) = Base / Hypotenuse
tan(θ) = Perpendicular / Base = sin(θ) / cos(θ)
Identity: sin²θ + cos²θ = 1
Pythagoras: H² = P² + B²
\`\`\`

### Mensuration Quick Table
- **Circle:** Area = \`πr²\`, Circumference = \`2πr\`
- **Rectangle:** Area = \`l × b\`, Perimeter = \`2(l + b)\`
- **Triangle:** Area = \`½ × base × height\`
- **Cylinder Volume:** \`πr²h\` | **Sphere Volume:** \`(4/3)πr³\`

**Tip:** Type \`sin(30)\` ya \`area of circle radius 7\` for instant answers!`,
    english: `**Trigonometry** and **Mensuration** form the backbone of geometry exams.

### Core Trig Ratios & Identities
\`\`\`text
sin(θ) = Opposite / Hypotenuse
cos(θ) = Adjacent / Hypotenuse
tan(θ) = Opposite / Adjacent = sin(θ) / cos(θ)
Identity: sin²θ + cos²θ = 1
Pythagoras: H² = P² + B²
\`\`\`

### Mensuration Formulas
- **Circle:** Area = \`πr²\`, Circumference = \`2πr\`
- **Rectangle:** Area = \`l × b\`, Perimeter = \`2(l + b)\`
- **Triangle:** Area = \`½ × base × height\`
- **Cylinder Volume:** \`πr²h\` | **Sphere Volume:** \`(4/3)πr³\``,
  },
  {
    id: 'probability-stats-calculus',
    domain: 'maths',
    title: 'Probability, Statistics & Calculus Basics',
    keywords: ['probability', 'statistics', 'mean', 'median', 'mode', 'calculus', 'derivative', 'integration', 'limit'],
    hinglish: `### Probability & Statistics
\`\`\`text
P(E)   = Favorable outcomes / Total outcomes   (0 ≤ P(E) ≤ 1)
Mean   = Sum of observations / Count
Median = Middle value (sorted data)
Mode   = Most frequent value
\`\`\`

### Calculus Basics (Derivatives & Integrals)
- **Derivative** rate of change (slope) batata hai.
- **Integration** curve ke niche area batata hai.
\`\`\`text
d/dx (xⁿ) = n · xⁿ⁻¹
d/dx (sin x) = cos x
∫ xⁿ dx = xⁿ⁺¹ / (n + 1) + C   (n ≠ -1)
\`\`\``,
    english: `### Probability & Statistics
\`\`\`text
P(E)   = Favorable outcomes / Total outcomes   (0 ≤ P(E) ≤ 1)
Mean   = Sum of observations / Count
Median = Middle value of sorted data
Mode   = Most frequent observation
\`\`\`

### Calculus Basics
- A **derivative** measures instantaneous rate of change (slope).
- An **integral** measures accumulated area under a curve.
\`\`\`text
d/dx (xⁿ) = n · xⁿ⁻¹
d/dx (sin x) = cos x
∫ xⁿ dx = xⁿ⁺¹ / (n + 1) + C   (n ≠ -1)
\`\`\``,
  },

  // =========================================================================
  // PHYSICS
  // =========================================================================
  {
    id: 'physics-motion-laws',
    domain: 'physics',
    title: "Physics — Newton's Laws of Motion & Kinematics",
    keywords: ['newton', 'laws of motion', 'inertia', 'force', 'momentum', 'kinematics', 'mechanics', 'velocity', 'acceleration', 'physics'],
    hinglish: `**Newton's Laws of Motion** batate hain ki force lagne par koi object kaise move karta hai. Real-world analogy: bus achanak ruke toh hum aage jhukte hain — yehi **Inertia** hai!

### 3 Laws of Motion
- **1st Law (Inertia):** Koi body rest ya uniform motion mein rahegi jab tak external force na lage.
- **2nd Law:** Force = mass × acceleration (\`F = ma\`).
- **3rd Law:** Har action ka equal aur opposite reaction hota hai (e.g., rocket launch).

### Equations of Motion (Constant Acceleration)
\`\`\`text
v = u + at
s = ut + ½at²
v² = u² + 2as
Force: F = m × a   (SI unit: Newton, N)
Momentum: p = m × v
\`\`\`
- **Exam tip:** Mass (kg) constant hota hai, jabki Weight (\`W = mg\`) gravity ke saath change hota hai.`,
    english: `**Newton's Laws of Motion** describe how objects respond to forces. Imagine standing inside a bus that brakes suddenly—your body lurches forward because of **inertia**.

### The Three Laws
- **1st Law (Inertia):** Objects stay at rest or uniform motion unless acted on by a net external force.
- **2nd Law:** Net force equals mass times acceleration (\`F = ma\`).
- **3rd Law:** Every action has an equal and opposite reaction.

### Kinematic Equations
\`\`\`text
v = u + at
s = ut + ½at²
v² = u² + 2as
Force: F = m × a   (Unit: Newton, N)
Momentum: p = m × v
\`\`\`
- **Exam tip:** Mass is constant everywhere, whereas weight (\`W = mg\`) depends on local gravity.`,
  },
  {
    id: 'physics-electricity-magnetism',
    domain: 'physics',
    title: "Physics — Ohm's Law, Electricity & Magnetism",
    keywords: ['ohm', 'ohms law', 'electricity', 'voltage', 'current', 'resistance', 'circuit', 'series', 'parallel', 'magnetism', 'power'],
    hinglish: `**Electricity** ko paani ke pipe se samjho: **Voltage (V)** pressure hai, **Current (I)** paani ka flow hai, aur **Resistance (R)** pipe ki tangi (friction) hai.

### Key Formulas
\`\`\`text
Ohm's Law:   V = I × R
Power:       P = V × I = I²R = V² / R   (Unit: Watt)
Series R:    R_eq = R₁ + R₂ + R₃
Parallel R:  1/R_eq = 1/R₁ + 1/R₂
Energy:      E = P × t   (1 kWh = 3.6 × 10⁶ J)
\`\`\`
- **Magnetism point:** Current-carrying wire magnetic field banata hai (Right-Hand Thumb Rule), aur changing magnetic field current induce karta hai (Faraday's Law).`,
    english: `Think of **electricity** like water flowing through a pipe: **Voltage (V)** is water pressure, **Current (I)** is the flow rate, and **Resistance (R)** is narrowing that resists flow.

### Essential Formulas
\`\`\`text
Ohm's Law:   V = I × R
Power:       P = V × I = I²R = V² / R   (Unit: Watt)
Series R:    R_eq = R₁ + R₂ + R₃
Parallel R:  1/R_eq = 1/R₁ + 1/R₂
Energy:      E = P × t   (1 kWh = 3.6 × 10⁶ J)
\`\`\`
- **Key concept:** Moving charges produce magnetic fields (Right-Hand Rule), and changing magnetic flux induces voltage (Faraday's Law).`,
  },
  {
    id: 'physics-optics-sound-thermo',
    domain: 'physics',
    title: 'Physics — Optics, Light, Sound & Thermodynamics',
    keywords: ['optics', 'light', 'reflection', 'refraction', 'mirror', 'lens', 'sound', 'wave', 'thermodynamics', 'heat', 'snell'],
    hinglish: `### Optics (Light)
- **Reflection:** Angle of incidence \`∠i = ∠r\`.
- **Refraction (Snell's Law):** \`n₁ sin i = n₂ sin r\`.
\`\`\`text
Mirror Formula: 1/f = 1/v + 1/u
Lens Formula:   1/f = 1/v - 1/u
Magnification:  m = h'/h
\`\`\`

### Sound & Thermodynamics
- **Wave speed:** \`v = f × λ\` (Frequency × Wavelength).
- Sound vacuum mein travel nahi kar sakta; light kar sakti hai.
- **1st Law of Thermodynamics:** Energy create/destroy nahi hoti, sirf convert hoti hai (\`ΔU = Q - W\`).`,
    english: `### Optics (Light)
- **Law of Reflection:** \`∠i = ∠r\`.
- **Snell's Law of Refraction:** \`n₁ sin i = n₂ sin r\`.
\`\`\`text
Mirror Formula: 1/f = 1/v + 1/u
Lens Formula:   1/f = 1/v - 1/u
Magnification:  m = h'/h
\`\`\`

### Sound & Thermodynamics
- **Wave Equation:** \`v = f × λ\` (frequency × wavelength).
- Sound requires a medium; light travels through vacuum.
- **1st Law of Thermodynamics:** Conservation of energy (\`ΔU = Q - W\`).`,
  },

  // =========================================================================
  // CHEMISTRY
  // =========================================================================
  {
    id: 'chemistry-basics-periodic-acids',
    domain: 'chemistry',
    title: 'Chemistry — Atomic Structure, Periodic Table & Acids/Bases',
    keywords: ['chemistry', 'atom', 'atomic structure', 'periodic table', 'acid', 'base', 'salt', 'ph', 'chemical equation', 'organic', 'inorganic', 'electron', 'proton'],
    hinglish: `**Atom** ke center (nucleus) mein **protons (+)** aur **neutrons (0)** hote hain, aur **electrons (-)** shells (K, L, M, N) mein ghoomte hain.

### Periodic Table Trends
- **Left → Right (Period):** Atomic size ghatta hai, electronegativity badhti hai.
- **Top → Bottom (Group):** Atomic size badhta hai, metallic character badhta hai.

### Acids, Bases & pH Scale (0–14)
\`\`\`text
pH < 7  → Acidic  (turns blue litmus RED, gives H⁺ ions)
pH = 7  → Neutral (pure water)
pH > 7  → Basic   (turns red litmus BLUE, gives OH⁻ ions)

Neutralization: Acid + Base → Salt + Water
Example:        HCl + NaOH → NaCl + H₂O
\`\`\`
- **Organic vs Inorganic:** Carbon-based covalent compounds (hydrocarbons, alcohols, alkanes \`CₙH₂ₙ₊₂\`) = Organic; metals/salts/minerals = Inorganic.`,
    english: `An **atom** contains **protons (+)** and **neutrons (0)** in its nucleus, with **electrons (-)** orbiting in energy shells (K, L, M, N).

### Periodic Table Trends
- **Across a Period (Left → Right):** Atomic radius decreases, electronegativity increases.
- **Down a Group (Top → Bottom):** Atomic radius increases, metallic character increases.

### Acids, Bases & pH Scale (0–14)
\`\`\`text
pH < 7  → Acidic  (releases H⁺ ions; blue litmus → red)
pH = 7  → Neutral (pure water)
pH > 7  → Basic   (releases OH⁻ ions; red litmus → blue)

Neutralization: Acid + Base → Salt + Water
Example:        HCl + NaOH → NaCl + H₂O
\`\`\`
- **Organic vs Inorganic:** Organic chemistry focuses on carbon frameworks (alkanes \`CₙH₂ₙ₊₂\`, alkenes \`CₙH₂ₙ\`); inorganic covers salts, acids, bases, and metals.`,
  },

  // =========================================================================
  // BIOLOGY
  // =========================================================================
  {
    id: 'biology-cell-human-body',
    domain: 'biology',
    title: 'Biology — Cell Biology & Human Body Systems',
    keywords: ['biology', 'cell', 'mitochondria', 'dna', 'human body', 'anatomy', 'digestive', 'nervous', 'circulatory', 'heart', 'brain', 'botany', 'zoology', 'photosynthesis'],
    hinglish: `**Cell** life ki basic structural aur functional unit hai.

### Key Cell Organelles
- **Nucleus:** Cell ka control center (stores **DNA**).
- **Mitochondria:** *Powerhouse of the cell* (ATP energy banata hai).
- **Ribosomes:** Protein synthesis factory.
- **Chloroplast (plants only):** Photosynthesis karta hai (\`6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂\`).

### Major Human Body Systems
- **Digestive System:** Mouth (amylase) → Stomach (HCl + pepsin) → Small Intestine (absorption) → Large Intestine.
- **Circulatory System:** 4-chambered Heart pumps oxygenated blood via **Arteries** (away) and brings deoxygenated blood back via **Veins**.
- **Nervous System:** Brain + Spinal Cord (CNS) + Nerves (PNS); basic unit = **Neuron**.
- **Respiratory System:** Alveoli mein \`O₂\` aur \`CO₂\` ka exchange hota hai.`,
    english: `The **cell** is the fundamental structural and functional unit of life.

### Essential Cell Organelles
- **Nucleus:** Command center containing genetic **DNA**.
- **Mitochondria:** *Powerhouse of the cell* generating ATP energy.
- **Ribosomes:** Sites of protein synthesis.
- **Chloroplasts (plants):** Run photosynthesis (\`6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂\`).

### Major Human Body Systems
- **Digestive:** Mouth → Stomach (HCl/pepsin) → Small intestine (nutrient absorption) → Large intestine.
- **Circulatory:** 4-chambered heart; **Arteries** carry blood away, **Veins** return blood.
- **Nervous:** Brain + Spinal cord (CNS) and peripheral nerves; functional unit = **Neuron**.
- **Respiratory:** Gas exchange (\`O₂\` / \`CO₂\`) occurs inside lung **alveoli**.`,
  },
  {
    id: 'biology-genetics-ecology',
    domain: 'biology',
    title: 'Biology — Genetics, Evolution & Ecology',
    keywords: ['genetics', 'mendel', 'evolution', 'darwin', 'ecology', 'ecosystem', 'food chain', 'chromosome', 'mitosis', 'meiosis'],
    hinglish: `### Genetics & Inheritance
- **Gregor Mendel** = Father of Genetics (pea plant experiments).
- Human somatic cell mein **46 chromosomes (23 pairs)** hote hain (22 autosomes + 1 sex pair: XX / XY).
- **Mitosis:** Growth & repair (2 identical diploid cells).
- **Meiosis:** Gamete formation (4 haploid cells).

### Evolution & Ecology
- **Darwin's Natural Selection:** Environment mein jo organism best adapt karta hai, wahi survive aur reproduce karta hai.
- **Ecosystem Energy Rule:** 10% law — har trophic level par sirf 10% energy aage transfer hoti hai.`,
    english: `### Genetics & Cell Division
- **Gregor Mendel** established dominant/recessive inheritance laws.
- Humans carry **46 chromosomes (23 pairs)**: 22 autosome pairs + 1 sex chromosome pair (XX/XY).
- **Mitosis:** Produces 2 identical cells for growth and repair.
- **Meiosis:** Produces 4 genetically diverse gametes.

### Evolution & Ecology
- **Natural Selection (Darwin):** Organisms best adapted to their environment survive and reproduce more successfully.
- **10% Energy Law:** Only about 10% of energy transfers to the next trophic level in a food chain.`,
  },

  // =========================================================================
  // HISTORY, GEOGRAPHY, CIVICS, ECONOMICS, ENGLISH & GK
  // =========================================================================
  {
    id: 'history-civics-geography',
    domain: 'history',
    title: 'Social Studies — History, Geography, Civics & Economics',
    keywords: ['history', 'geography', 'civics', 'polity', 'constitution', 'fundamental rights', 'economics', 'gdp', 'inflation', 'demand', 'supply', 'gk', 'general knowledge', 'freedom struggle', 'monsoon'],
    hinglish: `### Quick Study Overview (Class 6–12 & Competitive Exams)
- **History:** Ancient (Indus Valley, Mauryas, Guptas) → Medieval (Delhi Sultanate, Mughals) → Modern Indian Freedom Struggle (1857 Revolt, 1905 Swadeshi, 1930 Dandi March, 1942 Quit India, 1947 Independence).
- **Geography:** Latitude (Equator, Tropic of Cancer passes through 8 Indian states) & Longitude (IST = GMT + 5:30). Monsoons (South-West Jun–Sep), soil types (Alluvial, Black cotton/Regur, Red, Laterite).
- **Civics / Polity:** Indian Constitution adopted **26 Nov 1949**, effective **26 Jan 1950**. 6 Fundamental Rights (Equality, Freedom, Against Exploitation, Freedom of Religion, Cultural/Educational, Constitutional Remedies Art. 32).
- **Economics:** **GDP** = total value of goods & services produced in a country. **Law of Demand:** Price↑ → Demand↓. **Inflation** = general rise in prices (RBI controls via Repo Rate).`,
    english: `### Quick Study Summary (School & Competitive Exams)
- **History:** Ancient (Indus Valley, Maurya, Gupta) → Medieval (Sultanate, Mughals) → Modern Freedom Movement (1857 Revolt, Dandi March 1930, Quit India 1942, Independence 1947).
- **Geography:** Tropic of Cancer crosses 8 Indian states; IST is \`UTC +5:30\`. Major soils: Alluvial, Black (Regur), Red, and Laterite.
- **Civics / Polity:** Constitution adopted **26 Nov 1949**, enforced **26 Jan 1950**. 6 Fundamental Rights (including Article 32 Constitutional Remedies).
- **Economics:** **GDP** measures total domestic output of goods and services. **Inflation** reflects rising average price levels, managed via RBI monetary policy (Repo Rate).`,
  },
  {
    id: 'english-grammar',
    domain: 'english',
    title: 'English Grammar — Tenses, Active/Passive & Translation',
    keywords: ['english grammar', 'tense', 'tenses', 'active passive', 'direct indirect', 'noun', 'verb', 'adjective', 'translation', 'sentence', 'preposition'],
    hinglish: `### 3 Main Tenses (Quick Matrix)
- **Simple:** *Present:* \`I code.\` | *Past:* \`I coded.\` | *Future:* \`I will code.\`
- **Continuous:** \`is/am/are + V-ing\` | \`was/were + V-ing\` | \`will be + V-ing\`
- **Perfect:** \`has/have + V3\` | \`had + V3\` | \`will have + V3\`

### Active → Passive Voice Rule
\`\`\`text
Active:  Subject + Verb + Object   ("Rohan wrote the code.")
Passive: Object + be + V3 + by + Subject ("The code was written by Rohan.")
\`\`\`
- **Quick Hindi → English tips:** "karta hai" → Simple Present | "kar raha hai" → Present Continuous | "kar chuka hai" → Present Perfect.`,
    english: `### Core Tenses Reference
- **Simple:** *Present:* \`I code.\` | *Past:* \`I coded.\` | *Future:* \`I will code.\`
- **Continuous:** \`am/is/are + V-ing\` | \`was/were + V-ing\` | \`will be + V-ing\`
- **Perfect:** \`has/have + V3\` | \`had + V3\` | \`will have + V3\`

### Active vs Passive Voice
\`\`\`text
Active:  Subject + Verb + Object ("Rohan wrote the code.")
Passive: Object + be + V3 + by + Subject ("The code was written by Rohan.")
\`\`\``,
  },

  // =========================================================================
  // CODING & DSA
  // =========================================================================
  {
    id: 'coding-dsa-python-js-sql',
    domain: 'coding',
    title: 'Coding Quick Guide — Python, JavaScript, React, SQL & DSA',
    keywords: ['python', 'javascript', 'react', 'useeffect', 'usestate', 'sql', 'dsa', 'two sum', 'sliding window', 'big o', 'time complexity', 'coding', 'programming'],
    hinglish: `### High-Frequency Coding & Placement Patterns
- **Two Sum (HashMap — O(n) Time, O(n) Space):**
\`\`\`python
def two_sum(nums, target):
    seen = {}
    for i, num in enumerate(nums):
        need = target - num
        if need in seen:
            return [seen[need], i]
        seen[num] = i
\`\`\`
- **SQL Top Query Pattern (JOIN + GROUP BY):**
\`\`\`sql
SELECT u.name, COUNT(o.id) AS orders
FROM users u
LEFT JOIN orders o ON u.id = o.user_id
GROUP BY u.name
ORDER BY orders DESC;
\`\`\`
- **React Tip:** \`useState\` re-render trigger karta hai; \`useEffect\` side-effects (fetch/timer) ke liye hota hai — dependency array hamesha accurate rakho.`,
    english: `### High-Frequency Placement Patterns
- **Two Sum (HashMap — O(n) Time, O(n) Space):**
\`\`\`python
def two_sum(nums, target):
    seen = {}
    for i, num in enumerate(nums):
        need = target - num
        if need in seen:
            return [seen[need], i]
        seen[num] = i
\`\`\`
- **SQL Aggregation Pattern:**
\`\`\`sql
SELECT u.name, COUNT(o.id) AS orders
FROM users u
LEFT JOIN orders o ON u.id = o.user_id
GROUP BY u.name
ORDER BY orders DESC;
\`\`\`
- **React Rule:** Use \`useState\` for UI state that triggers re-renders and \`useEffect\` strictly for synchronizing external side effects with accurate dependency arrays.`,
  },
];

export function matchAllSubjectKnowledge(
  query: string,
  mode: 'hinglish' | 'english'
): { title: string; answer: string } {
  const normalized = query.toLowerCase().trim();

  // Check cybersecurity & networking KB first for specialized cyber queries
  const cyberHit = matchCyberKnowledge(query, mode);

  let bestScore = 0;
  let bestEntry: SubjectTopicEntry | null = null;

  for (const entry of ALL_SUBJECT_KNOWLEDGE_BASE) {
    let score = 0;
    for (const kw of entry.keywords) {
      const k = kw.toLowerCase();
      if (normalized.includes(k)) {
        score += k.includes(' ') ? 8 : 4;
      }
    }
    const titleTokens = entry.title
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length >= 3);
    for (const token of titleTokens) {
      if (normalized.includes(token)) {
        score += 1.5;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestEntry = entry;
    }
  }

  // Prefer cyberHit when it matches well (since it has 25+ deep dedicated topics)
  if (cyberHit && bestScore < 8) {
    return cyberHit;
  }

  if (bestEntry && bestScore >= 3.5) {
    return {
      title: bestEntry.title,
      answer: mode === 'hinglish' ? bestEntry.hinglish : bestEntry.english,
    };
  }

  if (cyberHit) {
    return cyberHit;
  }

  // Guaranteed non-empty helpful fallback (Zero dead-end error boxes)
  return {
    title: 'QubitAI Offline Study Assistant',
    answer:
      mode === 'hinglish'
        ? `Main abhi offline engine se reply kar raha hoon, lekin aap mujhse in topics par **instant answers** le sakte ho:\n\n- **Maths (0ms Solver):** \`4+7\`, \`(25 * 4) / 2\`, \`20% of 450\`, \`sqrt(144)\`, \`2^8\`, \`sin(30)\`, \`2x + 5 = 15\`, \`x^2 - 5x + 6 = 0\`, \`area of circle radius 7\`\n- **Science:** Newton's Laws, Ohm's Law, Optics, Atomic Structure, Acids/Bases/pH, Cell Biology, Human Body Systems, Genetics\n- **Social Studies & English:** History, Geography, Constitution/Civics, Economics, English Tenses & Voice\n- **Coding & Cyber:** OSI vs TCP/IP, Nmap, Wireshark, Reverse Shell vs Bind Shell, Google Dorking, Python, SQL, React, DSA\n\nLive full-length AI answers ke liye **Settings > Secrets** mein valid \`GEMINI_API_KEY\` set karein.`
        : `I'm currently answering from the built-in offline engine. You can get **instant structured answers** on:\n\n- **Maths (0ms Solver):** \`4+7\`, \`(25 * 4) / 2\`, \`20% of 450\`, \`sqrt(144)\`, \`2^8\`, \`sin(30)\`, \`2x + 5 = 15\`, \`x^2 - 5x + 6 = 0\`, \`area of circle radius 7\`\n- **Science:** Newton's Laws, Ohm's Law, Optics, Atomic Structure, Acids/Bases/pH, Cell Biology, Human Body, Genetics\n- **Social Studies & English:** History, Geography, Polity/Civics, Economics, English Grammar & Voice\n- **Coding & Cyber:** OSI vs TCP/IP, Nmap, Wireshark, Reverse vs Bind Shell, Google Dorking, Python, SQL, React, DSA\n\nTo unlock live AI explanations for any custom prompt, verify your \`GEMINI_API_KEY\` inside **Settings > Secrets**.`,
  };
}
