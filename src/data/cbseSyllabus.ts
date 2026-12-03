import type { BadgeDefinition, ChapterProgress, ExamDate, GradeLevel, TopicItem, ZoneType } from '../types/paceup';

export const OFFICIAL_CBSE_SUBJECTS = [
  'Mathematics',
  'Science',
  'Social Science',
  'English',
  'Hindi',
] as const;

interface SeedChapter {
  subject: string;
  title: string;
  weightage: number;
  zone: ZoneType;
  priority: number;
  confidence: number;
  topics: string[];
}

/**
 * Complete CBSE Class 9 NCERT Curriculum (All 5 Subjects)
 * Balanced starter zones: ~17% Red, ~60% Yellow, ~23% Green.
 */
const CLASS_9_CATALOG: SeedChapter[] = [
  // Mathematics (12 NCERT Chapters)
  { subject: 'Mathematics', title: 'Number Systems', weightage: 8, zone: 'yellow', priority: 2, confidence: 3, topics: ['Irrational Numbers on Number Line', 'Real Numbers & Decimal Expansions', 'Operations on Real Numbers', 'Laws of Exponents'] },
  { subject: 'Mathematics', title: 'Polynomials', weightage: 8, zone: 'red', priority: 1, confidence: 2, topics: ['Polynomials in One Variable', 'Zeroes of a Polynomial', 'Factor Theorem & Factorisation', 'Algebraic Identities'] },
  { subject: 'Mathematics', title: 'Coordinate Geometry', weightage: 4, zone: 'green', priority: 4, confidence: 4, topics: ['Cartesian System & Quadrants', 'Plotting Points in the Plane'] },
  { subject: 'Mathematics', title: 'Linear Equations in Two Variables', weightage: 6, zone: 'yellow', priority: 2, confidence: 3, topics: ['Standard Form ax + by + c = 0', 'Infinite Solutions of Linear Equations'] },
  { subject: 'Mathematics', title: 'Introduction to Euclid’s Geometry', weightage: 3, zone: 'green', priority: 4, confidence: 4, topics: ['Euclid’s Definitions & Axioms', 'Euclid’s Five Postulates'] },
  { subject: 'Mathematics', title: 'Lines and Angles', weightage: 7, zone: 'yellow', priority: 2, confidence: 3, topics: ['Linear Pair & Vertically Opposite Angles', 'Parallel Lines & Transversal', 'Angle Sum Property'] },
  { subject: 'Mathematics', title: 'Triangles', weightage: 9, zone: 'red', priority: 1, confidence: 2, topics: ['SAS, ASA & AAS Congruence Criteria', 'Properties of Isosceles Triangles', 'SSS & RHS Congruence Proofs'] },
  { subject: 'Mathematics', title: 'Quadrilaterals', weightage: 7, zone: 'yellow', priority: 2, confidence: 3, topics: ['Angle & Diagonal Properties of Parallelogram', 'Conditions for Parallelogram', 'Mid-point Theorem'] },
  { subject: 'Mathematics', title: 'Circles', weightage: 8, zone: 'red', priority: 1, confidence: 2, topics: ['Equal Chords & Angle Subtended', 'Perpendicular from Centre to Chord', 'Cyclic Quadrilaterals'] },
  { subject: 'Mathematics', title: 'Heron’s Formula', weightage: 5, zone: 'green', priority: 3, confidence: 4, topics: ['Semi-perimeter & Area of Triangle', 'Word Problems on Triangular Plots'] },
  { subject: 'Mathematics', title: 'Surface Areas and Volumes', weightage: 8, zone: 'yellow', priority: 2, confidence: 3, topics: ['Surface Area of Right Circular Cone', 'Surface Area of Sphere & Hemisphere', 'Volumes of Cone, Sphere & Hemisphere'] },
  { subject: 'Mathematics', title: 'Statistics', weightage: 6, zone: 'green', priority: 3, confidence: 4, topics: ['Bar Graphs', 'Histograms of Uniform & Varying Widths', 'Frequency Polygons'] },

  // Science (12 NCERT Chapters)
  { subject: 'Science', title: 'Matter in Our Surroundings', weightage: 6, zone: 'green', priority: 3, confidence: 4, topics: ['Physical Nature of Matter', 'States of Matter & Interconversion', 'Latent Heat & Evaporation'] },
  { subject: 'Science', title: 'Is Matter Around Us Pure?', weightage: 7, zone: 'yellow', priority: 2, confidence: 3, topics: ['True Solutions, Suspensions & Colloids', 'Concentration of Solutions', 'Physical vs Chemical Changes', 'Elements & Compounds'] },
  { subject: 'Science', title: 'Atoms and Molecules', weightage: 8, zone: 'red', priority: 1, confidence: 2, topics: ['Laws of Conservation & Constant Proportions', 'Dalton’s Atomic Theory', 'Atomicity & Polyatomic Ions', 'Writing Chemical Formulae & Molecular Mass'] },
  { subject: 'Science', title: 'Structure of the Atom', weightage: 7, zone: 'yellow', priority: 2, confidence: 3, topics: ['Thomson & Rutherford Alpha-Scattering', 'Bohr’s Energy Shells & Valency', 'Atomic Number & Mass Number', 'Isotopes & Isobars'] },
  { subject: 'Science', title: 'The Fundamental Unit of Life', weightage: 7, zone: 'yellow', priority: 2, confidence: 3, topics: ['Plasma Membrane, Osmosis & Diffusion', 'Prokaryotic vs Eukaryotic Nucleus', 'Cell Organelles (ER, Golgi, Mitochondria)', 'Mitosis & Meiosis'] },
  { subject: 'Science', title: 'Tissues', weightage: 7, zone: 'yellow', priority: 2, confidence: 3, topics: ['Meristematic & Simple Permanent Tissues', 'Complex Plant Tissues (Xylem & Phloem)', 'Epithelial & Connective Animal Tissues', 'Muscular & Nervous Tissues'] },
  { subject: 'Science', title: 'Motion', weightage: 7, zone: 'yellow', priority: 2, confidence: 3, topics: ['Distance, Displacement & Velocity', 'Distance-Time & Velocity-Time Graphs', 'Three Equations of Motion', 'Uniform Circular Motion'] },
  { subject: 'Science', title: 'Force and Laws of Motion', weightage: 7, zone: 'red', priority: 1, confidence: 2, topics: ['Balanced Forces & Inertia (1st Law)', 'Momentum & F = ma (2nd Law)', 'Action-Reaction Pairs (3rd Law)'] },
  { subject: 'Science', title: 'Gravitation', weightage: 7, zone: 'red', priority: 1, confidence: 2, topics: ['Universal Law of Gravitation', 'Free Fall & Acceleration due to Gravity (g)', 'Mass vs Weight', 'Thrust, Pressure, Buoyancy & Archimedes'] },
  { subject: 'Science', title: 'Work and Energy', weightage: 6, zone: 'yellow', priority: 2, confidence: 3, topics: ['Scientific Definition of Work', 'Kinetic & Potential Energy Derivations', 'Law of Conservation of Energy', 'Commercial Unit of Power'] },
  { subject: 'Science', title: 'Sound', weightage: 6, zone: 'yellow', priority: 2, confidence: 3, topics: ['Longitudinal Waves & Propagation', 'Frequency, Wavelength & Speed', 'Reflection of Sound, Echo & Reverberation', 'SONAR & Ultrasound Uses'] },
  { subject: 'Science', title: 'Improvement in Food Resources', weightage: 5, zone: 'green', priority: 4, confidence: 4, topics: ['Crop Variety & Nutrient Management', 'Irrigation & Cropping Patterns', 'Animal Husbandry, Poultry & Fisheries'] },

  // Social Science (18 Individual NCERT Chapters — History, Geography, Civics, Economics)
  { subject: 'Social Science', title: 'History: The French Revolution', weightage: 7, zone: 'yellow', priority: 2, confidence: 3, topics: ['Estates System & Subsistence Crisis', 'Storming of Bastille & 1791 Constitution', 'Reign of Terror & Directory', 'Women’s Role & Abolition of Slavery'] },
  { subject: 'Social Science', title: 'History: Socialism in Europe & Russian Revolution', weightage: 7, zone: 'red', priority: 1, confidence: 2, topics: ['Liberals, Radicals & Conservatives', '1905 Bloody Sunday & Duma', 'February & October 1917 Revolutions', 'Stalinism & Collectivisation'] },
  { subject: 'Social Science', title: 'History: Nazism and the Rise of Hitler', weightage: 6, zone: 'yellow', priority: 2, confidence: 3, topics: ['Treaty of Versailles & Weimar Republic', 'Great Depression & Enabling Act', 'Nazi Racial Worldview & Youth Control'] },
  { subject: 'Social Science', title: 'Geography: India — Size and Location', weightage: 4, zone: 'green', priority: 4, confidence: 4, topics: ['Latitudinal & Longitudinal Extent', 'Standard Meridian (82°30′E)', 'India’s Neighbours & Trade Routes'] },
  { subject: 'Social Science', title: 'Geography: Physical Features of India', weightage: 6, zone: 'yellow', priority: 2, confidence: 3, topics: ['Himalayan Parallel Ranges', 'Northern Plains (Bhabar, Terai, Khadar)', 'Peninsular Plateau & Ghats', 'Indian Desert, Coastal Plains & Islands'] },
  { subject: 'Social Science', title: 'Geography: Drainage', weightage: 5, zone: 'yellow', priority: 3, confidence: 3, topics: ['Indus, Ganga & Brahmaputra Systems', 'Narmada, Tapi, Godavari & Krishna', 'Lakes & River Conservation'] },
  { subject: 'Social Science', title: 'Geography: Climate', weightage: 6, zone: 'yellow', priority: 2, confidence: 3, topics: ['Six Climatic Controls', 'Mechanism of Indian Monsoon', 'Advancing & Retreating Monsoon Seasons'] },
  { subject: 'Social Science', title: 'Geography: Natural Vegetation & Wildlife', weightage: 4, zone: 'green', priority: 4, confidence: 4, topics: ['Tropical Evergreen & Deciduous Forests', 'Thorn, Montane & Mangrove Forests', 'Biosphere Reserves & Wildlife Protection'] },
  { subject: 'Social Science', title: 'Geography: Population', weightage: 4, zone: 'green', priority: 4, confidence: 4, topics: ['Population Size & Distribution', 'Birth Rate, Death Rate & Migration', 'National Population Policy (NPP)'] },
  { subject: 'Social Science', title: 'Civics: What is Democracy? Why Democracy?', weightage: 5, zone: 'green', priority: 3, confidence: 4, topics: ['Core Features of Democracy', 'Case Studies (Pakistan, China, Mexico)', 'Arguments For & Against Democracy'] },
  { subject: 'Social Science', title: 'Civics: Constitutional Design', weightage: 5, zone: 'yellow', priority: 3, confidence: 3, topics: ['Apartheid Struggle in South Africa', 'Constituent Assembly of India', 'Guiding Values of the Preamble'] },
  { subject: 'Social Science', title: 'Civics: Electoral Politics', weightage: 5, zone: 'yellow', priority: 3, confidence: 3, topics: ['Reserved Constituencies & Voters’ List', 'Nomination, Campaign & Polling', 'Powers of Election Commission'] },
  { subject: 'Social Science', title: 'Civics: Working of Institutions', weightage: 5, zone: 'yellow', priority: 3, confidence: 3, topics: ['Lok Sabha vs Rajya Sabha', 'Prime Minister & Council of Ministers', 'Independence of Judiciary'] },
  { subject: 'Social Science', title: 'Civics: Democratic Rights', weightage: 4, zone: 'yellow', priority: 3, confidence: 3, topics: ['Case Studies on Rights Violation', 'Six Fundamental Rights in India', 'PIL & Expanding Scope of Rights'] },
  { subject: 'Social Science', title: 'Economics: The Story of Village Palampur', weightage: 4, zone: 'green', priority: 4, confidence: 4, topics: ['Four Factors of Production', 'Multiple Cropping & Green Revolution', 'Non-Farm Activities in Villages'] },
  { subject: 'Social Science', title: 'Economics: People as Resource', weightage: 5, zone: 'green', priority: 3, confidence: 4, topics: ['Human Capital Formation', 'Economic Sectors & Market Activities', 'Seasonal & Disguised Unemployment'] },
  { subject: 'Social Science', title: 'Economics: Poverty as a Challenge', weightage: 5, zone: 'yellow', priority: 3, confidence: 3, topics: ['Poverty Line & Vulnerable Groups', 'Inter-State & Global Disparities', 'MGNREGA & Anti-Poverty Programmes'] },
  { subject: 'Social Science', title: 'Economics: Food Security in India', weightage: 4, zone: 'yellow', priority: 3, confidence: 3, topics: ['Dimensions of Food Security', 'Buffer Stock & Minimum Support Price', 'Public Distribution System (PDS) & Ration Shops'] },

  // English (20 Individual NCERT Beehive, Moments & Skills Chapters)
  { subject: 'English', title: 'Beehive Ch 1: The Fun They Had (+ The Road Not Taken)', weightage: 4, zone: 'green', priority: 3, confidence: 4, topics: ['Prose: The Fun They Had', 'Poem: The Road Not Taken (Robert Frost)', 'Extract & Literary Devices'] },
  { subject: 'English', title: 'Beehive Ch 2: The Sound of Music (+ Wind)', weightage: 4, zone: 'green', priority: 3, confidence: 4, topics: ['Part I: Evelyn Glennie', 'Part II: Bismillah Khan', 'Poem: Wind (Subramania Bharati)'] },
  { subject: 'English', title: 'Beehive Ch 3: The Little Girl (+ Rain on the Roof)', weightage: 4, zone: 'yellow', priority: 3, confidence: 3, topics: ['Prose: The Little Girl (Kezia)', 'Poem: Rain on the Roof', 'Character Sketch & Theme'] },
  { subject: 'English', title: 'Beehive Ch 4: A Truly Beautiful Mind (+ Lake Isle of Innisfree)', weightage: 4, zone: 'yellow', priority: 3, confidence: 3, topics: ['Prose: Albert Einstein Biography', 'Poem: The Lake Isle of Innisfree', 'Comprehension Questions'] },
  { subject: 'English', title: 'Beehive Ch 5: The Snake and the Mirror (+ Legend of the Northland)', weightage: 4, zone: 'yellow', priority: 3, confidence: 3, topics: ['Prose: The Snake and the Mirror', 'Poem: A Legend of the Northland', 'Moral & Irony'] },
  { subject: 'English', title: 'Beehive Ch 6: My Childhood (+ No Men Are Foreign)', weightage: 5, zone: 'yellow', priority: 2, confidence: 3, topics: ['Prose: My Childhood (APJ Abdul Kalam)', 'Poem: No Men Are Foreign', 'Values & Extract MCQs'] },
  { subject: 'English', title: 'Beehive Ch 7: Reach for the Top (+ On Killing a Tree)', weightage: 5, zone: 'yellow', priority: 2, confidence: 3, topics: ['Santosh Yadav & Maria Sharapova', 'Poem: On Killing a Tree', 'Symbolism & Theme'] },
  { subject: 'English', title: 'Beehive Ch 8: Kathmandu (+ A Slumber Did My Spirit Seal)', weightage: 4, zone: 'yellow', priority: 3, confidence: 3, topics: ['Prose: Kathmandu (Vikram Seth)', 'Poem: A Slumber Did My Spirit Seal', 'Imagery & Tone'] },
  { subject: 'English', title: 'Beehive Ch 9: If I Were You (One-Act Play)', weightage: 4, zone: 'yellow', priority: 3, confidence: 3, topics: ['Gerrard & The Intruder Dialogue', 'Character Sketch & Plot Twist'] },
  { subject: 'English', title: 'Moments Ch 1: The Lost Child', weightage: 3, zone: 'green', priority: 3, confidence: 4, topics: ['Plot Summary & Fair Scene', 'Theme & Short Answers'] },
  { subject: 'English', title: 'Moments Ch 2: The Adventures of Toto', weightage: 3, zone: 'green', priority: 3, confidence: 4, topics: ['Toto’s Mischief & Humour', 'Character & Value Questions'] },
  { subject: 'English', title: 'Moments Ch 3: Iswaran the Storyteller', weightage: 3, zone: 'yellow', priority: 3, confidence: 3, topics: ['Iswaran’s Dramatic Storytelling', 'Mahendra & Suspense Ending'] },
  { subject: 'English', title: 'Moments Ch 4: In the Kingdom of Fools', weightage: 3, zone: 'yellow', priority: 3, confidence: 3, topics: ['Guru & Disciple Wisdom', 'Irony & Long Answers'] },
  { subject: 'English', title: 'Moments Ch 5: The Happy Prince', weightage: 4, zone: 'yellow', priority: 2, confidence: 3, topics: ['Prince & Swallow Compassion', 'Symbolism & Theme'] },
  { subject: 'English', title: 'Moments Ch 6: Weathering the Storm in Ersama', weightage: 4, zone: 'yellow', priority: 3, confidence: 3, topics: ['Prashant’s Leadership in Cyclone', 'Resilience & Social Recovery'] },
  { subject: 'English', title: 'Moments Ch 7: The Last Leaf', weightage: 4, zone: 'yellow', priority: 2, confidence: 3, topics: ['Johnsy, Sue & Behrman’s Masterpiece', 'Irony & Sacrifice'] },
  { subject: 'English', title: 'Moments Ch 8: A House Is Not a Home', weightage: 3, zone: 'green', priority: 3, confidence: 4, topics: ['School Fire & Community Kindness', 'Emotional Growth'] },
  { subject: 'English', title: 'Moments Ch 9: The Beggar', weightage: 3, zone: 'yellow', priority: 3, confidence: 3, topics: ['Lushkoff, Sergei & Olga’s Kindness', 'Transformation Theme'] },
  { subject: 'English', title: 'Reading Comprehension & Integrated Grammar', weightage: 14, zone: 'yellow', priority: 2, confidence: 3, topics: ['Discursive & Case-Based Passages', 'Tenses, Modals & Determiners', 'Subject-Verb Concord & Reported Speech'] },
  { subject: 'English', title: 'Writing Skills: Descriptive Paragraph, Diary Entry & Story', weightage: 10, zone: 'yellow', priority: 2, confidence: 3, topics: ['Descriptive Paragraph (Person/Place/Event)', 'Diary Entry Format & Tone', 'Creative Short Story Writing'] },

  // Hindi Course A (18 Individual NCERT Kshitij, Kritika & Grammar/Writing Chapters)
  { subject: 'Hindi', title: 'Kshitij Prose 1: Do Bailon Ki Katha', weightage: 4, zone: 'green', priority: 3, confidence: 4, topics: ['Heera & Moti Character Analysis', 'Premchand’s Freedom Theme'] },
  { subject: 'Hindi', title: 'Kshitij Prose 2: Lhasa Ki Aur', weightage: 4, zone: 'yellow', priority: 3, confidence: 3, topics: ['Rahul Sankrityayan’s Tibet Travelogue', 'Culture & Geography Notes'] },
  { subject: 'Hindi', title: 'Kshitij Prose 3: Upbhoktavad Ki Sanskriti', weightage: 4, zone: 'yellow', priority: 3, confidence: 3, topics: ['Consumerism Critique', 'Key Vocabulary & Extract Answers'] },
  { subject: 'Hindi', title: 'Kshitij Prose 4: Sanwale Sapnon Ki Yaad', weightage: 4, zone: 'yellow', priority: 3, confidence: 3, topics: ['Salim Ali & Bird Conservation', 'Memoir Style & Questions'] },
  { subject: 'Hindi', title: 'Kshitij Prose 5: Premchand Ke Phate Joote', weightage: 4, zone: 'green', priority: 3, confidence: 4, topics: ['Harishankar Parsai Satire', 'Simplicity vs Ostentation'] },
  { subject: 'Hindi', title: 'Kshitij Prose 6: Mere Bachpan Ke Din', weightage: 4, zone: 'green', priority: 3, confidence: 4, topics: ['Mahadevi Verma Memoir', 'Communal Harmony & Hostel Days'] },
  { subject: 'Hindi', title: 'Kshitij Poetry 1: Kabir — Sakhiyan & Sabad', weightage: 5, zone: 'yellow', priority: 2, confidence: 3, topics: ['Meaning of 7 Sakhiyan', 'Sabad & Spiritual Devotion'] },
  { subject: 'Hindi', title: 'Kshitij Poetry 2: Laldyad — Vaakh', weightage: 4, zone: 'yellow', priority: 3, confidence: 3, topics: ['Four Vaakh Interpretations', 'Equality & Self-Realisation'] },
  { subject: 'Hindi', title: 'Kshitij Poetry 3: Raskhan — Savaiye', weightage: 4, zone: 'yellow', priority: 2, confidence: 3, topics: ['Braj Bhoomi Devotion', 'Poetic Devices & Meaning'] },
  { subject: 'Hindi', title: 'Kshitij Poetry 4: Kaidi Aur Kokila', weightage: 5, zone: 'yellow', priority: 2, confidence: 3, topics: ['Makhanlal Chaturvedi Freedom Poem', 'Prison Imagery & Questions'] },
  { subject: 'Hindi', title: 'Kshitij Poetry 5: Gram Shree', weightage: 4, zone: 'green', priority: 3, confidence: 4, topics: ['Sumitranandan Pant Nature Imagery', 'Village Harvest Description'] },
  { subject: 'Hindi', title: 'Kshitij Poetry 6: Megh Aaye', weightage: 4, zone: 'yellow', priority: 3, confidence: 3, topics: ['Personification of Monsoon Clouds', 'Manvikaran Alankar Examples'] },
  { subject: 'Hindi', title: 'Kshitij Poetry 7: Bachche Kaam Par Ja Rahe Hain', weightage: 4, zone: 'yellow', priority: 3, confidence: 3, topics: ['Rajesh Joshi Child Labour Critique', 'Message & Tone'] },
  { subject: 'Hindi', title: 'Kritika Ch 1: Is Jal Pralay Mein', weightage: 4, zone: 'green', priority: 3, confidence: 4, topics: ['Patna Flood Reportage (Renu)', 'Human Empathy in Crisis'] },
  { subject: 'Hindi', title: 'Kritika Ch 2: Mere Sang Ki Auratein', weightage: 4, zone: 'yellow', priority: 3, confidence: 3, topics: ['Mridula Garg Family Portraits', 'Women’s Independence'] },
  { subject: 'Hindi', title: 'Kritika Ch 3: Reedh Ki Haddi', weightage: 4, zone: 'green', priority: 3, confidence: 4, topics: ['Jagdishchandra Mathur One-Act Play', 'Uma & Dowry Critique'] },
  { subject: 'Hindi', title: 'Hindi Grammar: Upsarg-Pratyay, Samas, Vakya Bhed & Alankar', weightage: 16, zone: 'yellow', priority: 2, confidence: 3, topics: ['Upsarg & Pratyay', 'Samas (6 Types)', 'Arth Ke Aadhar Par Vakya Bhed', 'Shabdalankar & Arthalankar'] },
  { subject: 'Hindi', title: 'Hindi Reading & Writing: Passages, Paragraph, Letter & Dialogue', weightage: 14, zone: 'green', priority: 3, confidence: 4, topics: ['Unseen Prose & Poetry Passages', 'Anuchchhed & Patra Lekhan', 'Samvad, Suchna & Laghukatha Lekhan'] },
];

/**
 * Complete CBSE Class 10 Board NCERT Curriculum (All 5 Subjects)
 * Balanced starter zones: ~17% Red, ~60% Yellow, ~23% Green.
 */
const CLASS_10_CATALOG: SeedChapter[] = [
  // Mathematics (All 14 NCERT Board Chapters)
  { subject: 'Mathematics', title: 'Real Numbers', weightage: 6, zone: 'green', priority: 3, confidence: 4, topics: ['Fundamental Theorem of Arithmetic', 'Prime Factorisation for HCF & LCM', 'Proofs of Irrationality (√2, √3, √5)'] },
  { subject: 'Mathematics', title: 'Polynomials', weightage: 4, zone: 'green', priority: 4, confidence: 4, topics: ['Geometrical Meaning of Zeroes', 'Relationship between Zeroes & Coefficients', 'Forming Quadratic Polynomials'] },
  { subject: 'Mathematics', title: 'Pair of Linear Equations in Two Variables', weightage: 6, zone: 'yellow', priority: 2, confidence: 3, topics: ['Graphical Method & Consistency (a1/a2, b1/b2, c1/c2)', 'Substitution Method', 'Elimination Method', 'Age, Fraction & Speed Word Problems'] },
  { subject: 'Mathematics', title: 'Quadratic Equations', weightage: 7, zone: 'red', priority: 1, confidence: 2, topics: ['Factorisation by Splitting Middle Term', 'Quadratic Formula', 'Discriminant (D = b² - 4ac) & Nature of Roots', 'Board Word Problems (Speed, Time, Area)'] },
  { subject: 'Mathematics', title: 'Arithmetic Progressions', weightage: 6, zone: 'yellow', priority: 2, confidence: 3, topics: ['General nth Term (an = a + (n-1)d)', 'Sum of First n Terms (Sn)', 'Selection of Terms & Word Problems'] },
  { subject: 'Mathematics', title: 'Triangles', weightage: 8, zone: 'red', priority: 1, confidence: 2, topics: ['Basic Proportionality Theorem (Thales) & Converse', 'AAA / AA Similarity Criterion', 'SAS & SSS Similarity Proofs', 'Board Theorem Riders'] },
  { subject: 'Mathematics', title: 'Coordinate Geometry', weightage: 6, zone: 'green', priority: 3, confidence: 4, topics: ['Distance Formula & Collinearity', 'Section Formula (Internal Division)', 'Mid-point & Trisection Problems'] },
  { subject: 'Mathematics', title: 'Introduction to Trigonometry', weightage: 7, zone: 'red', priority: 1, confidence: 2, topics: ['Six Trigonometric Ratios', 'Values at 0°, 30°, 45°, 60°, 90°', 'Three Fundamental Identities & Proof Questions'] },
  { subject: 'Mathematics', title: 'Some Applications of Trigonometry', weightage: 5, zone: 'yellow', priority: 2, confidence: 3, topics: ['Line of Sight & Angle of Elevation', 'Angle of Depression & Two-Triangle Heights'] },
  { subject: 'Mathematics', title: 'Circles', weightage: 6, zone: 'yellow', priority: 2, confidence: 3, topics: ['Theorem 10.1: Tangent Perpendicular to Radius', 'Theorem 10.2: Equal Tangents from External Point', 'Incircle & Quadrilateral Riders'] },
  { subject: 'Mathematics', title: 'Areas Related to Circles', weightage: 4, zone: 'yellow', priority: 3, confidence: 3, topics: ['Length of an Arc', 'Area of Minor & Major Sector', 'Area of Segment & Clock-Hand Problems'] },
  { subject: 'Mathematics', title: 'Surface Areas and Volumes', weightage: 6, zone: 'yellow', priority: 2, confidence: 3, topics: ['Surface Area of Combined Solids', 'Volume of Combined Solids (Cylinder, Cone, Hemisphere)'] },
  { subject: 'Mathematics', title: 'Statistics', weightage: 7, zone: 'green', priority: 3, confidence: 4, topics: ['Mean (Direct & Assumed Mean Methods)', 'Mode of Grouped Data', 'Median & Missing Frequency Problems', 'Empirical Relationship (3 Median = Mode + 2 Mean)'] },
  { subject: 'Mathematics', title: 'Probability', weightage: 5, zone: 'green', priority: 4, confidence: 4, topics: ['Theoretical Probability & Complementary Events', 'Coins, Dice, Playing Cards & Defective Items'] },

  // Science (All 13 NCERT Board Chapters)
  { subject: 'Science', title: 'Chemical Reactions and Equations', weightage: 6, zone: 'green', priority: 3, confidence: 4, topics: ['Balancing Chemical Equations', 'Combination, Decomposition, Displacement & Double Displacement', 'Redox, Corrosion & Rancidity'] },
  { subject: 'Science', title: 'Acids, Bases and Salts', weightage: 6, zone: 'yellow', priority: 2, confidence: 3, topics: ['Indicators & Reactions with Metals/Carbonates', 'pH Scale & Importance in Everyday Life', 'Chlor-Alkali, Bleaching Powder, Baking Soda, Washing Soda & POP'] },
  { subject: 'Science', title: 'Metals and Non-metals', weightage: 7, zone: 'yellow', priority: 2, confidence: 3, topics: ['Reactivity Series & Amphoteric Oxides', 'Ionic Bonding & Electron-Dot Structures', 'Extraction of Metals (Roasting/Calcination) & Corrosion'] },
  { subject: 'Science', title: 'Carbon and its Compounds', weightage: 8, zone: 'red', priority: 1, confidence: 2, topics: ['Covalent Bonding & Allotropes', 'Homologous Series & IUPAC Nomenclature', 'Combustion, Oxidation, Addition & Substitution', 'Ethanol, Ethanoic Acid & Soap Micelles'] },
  { subject: 'Science', title: 'Life Processes', weightage: 9, zone: 'red', priority: 1, confidence: 2, topics: ['Photosynthesis & Human Alimentary Canal', 'Aerobic vs Anaerobic Respiration', 'Double Circulation in Heart & Xylem/Phloem Transport', 'Nephron Structure & Excretion'] },
  { subject: 'Science', title: 'Control and Coordination', weightage: 6, zone: 'yellow', priority: 2, confidence: 3, topics: ['Neuron, Synapse & Reflex Arc', 'Human Brain Regions', 'Plant Tropisms & Phytohormones', 'Endocrine Glands & Feedback Mechanism'] },
  { subject: 'Science', title: 'How do Organisms Reproduce?', weightage: 7, zone: 'yellow', priority: 2, confidence: 3, topics: ['Fission, Fragmentation, Regeneration, Budding & Spore Formation', 'Sexual Reproduction in Flowering Plants (Double Fertilisation)', 'Human Male & Female Reproductive Systems', 'Contraceptive Methods & Reproductive Health'] },
  { subject: 'Science', title: 'Heredity', weightage: 5, zone: 'yellow', priority: 2, confidence: 3, topics: ['Mendel’s Monohybrid Cross (3:1 & 1:2:1)', 'Dihybrid Cross (9:3:3:1) & Independent Assortment', 'Sex Determination in Humans (XX/XY)'] },
  { subject: 'Science', title: 'Light — Reflection and Refraction', weightage: 8, zone: 'red', priority: 1, confidence: 2, topics: ['Concave & Convex Mirror Ray Diagrams', 'Mirror Formula, Sign Convention & Magnification', 'Snell’s Law & Refractive Index', 'Lens Formula, Ray Diagrams & Power (Dioptre)'] },
  { subject: 'Science', title: 'The Human Eye and the Colourful World', weightage: 5, zone: 'yellow', priority: 3, confidence: 3, topics: ['Power of Accommodation', 'Myopia, Hypermetropia & Presbyopia Correction', 'Dispersion through Glass Prism', 'Twinkling Stars, Tyndall Effect & Sky Colour'] },
  { subject: 'Science', title: 'Electricity', weightage: 8, zone: 'red', priority: 1, confidence: 2, topics: ['Electric Current, Potential Difference & Ohm’s Law', 'Factors Affecting Resistance & Resistivity', 'Series vs Parallel Combinations', 'Joule’s Law of Heating, Electric Power & kWh'] },
  { subject: 'Science', title: 'Magnetic Effects of Electric Current', weightage: 6, zone: 'yellow', priority: 2, confidence: 3, topics: ['Field Lines around Straight Wire, Loop & Solenoid', 'Right-Hand Thumb Rule & Fleming’s Left-Hand Rule', 'AC vs DC & Domestic Electric Circuits (Fuse, Earthing)'] },
  { subject: 'Science', title: 'Our Environment', weightage: 5, zone: 'green', priority: 4, confidence: 4, topics: ['Biotic/Abiotic Components & Food Webs', '10% Energy Law & Biological Magnification', 'Ozone Layer Depletion & Waste Management'] },

  // Social Science (All 21 Individual NCERT Chapters — History, Geography, Civics, Economics)
  { subject: 'Social Science', title: 'History: The Rise of Nationalism in Europe', weightage: 6, zone: 'yellow', priority: 2, confidence: 3, topics: ['Frederic Sorrieu & Napoleonic Code (1804)', 'Age of Revolutions (1830–1848) & Frankfurt Parliament', 'Unification of Germany & Italy', 'Visualising the Nation & Balkan Tension'] },
  { subject: 'Social Science', title: 'History: Nationalism in India', weightage: 8, zone: 'red', priority: 1, confidence: 2, topics: ['Rowlatt Act, Jallianwala Bagh & Khilafat', 'Non-Cooperation Movement in Towns, Countryside & Plantations', 'Salt March & Civil Disobedience Movement', 'Sense of Collective Belonging & Congress Map Locations'] },
  { subject: 'Social Science', title: 'History: The Making of a Global World', weightage: 3, zone: 'green', priority: 4, confidence: 4, topics: ['Silk Routes Link the World', 'Food Travels (Spaghetti & Potato)', 'Conquest, Disease & Trade'] },
  { subject: 'Social Science', title: 'History: The Age of Industrialisation', weightage: 3, zone: 'green', priority: 4, confidence: 4, topics: ['Before the Industrial Revolution (Proto-industrialisation)', 'Hand Labour vs Steam Power', 'Industrialisation in the Colonies & Indian Weavers'] },
  { subject: 'Social Science', title: 'History: Print Culture and the Modern World', weightage: 5, zone: 'yellow', priority: 2, confidence: 3, topics: ['First Printed Books in China & Japan', 'Gutenberg Printing Press & Print Revolution', 'Religious Debates & Reading Mania', 'Print & Censorship in 19th-Century India'] },
  { subject: 'Social Science', title: 'Geography: Resources and Development', weightage: 4, zone: 'green', priority: 3, confidence: 4, topics: ['Resource Planning & Rio Agenda 21', 'Land Use Pattern & Land Degradation', 'Six Major Soil Types of India (Map)'] },
  { subject: 'Social Science', title: 'Geography: Forest and Wildlife Resources', weightage: 3, zone: 'green', priority: 4, confidence: 4, topics: ['Conservation of Forests & Project Tiger', 'Reserved, Protected & Unclassed Forests', 'Community Conservation (Chipko, Beej Bachao)'] },
  { subject: 'Social Science', title: 'Geography: Water Resources', weightage: 4, zone: 'yellow', priority: 3, confidence: 3, topics: ['Water Scarcity Causes', 'Multi-Purpose River Valley Projects & Major Dams (Map)', 'Traditional Rainwater Harvesting (Tankas, Bamboo Drip)'] },
  { subject: 'Social Science', title: 'Geography: Agriculture', weightage: 5, zone: 'yellow', priority: 2, confidence: 3, topics: ['Primitive, Intensive & Commercial Farming', 'Rabi, Kharif & Zaid Cropping Seasons', 'Major Crops (Rice, Wheat, Millets, Tea, Cotton, Sugarcane)', 'Institutional & Technological Reforms'] },
  { subject: 'Social Science', title: 'Geography: Minerals and Energy Resources', weightage: 5, zone: 'yellow', priority: 2, confidence: 3, topics: ['Mode of Occurrence of Minerals', 'Iron Ore, Manganese, Bauxite & Mica (Map)', 'Coal, Petroleum & Natural Gas', 'Solar, Wind, Biogas & Geothermal Energy'] },
  { subject: 'Social Science', title: 'Geography: Manufacturing Industries', weightage: 5, zone: 'yellow', priority: 2, confidence: 3, topics: ['Importance of Manufacturing & Industrial Location', 'Agro-based (Cotton, Sugar) & Mineral-based (Iron & Steel, Aluminium)', 'IT & Electronics Industry', 'Industrial Pollution & Control'] },
  { subject: 'Social Science', title: 'Geography: Lifelines of National Economy (Map Work)', weightage: 2, zone: 'green', priority: 4, confidence: 4, topics: ['Major Sea Ports (Kandla, Mumbai, Kochi, Chennai, Kolkata)', 'International Airports (Delhi, Mumbai, Chennai, Kolkata, Hyderabad)'] },
  { subject: 'Social Science', title: 'Civics: Power-Sharing', weightage: 5, zone: 'green', priority: 3, confidence: 4, topics: ['Ethnic Composition of Belgium & Sri Lanka', 'Majoritarianism vs Belgian Accommodation', 'Four Forms of Power Sharing'] },
  { subject: 'Social Science', title: 'Civics: Federalism', weightage: 5, zone: 'yellow', priority: 2, confidence: 3, topics: ['Coming Together vs Holding Together Federations', 'Union, State & Concurrent Lists', 'Linguistic States, Language Policy & 1992 Decentralisation'] },
  { subject: 'Social Science', title: 'Civics: Gender, Religion and Caste', weightage: 4, zone: 'yellow', priority: 3, confidence: 3, topics: ['Sexual Division of Labour & Women’s Representation', 'Communalism & Secular State Provisions', 'Caste in Politics & Politics in Caste'] },
  { subject: 'Social Science', title: 'Civics: Political Parties', weightage: 5, zone: 'yellow', priority: 2, confidence: 3, topics: ['Functions & Necessity of Political Parties', 'National vs State Party Recognition Criteria', 'Four Challenges to Political Parties & Reforms'] },
  { subject: 'Social Science', title: 'Civics: Outcomes of Democracy', weightage: 4, zone: 'green', priority: 3, confidence: 4, topics: ['Accountable, Responsive & Legitimate Government', 'Economic Growth & Reduction of Inequality', 'Accommodation of Social Diversity & Dignity'] },
  { subject: 'Social Science', title: 'Economics: Development', weightage: 5, zone: 'green', priority: 3, confidence: 4, topics: ['Conflicting Developmental Goals', 'Per Capita Income & World Bank Criteria', 'UNDP Human Development Index (HDI) & Sustainability'] },
  { subject: 'Social Science', title: 'Economics: Sectors of the Indian Economy', weightage: 5, zone: 'yellow', priority: 2, confidence: 3, topics: ['Primary, Secondary & Tertiary Sectors & GDP Calculation', 'Disguised Unemployment & MGNREGA 2005', 'Organised vs Unorganised & Public vs Private Sectors'] },
  { subject: 'Social Science', title: 'Economics: Money and Credit', weightage: 5, zone: 'yellow', priority: 2, confidence: 3, topics: ['Double Coincidence of Wants & Modern Money', 'Loan Activities of Banks & Terms of Credit', 'Formal vs Informal Credit & Self-Help Groups (SHGs)'] },
  { subject: 'Social Science', title: 'Economics: Globalisation and the Indian Economy', weightage: 4, zone: 'yellow', priority: 3, confidence: 3, topics: ['MNCs & Interlinking Production Across Countries', 'Factors Enabling Globalisation (Technology & Liberalisation)', 'G20 / Trade Barriers & Fair Globalisation'] },

  // English (20 Individual NCERT First Flight, Footprints Without Feet & Skills Chapters)
  { subject: 'English', title: 'First Flight Ch 1: A Letter to God (+ Dust of Snow & Fire and Ice)', weightage: 4, zone: 'green', priority: 3, confidence: 4, topics: ['Prose: A Letter to God (Lencho)', 'Poem: Dust of Snow', 'Poem: Fire and Ice (Robert Frost)'] },
  { subject: 'English', title: 'First Flight Ch 2: Nelson Mandela (+ A Tiger in the Zoo)', weightage: 5, zone: 'yellow', priority: 2, confidence: 3, topics: ['Long Walk to Freedom (Mandela)', 'Poem: A Tiger in the Zoo', 'Extract & Inference Questions'] },
  { subject: 'English', title: 'First Flight Ch 3: Two Stories about Flying (+ Wild Animals & Ball Poem)', weightage: 5, zone: 'yellow', priority: 2, confidence: 3, topics: ['His First Flight & The Black Aeroplane', 'Poem: How to Tell Wild Animals', 'Poem: The Ball Poem (John Berryman)'] },
  { subject: 'English', title: 'First Flight Ch 4: From the Diary of Anne Frank (+ Amanda!)', weightage: 5, zone: 'yellow', priority: 2, confidence: 3, topics: ['From the Diary of Anne Frank', 'Poem: Amanda! (Robin Klein)', 'Character & Theme Answers'] },
  { subject: 'English', title: 'First Flight Ch 5: Glimpses of India (+ The Trees)', weightage: 5, zone: 'yellow', priority: 3, confidence: 3, topics: ['A Baker from Goa, Coorg & Tea from Assam', 'Poem: The Trees (Adrienne Rich)', 'Cultural & Literary Analysis'] },
  { subject: 'English', title: 'First Flight Ch 6: Mijbil the Otter (+ Fog)', weightage: 4, zone: 'green', priority: 3, confidence: 4, topics: ['Prose: Mijbil the Otter (Gavin Maxwell)', 'Poem: Fog (Carl Sandburg)', 'Metaphor & Imagery'] },
  { subject: 'English', title: 'First Flight Ch 7: Madam Rides the Bus (+ Custard the Dragon)', weightage: 4, zone: 'yellow', priority: 3, confidence: 3, topics: ['Prose: Madam Rides the Bus (Valli)', 'Poem: The Tale of Custard the Dragon', 'Ballad & Humour'] },
  { subject: 'English', title: 'First Flight Ch 8: The Sermon at Benares (+ For Anne Gregory)', weightage: 4, zone: 'yellow', priority: 3, confidence: 3, topics: ['The Sermon at Benares (Kisa Gotami)', 'Poem: For Anne Gregory (W.B. Yeats)', 'Philosophical Long Answers'] },
  { subject: 'English', title: 'First Flight Ch 9: The Proposal (One-Act Play)', weightage: 4, zone: 'yellow', priority: 3, confidence: 3, topics: ['Anton Chekhov One-Act Play', 'Chubukov, Lomov & Natalya Character Sketches', 'Dialogue Extract Questions'] },
  { subject: 'English', title: 'Footprints Ch 1: A Triumph of Surgery', weightage: 3, zone: 'green', priority: 3, confidence: 4, topics: ['Tricki, Mrs Pumphrey & Dr Herriot', 'Theme of Over-Indulgence'] },
  { subject: 'English', title: 'Footprints Ch 2: The Thief’s Story', weightage: 3, zone: 'green', priority: 3, confidence: 4, topics: ['Hari Singh & Anil’s Trust', 'Redemption & Values'] },
  { subject: 'English', title: 'Footprints Ch 3: The Midnight Visitor', weightage: 3, zone: 'yellow', priority: 3, confidence: 3, topics: ['Ausable, Fowler & Max', 'Presence of Mind & Balcony Trick'] },
  { subject: 'English', title: 'Footprints Ch 4: A Question of Trust', weightage: 3, zone: 'yellow', priority: 3, confidence: 3, topics: ['Horace Danby & the Lady in Red', 'Irony & Character Sketch'] },
  { subject: 'English', title: 'Footprints Ch 5: Footprints Without Feet', weightage: 4, zone: 'yellow', priority: 2, confidence: 3, topics: ['Griffin’s Invisibility Formula', 'Misuse of Science Theme'] },
  { subject: 'English', title: 'Footprints Ch 6: The Making of a Scientist', weightage: 4, zone: 'yellow', priority: 2, confidence: 3, topics: ['Richard Ebright’s Butterfly Research', 'Scientific Curiosity & Perseverance'] },
  { subject: 'English', title: 'Footprints Ch 7: The Necklace', weightage: 4, zone: 'yellow', priority: 2, confidence: 3, topics: ['Matilda Loisel’s Pride & Sacrifice', 'Irony of the Diamond Necklace'] },
  { subject: 'English', title: 'Footprints Ch 8: Bholi', weightage: 4, zone: 'green', priority: 3, confidence: 4, topics: ['Sulekha’s Teacher & Empowerment', 'Standing Up Against Dowry'] },
  { subject: 'English', title: 'Footprints Ch 9: The Book That Saved the Earth', weightage: 3, zone: 'green', priority: 4, confidence: 4, topics: ['Think-Tank, Noodle & Mother Goose', 'Satire & Humour'] },
  { subject: 'English', title: 'Reading Comprehension & Integrated Grammar', weightage: 14, zone: 'yellow', priority: 2, confidence: 3, topics: ['Discursive & Case-Based Unseen Passages', 'Tenses, Modals & Determiners', 'Subject-Verb Concord & Reported Speech'] },
  { subject: 'English', title: 'Writing Skills: Formal Letters & Analytical Paragraph', weightage: 10, zone: 'yellow', priority: 2, confidence: 3, topics: ['Letter to Editor & Complaint Letter', 'Order & Enquiry Letters', 'Analytical Paragraph from Charts/Data'] },

  // Hindi Course A (17 Individual NCERT Kshitij, Kritika & Grammar/Writing Chapters)
  { subject: 'Hindi', title: 'Kshitij Poetry 1: Surdas Ke Pad', weightage: 4, zone: 'yellow', priority: 2, confidence: 3, topics: ['Four Bhramargeet Pad Meaning', 'Gopis’ Bhakti & Uddhav Dialogue'] },
  { subject: 'Hindi', title: 'Kshitij Poetry 2: Ram-Lakshman-Parashuram Samvad', weightage: 5, zone: 'yellow', priority: 2, confidence: 3, topics: ['Tulsidas Chaupai & Doha Meaning', 'Lakshman’s Wit & Parashuram’s Anger'] },
  { subject: 'Hindi', title: 'Kshitij Poetry 3: Aatmakathya (Jaishankar Prasad)', weightage: 3, zone: 'yellow', priority: 3, confidence: 3, topics: ['Chhayavad Symbolism', 'Poet’s Humility & Extract Answers'] },
  { subject: 'Hindi', title: 'Kshitij Poetry 4: Utsah & At Nahi Rahi Hai (Nirala)', weightage: 4, zone: 'yellow', priority: 2, confidence: 3, topics: ['Utsah — Badal Invocation', 'At Nahi Rahi Hai — Phagun Spring Beauty'] },
  { subject: 'Hindi', title: 'Kshitij Poetry 5: Yeh Danturit Muskan & Fasal (Nagarjun)', weightage: 4, zone: 'green', priority: 3, confidence: 4, topics: ['Child’s Innocent Smile Imagery', 'Fasal — Soil, Water, Air & Farmers’ Labour'] },
  { subject: 'Hindi', title: 'Kshitij Poetry 6: Sangatkar (Manglesh Dabral)', weightage: 3, zone: 'green', priority: 3, confidence: 4, topics: ['Role of Supporting Accompanist', 'Humility & Teamwork Message'] },
  { subject: 'Hindi', title: 'Kshitij Prose 1: Netaji Ka Chashma', weightage: 4, zone: 'green', priority: 3, confidence: 4, topics: ['Haldaar Sahab, Paanwala & Captain', 'Patriotism of Ordinary Citizens'] },
  { subject: 'Hindi', title: 'Kshitij Prose 2: Balgobin Bhagat', weightage: 4, zone: 'green', priority: 3, confidence: 4, topics: ['Ramvriksh Benipuri Character Sketch', 'Social Reform & Kabir’s Ideals'] },
  { subject: 'Hindi', title: 'Kshitij Prose 3: Lakhnavi Andaz', weightage: 4, zone: 'yellow', priority: 3, confidence: 3, topics: ['Yashpal Satire on Nawab Sahab', 'Feudal Pretension vs Story Realism'] },
  { subject: 'Hindi', title: 'Kshitij Prose 4: Ek Kahani Yeh Bhi', weightage: 4, zone: 'yellow', priority: 3, confidence: 3, topics: ['Mannu Bhandari Autobiography', 'Role of Father & Teacher Sheela Agrawal'] },
  { subject: 'Hindi', title: 'Kshitij Prose 5: Naubatkhane Mein Ibadat', weightage: 3, zone: 'yellow', priority: 3, confidence: 3, topics: ['Ustad Bismillah Khan Biography', 'Ganga-Jamuni Tehzeeb & Shehnai'] },
  { subject: 'Hindi', title: 'Kshitij Prose 6: Sanskriti', weightage: 3, zone: 'yellow', priority: 3, confidence: 3, topics: ['Sabhyata vs Sanskriti Distinction', 'Human Welfare & Invention'] },
  { subject: 'Hindi', title: 'Kritika Ch 1: Mata Ka Anchal', weightage: 4, zone: 'green', priority: 3, confidence: 4, topics: ['Bholanath’s Childhood Games', 'Mother’s Protective Affection'] },
  { subject: 'Hindi', title: 'Kritika Ch 2: Sana-Sana Hath Jodi', weightage: 4, zone: 'yellow', priority: 2, confidence: 3, topics: ['Sikkim & Yoomthang Travelogue', 'Mountain Life & Army Sacrifice'] },
  { subject: 'Hindi', title: 'Kritika Ch 3: Main Kyon Likhta Hoon', weightage: 3, zone: 'yellow', priority: 3, confidence: 3, topics: ['Agyeya’s Inner Creative Impulse', 'Hiroshima Experience'] },
  { subject: 'Hindi', title: 'Hindi Grammar: Vakya Bhed, Vachya, Pad Parichay & Alankar', weightage: 16, zone: 'yellow', priority: 2, confidence: 3, topics: ['Rachna Ke Aadhar Par Vakya Bhed', 'Vachya Bhed & Transformation', 'Pad Parichay', 'Alankar (Shlesh, Utpreksha, Atishayokti, Manvikaran)'] },
  { subject: 'Hindi', title: 'Hindi Unseen Passages & Writing (Paragraph, Letter, Email, Ad)', weightage: 20, zone: 'green', priority: 3, confidence: 4, topics: ['Unseen Prose & Poetry Comprehension', 'Anuchchhed & Formal/Informal Letters', 'Swavritt (Bio-data) & Formal Email', 'Vigyapan & Sandesh Lekhan'] },
];

export function buildInitialChaptersForGrade(uid: string, grade: GradeLevel): Omit<ChapterProgress, 'updatedAt'>[] {
  const catalog = grade === '9' ? CLASS_9_CATALOG : CLASS_10_CATALOG;
  return catalog.map((item, idx) => {
    const slug = item.subject.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    const id = `ch_${grade}_${slug}_${idx + 1}`;
    const topics: TopicItem[] = item.topics.map((t, tIdx) => ({
      id: `tp_${idx + 1}_${tIdx + 1}`,
      title: t,
      done: false,
    }));
    return {
      id,
      uid,
      grade,
      subject: item.subject,
      title: item.title,
      titleHi: item.title,
      orderIndex: idx,
      priority: item.priority,
      weightage: item.weightage,
      zone: item.zone,
      aiSuggestedZone: item.zone,
      zoneOverridden: false,
      completed: false,
      completedAt: '',
      confidence: item.confidence,
      hoursSpent: 0,
      notes: '',
      topics,
      revisionStage: 0,
      nextRevisionDate: '',
      lastRevisedDate: '',
      customIntervals: [],
      quizAttempts: 0,
      quizCorrect: 0,
    };
  });
}

export function buildStarterExamsForGrade(uid: string, grade: GradeLevel): Omit<ExamDate, 'updatedAt'>[] {
  const now = new Date();
  const examYear = now.getMonth() >= 3 ? now.getFullYear() + 1 : now.getFullYear();
  const pad = (m: number, d: number) => `${examYear}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const label = grade === '10' ? 'CBSE Board Exam (Approx.)' : 'CBSE Annual Exam (Approx.)';
  return [
    {
      id: `exam_${grade}_english`,
      uid,
      grade,
      subject: 'English',
      examTitle: `${label} — English Language & Literature`,
      examDate: pad(2, 15),
      targetMarks: 95,
      isApproximate: true,
      notes: 'Approximate CBSE window — update once your school or official CBSE datesheet is released.',
    },
    {
      id: `exam_${grade}_science`,
      uid,
      grade,
      subject: 'Science',
      examTitle: `${label} — Science`,
      examDate: pad(2, 21),
      targetMarks: 95,
      isApproximate: true,
      notes: 'Approximate CBSE window — focus on NCERT diagrams, ray diagrams, and balanced equations.',
    },
    {
      id: `exam_${grade}_hindi`,
      uid,
      grade,
      subject: 'Hindi',
      examTitle: `${label} — Hindi Course A`,
      examDate: pad(2, 26),
      targetMarks: 94,
      isApproximate: true,
      notes: 'Approximate CBSE window — revise grammar rules and writing formats.',
    },
    {
      id: `exam_${grade}_social`,
      uid,
      grade,
      subject: 'Social Science',
      examTitle: `${label} — Social Science`,
      examDate: pad(3, 3),
      targetMarks: 94,
      isApproximate: true,
      notes: 'Approximate CBSE window — practice History & Geography map work thoroughly.',
    },
    {
      id: `exam_${grade}_maths`,
      uid,
      grade,
      subject: 'Mathematics',
      examTitle: `${label} — Mathematics Standard`,
      examDate: pad(3, 10),
      targetMarks: 96,
      isApproximate: true,
      notes: 'Approximate CBSE window — solve NCERT Exemplar and 5 timed sample papers.',
    },
  ];
}

export const BADGE_CATALOG: BadgeDefinition[] = [
  { id: 'first_chapter', title: 'First Milestone', description: 'Complete your very first CBSE chapter', xpBonus: 50, category: 'syllabus' },
  { id: 'streak_3', title: '3-Day Igniter', description: 'Maintain a 3-day study streak', xpBonus: 75, category: 'streak' },
  { id: 'streak_7', title: 'Weekly Momentum', description: 'Keep an unbroken 7-day study streak', xpBonus: 150, category: 'streak' },
  { id: 'rev_234_cycle', title: '234 Memory Master', description: 'Complete all 3 initial 2-3-4 revision cycles for a chapter', xpBonus: 120, category: 'revision' },
  { id: 'green_wave', title: 'Green Zone Wave', description: 'Move 5 chapters into the Green Zone', xpBonus: 125, category: 'mastery' },
  { id: 'syllabus_50', title: 'Halfway Hero', description: 'Reach 50% syllabus completion', xpBonus: 200, category: 'syllabus' },
  { id: 'syllabus_100', title: 'Syllabus Finisher', description: 'Finish 100% syllabus & unlock Revision Mode', xpBonus: 500, category: 'syllabus' },
  { id: 'quiz_ace', title: 'Quiz Sharpener', description: 'Score 80%+ on a practice quiz', xpBonus: 100, category: 'practice' },
  { id: 'xp_1000', title: '1,000 XP Scholar', description: 'Cross 1,000 total study XP', xpBonus: 150, category: 'mastery' },
];
