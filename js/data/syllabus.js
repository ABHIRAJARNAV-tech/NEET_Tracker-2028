// Complete NEET UG 4-Subject Syllabus Catalog & Clean Presets

export const SUBJECTS = [
  { id: 'Physics', label: 'Physics', colorVar: '--sub-phy', maxMarks: 180 },
  { id: 'Chemistry', label: 'Chemistry', colorVar: '--sub-chem', maxMarks: 180 },
  { id: 'Botany', label: 'Botany', colorVar: '--sub-bot', maxMarks: 180 },
  { id: 'Zoology', label: 'Zoology', colorVar: '--sub-zoo', maxMarks: 180 }
];

export const NEET_SYLLABUS = [
  // Physics — Class 11
  { id: 'phy-math', subject: 'Physics', classLevel: '11', name: 'Basic Maths & Vectors', weightage: 'Medium', targetLectures: 14 },
  { id: 'phy-units', subject: 'Physics', classLevel: '11', name: 'Units and Measurements', weightage: 'High', targetLectures: 6 },
  { id: 'phy-1d', subject: 'Physics', classLevel: '11', name: 'Motion in a Straight Line', weightage: 'Medium', targetLectures: 8 },
  { id: 'phy-2d', subject: 'Physics', classLevel: '11', name: 'Motion in a Plane', weightage: 'Medium', targetLectures: 9 },
  { id: 'phy-nlm', subject: 'Physics', classLevel: '11', name: 'Laws of Motion', weightage: 'High', targetLectures: 12 },
  { id: 'phy-wep', subject: 'Physics', classLevel: '11', name: 'Work, Energy and Power', weightage: 'High', targetLectures: 9 },
  { id: 'phy-rot', subject: 'Physics', classLevel: '11', name: 'System of Particles and Rotational Motion', weightage: 'High', targetLectures: 14 },
  { id: 'phy-grav', subject: 'Physics', classLevel: '11', name: 'Gravitation', weightage: 'Medium', targetLectures: 6 },
  { id: 'phy-solids', subject: 'Physics', classLevel: '11', name: 'Mechanical Properties of Solids', weightage: 'Low', targetLectures: 4 },
  { id: 'phy-fluids', subject: 'Physics', classLevel: '11', name: 'Mechanical Properties of Fluids', weightage: 'Medium', targetLectures: 8 },
  { id: 'phy-thermal', subject: 'Physics', classLevel: '11', name: 'Thermal Properties of Matter', weightage: 'Medium', targetLectures: 7 },
  { id: 'phy-thermo', subject: 'Physics', classLevel: '11', name: 'Thermodynamics', weightage: 'High', targetLectures: 8 },
  { id: 'phy-ktg', subject: 'Physics', classLevel: '11', name: 'Kinetic Theory of Gases', weightage: 'Medium', targetLectures: 4 },
  { id: 'phy-shm', subject: 'Physics', classLevel: '11', name: 'Oscillations', weightage: 'Medium', targetLectures: 7 },
  { id: 'phy-waves', subject: 'Physics', classLevel: '11', name: 'Waves', weightage: 'Medium', targetLectures: 7 },
  // Physics — Class 12
  { id: 'phy-elec', subject: 'Physics', classLevel: '12', name: 'Electric Charges and Fields', weightage: 'High', targetLectures: 10 },
  { id: 'phy-pot', subject: 'Physics', classLevel: '12', name: 'Electrostatic Potential and Capacitance', weightage: 'High', targetLectures: 10 },
  { id: 'phy-curr', subject: 'Physics', classLevel: '12', name: 'Current Electricity', weightage: 'High', targetLectures: 11 },
  { id: 'phy-mag', subject: 'Physics', classLevel: '12', name: 'Moving Charges and Magnetism', weightage: 'High', targetLectures: 10 },
  { id: 'phy-emi', subject: 'Physics', classLevel: '12', name: 'Electromagnetic Induction & AC', weightage: 'High', targetLectures: 10 },
  { id: 'phy-ray', subject: 'Physics', classLevel: '12', name: 'Ray Optics and Optical Instruments', weightage: 'High', targetLectures: 12 },
  { id: 'phy-waveopt', subject: 'Physics', classLevel: '12', name: 'Wave Optics', weightage: 'Medium', targetLectures: 7 },
  { id: 'phy-modern', subject: 'Physics', classLevel: '12', name: 'Dual Nature, Atoms & Nuclei', weightage: 'High', targetLectures: 11 },
  { id: 'phy-semi', subject: 'Physics', classLevel: '12', name: 'Semiconductor Electronics', weightage: 'High', targetLectures: 8 },

  // Chemistry — Class 11
  { id: 'chem-mole', subject: 'Chemistry', classLevel: '11', name: 'Some Basic Concepts of Chemistry', weightage: 'High', targetLectures: 12 },
  { id: 'chem-atom', subject: 'Chemistry', classLevel: '11', name: 'Structure of Atom', weightage: 'High', targetLectures: 12 },
  { id: 'chem-per', subject: 'Chemistry', classLevel: '11', name: 'Classification of Elements & Periodicity', weightage: 'Medium', targetLectures: 7 },
  { id: 'chem-bond', subject: 'Chemistry', classLevel: '11', name: 'Chemical Bonding and Molecular Structure', weightage: 'High', targetLectures: 16 },
  { id: 'chem-thermo', subject: 'Chemistry', classLevel: '11', name: 'Chemical Thermodynamics', weightage: 'High', targetLectures: 13 },
  { id: 'chem-eq', subject: 'Chemistry', classLevel: '11', name: 'Equilibrium (Chemical & Ionic)', weightage: 'High', targetLectures: 16 },
  { id: 'chem-redox', subject: 'Chemistry', classLevel: '11', name: 'Redox Reactions', weightage: 'Medium', targetLectures: 6 },
  { id: 'chem-goc', subject: 'Chemistry', classLevel: '11', name: 'Organic Chemistry: Basic Principles & IUPAC', weightage: 'High', targetLectures: 15 },
  { id: 'chem-hydro', subject: 'Chemistry', classLevel: '11', name: 'Hydrocarbons', weightage: 'High', targetLectures: 12 },
  // Chemistry — Class 12
  { id: 'chem-sol', subject: 'Chemistry', classLevel: '12', name: 'Solutions', weightage: 'High', targetLectures: 9 },
  { id: 'chem-echem', subject: 'Chemistry', classLevel: '12', name: 'Electrochemistry', weightage: 'High', targetLectures: 10 },
  { id: 'chem-kin', subject: 'Chemistry', classLevel: '12', name: 'Chemical Kinetics', weightage: 'High', targetLectures: 8 },
  { id: 'chem-df', subject: 'Chemistry', classLevel: '12', name: 'd and f Block Elements', weightage: 'High', targetLectures: 7 },
  { id: 'chem-coord', subject: 'Chemistry', classLevel: '12', name: 'Coordination Compounds', weightage: 'High', targetLectures: 10 },
  { id: 'chem-halo', subject: 'Chemistry', classLevel: '12', name: 'Haloalkanes and Haloarenes', weightage: 'Medium', targetLectures: 8 },
  { id: 'chem-alc', subject: 'Chemistry', classLevel: '12', name: 'Alcohols, Phenols and Ethers', weightage: 'High', targetLectures: 9 },
  { id: 'chem-ald', subject: 'Chemistry', classLevel: '12', name: 'Aldehydes, Ketones & Carboxylic Acids', weightage: 'High', targetLectures: 12 },
  { id: 'chem-amine', subject: 'Chemistry', classLevel: '12', name: 'Amines & Biomolecules', weightage: 'High', targetLectures: 10 },

  // Botany — Class 11
  { id: 'bot-living', subject: 'Botany', classLevel: '11', name: 'The Living World', weightage: 'Low', targetLectures: 4 },
  { id: 'bot-bio', subject: 'Botany', classLevel: '11', name: 'Biological Classification', weightage: 'High', targetLectures: 8 },
  { id: 'bot-plant', subject: 'Botany', classLevel: '11', name: 'Plant Kingdom', weightage: 'High', targetLectures: 8 },
  { id: 'bot-morph', subject: 'Botany', classLevel: '11', name: 'Morphology of Flowering Plants', weightage: 'High', targetLectures: 10 },
  { id: 'bot-anat', subject: 'Botany', classLevel: '11', name: 'Anatomy of Flowering Plants', weightage: 'High', targetLectures: 7 },
  { id: 'bot-cell', subject: 'Botany', classLevel: '11', name: 'Cell: The Unit of Life', weightage: 'High', targetLectures: 11 },
  { id: 'bot-cycle', subject: 'Botany', classLevel: '11', name: 'Cell Cycle and Cell Division', weightage: 'High', targetLectures: 7 },
  { id: 'bot-photo', subject: 'Botany', classLevel: '11', name: 'Photosynthesis in Higher Plants', weightage: 'High', targetLectures: 9 },
  { id: 'bot-resp', subject: 'Botany', classLevel: '11', name: 'Respiration in Plants', weightage: 'Medium', targetLectures: 6 },
  { id: 'bot-pgr', subject: 'Botany', classLevel: '11', name: 'Plant Growth and Development', weightage: 'Medium', targetLectures: 5 },
  // Botany — Class 12
  { id: 'bot-repro', subject: 'Botany', classLevel: '12', name: 'Sexual Reproduction in Flowering Plants', weightage: 'High', targetLectures: 9 },
  { id: 'bot-inh', subject: 'Botany', classLevel: '12', name: 'Principles of Inheritance and Variation', weightage: 'High', targetLectures: 12 },
  { id: 'bot-mol', subject: 'Botany', classLevel: '12', name: 'Molecular Basis of Inheritance', weightage: 'High', targetLectures: 13 },
  { id: 'bot-mic', subject: 'Botany', classLevel: '12', name: 'Microbes in Human Welfare', weightage: 'Medium', targetLectures: 4 },
  { id: 'bot-eco', subject: 'Botany', classLevel: '12', name: 'Organisms, Populations & Ecosystem', weightage: 'High', targetLectures: 9 },
  { id: 'bot-biodiv', subject: 'Botany', classLevel: '12', name: 'Biodiversity and Conservation', weightage: 'Medium', targetLectures: 4 },

  // Zoology — Class 11
  { id: 'zoo-anim', subject: 'Zoology', classLevel: '11', name: 'Animal Kingdom', weightage: 'High', targetLectures: 13 },
  { id: 'zoo-struct', subject: 'Zoology', classLevel: '11', name: 'Structural Organisation in Animals', weightage: 'Medium', targetLectures: 8 },
  { id: 'zoo-biomol', subject: 'Zoology', classLevel: '11', name: 'Biomolecules', weightage: 'High', targetLectures: 9 },
  { id: 'zoo-breath', subject: 'Zoology', classLevel: '11', name: 'Breathing and Exchange of Gases', weightage: 'Medium', targetLectures: 6 },
  { id: 'zoo-body', subject: 'Zoology', classLevel: '11', name: 'Body Fluids and Circulation', weightage: 'High', targetLectures: 8 },
  { id: 'zoo-excr', subject: 'Zoology', classLevel: '11', name: 'Excretory Products and their Elimination', weightage: 'Medium', targetLectures: 7 },
  { id: 'zoo-loco', subject: 'Zoology', classLevel: '11', name: 'Locomotion and Movement', weightage: 'Medium', targetLectures: 7 },
  { id: 'zoo-neur', subject: 'Zoology', classLevel: '11', name: 'Neural Control and Coordination', weightage: 'Medium', targetLectures: 7 },
  { id: 'zoo-chem', subject: 'Zoology', classLevel: '11', name: 'Chemical Coordination and Integration', weightage: 'High', targetLectures: 7 },
  // Zoology — Class 12
  { id: 'zoo-hrepro', subject: 'Zoology', classLevel: '12', name: 'Human Reproduction & Reproductive Health', weightage: 'High', targetLectures: 11 },
  { id: 'zoo-evol', subject: 'Zoology', classLevel: '12', name: 'Evolution', weightage: 'Medium', targetLectures: 7 },
  { id: 'zoo-health', subject: 'Zoology', classLevel: '12', name: 'Human Health and Disease', weightage: 'High', targetLectures: 9 },
  { id: 'zoo-biotech1', subject: 'Zoology', classLevel: '12', name: 'Biotechnology: Principles & Processes', weightage: 'High', targetLectures: 8 },
  { id: 'zoo-biotech2', subject: 'Zoology', classLevel: '12', name: 'Biotechnology and its Applications', weightage: 'High', targetLectures: 6 }
];

export function defaultWeeklySchedule() {
  return {
    0: { slot1: 'None', slotMode: 'mock', classes: [] }, // Sunday
    1: { slot1: 'Physics', slotMode: 'rev_prac', classes: ['Botany', 'Chemistry'] },
    2: { slot1: 'Chemistry', slotMode: 'rev_prac', classes: ['Physics', 'Zoology'] },
    3: { slot1: 'Botany', slotMode: 'rev_only', classes: ['Physics', 'Chemistry'] },
    4: { slot1: 'Zoology', slotMode: 'rev_prac', classes: ['Botany', 'Physics'] },
    5: { slot1: 'Physics', slotMode: 'prac_new', classes: ['Chemistry', 'Zoology'] },
    6: { slot1: 'Chemistry', slotMode: 'rev_prac', classes: ['Botany', 'Zoology'] }
  };
}

export function createBlankState(todayStr) {
  return {
    version: 'antigravity-v1',
    mode: 'blank',
    theme: 'obsidian',
    examDate: '2028-05-07',
    targetScore: 660,
    dailyGoalHours: 8,
    currentChapters: { Physics: '', Chemistry: '', Botany: '', Zoology: '' },
    chapterProgress: {},
    classes: [],
    backlogs: [],
    backlogMode: 'daily',
    backlogDailyTarget: 2,
    backlogDeadline: '2026-12-31',
    backlogDoneLog: [],
    pwClassesUntil: '2027-02-03',
    practice: [],
    mocks: [],
    mistakes: [],
    oneSlotQueues: {
      Physics: ['Units and Measurements', 'Laws of Motion', 'Work, Energy and Power'],
      Chemistry: ['Some Basic Concepts of Chemistry', 'Structure of Atom', 'Chemical Bonding and Molecular Structure'],
      Botany: ['Cell: The Unit of Life', 'Cell Cycle and Cell Division', 'Biological Classification'],
      Zoology: ['Animal Kingdom', 'Body Fluids and Circulation', 'Biomolecules']
    },
    oneSlotStartDate: todayStr,
    oneSlotDone: {},
    weeklySchedule: defaultWeeklySchedule(),
    revisionChecks: {},
    studyLogs: {}
  };
}

export function createSampleState(todayStr, shiftFn) {
  const d = n => shiftFn(todayStr, n);
  return {
    version: 'antigravity-v1',
    mode: 'sample',
    theme: 'obsidian',
    examDate: '2028-05-07',
    targetScore: 660,
    dailyGoalHours: 8,
    currentChapters: {
      Physics: 'System of Particles and Rotational Motion',
      Chemistry: 'Organic Chemistry: Basic Principles & IUPAC',
      Botany: 'Photosynthesis in Higher Plants',
      Zoology: 'Excretory Products and their Elimination'
    },
    chapterProgress: {
      'phy-math': { lecturesDone: 14, ncertReads: 1, dppDone: true, pyqAttempted: 65, pyqCorrect: 58, confidence: 5, lastRevised: d(-6) },
      'phy-units': { lecturesDone: 6, ncertReads: 2, dppDone: true, pyqAttempted: 45, pyqCorrect: 42, confidence: 5, lastRevised: d(-4) },
      'phy-nlm': { lecturesDone: 12, ncertReads: 1, dppDone: true, pyqAttempted: 80, pyqCorrect: 68, confidence: 4, lastRevised: d(-2) },
      'phy-rot': { lecturesDone: 6, ncertReads: 1, dppDone: false, pyqAttempted: 24, pyqCorrect: 18, confidence: 3, lastRevised: d(-1) },
      'chem-mole': { lecturesDone: 12, ncertReads: 2, dppDone: true, pyqAttempted: 75, pyqCorrect: 69, confidence: 5, lastRevised: d(-5) },
      'chem-atom': { lecturesDone: 12, ncertReads: 2, dppDone: true, pyqAttempted: 70, pyqCorrect: 63, confidence: 4, lastRevised: d(-3) },
      'chem-goc': { lecturesDone: 10, ncertReads: 1, dppDone: true, pyqAttempted: 48, pyqCorrect: 44, confidence: 4, lastRevised: d(-1) },
      'bot-cell': { lecturesDone: 11, ncertReads: 3, dppDone: true, pyqAttempted: 95, pyqCorrect: 91, confidence: 5, lastRevised: d(-3) },
      'bot-cycle': { lecturesDone: 7, ncertReads: 3, dppDone: true, pyqAttempted: 62, pyqCorrect: 59, confidence: 5, lastRevised: d(-2) },
      'bot-photo': { lecturesDone: 6, ncertReads: 2, dppDone: true, pyqAttempted: 35, pyqCorrect: 31, confidence: 4, lastRevised: d(0) },
      'zoo-anim': { lecturesDone: 13, ncertReads: 2, dppDone: true, pyqAttempted: 88, pyqCorrect: 79, confidence: 4, lastRevised: d(-4) },
      'zoo-body': { lecturesDone: 8, ncertReads: 2, dppDone: true, pyqAttempted: 60, pyqCorrect: 56, confidence: 5, lastRevised: d(-2) },
      'zoo-excr': { lecturesDone: 5, ncertReads: 1, dppDone: false, pyqAttempted: 28, pyqCorrect: 24, confidence: 4, lastRevised: d(-1) }
    },
    classes: [
      { id: 'c1', subject: 'Botany', chapter: 'Photosynthesis in Higher Plants', lectureNo: '06', date: d(-1), durationMin: 100, topic: 'Chemiosmosis & Calvin Cycle', status: 'completed', linkedDpp: { attempted: 20, correct: 18 } },
      { id: 'c2', subject: 'Zoology', chapter: 'Excretory Products and their Elimination', lectureNo: '05', date: d(-1), durationMin: 95, topic: 'Counter-Current Mechanism & Urine Concentration', status: 'completed', linkedDpp: { attempted: 15, correct: 13 } },
      { id: 'c3', subject: 'Chemistry', chapter: 'Organic Chemistry: Basic Principles & IUPAC', lectureNo: '10', date: d(-3), durationMin: 105, topic: 'Functional Group Priority & Polyfunctional IUPAC', status: 'completed', linkedDpp: { attempted: 25, correct: 23 } },
      { id: 'c4', subject: 'Physics', chapter: 'System of Particles and Rotational Motion', lectureNo: '06', date: d(-7), durationMin: 110, topic: 'Moment of Inertia & Parallel Axis Theorem', status: 'completed', linkedDpp: { attempted: 18, correct: 14 } },
      { id: 'c5', subject: 'Physics', chapter: 'System of Particles and Rotational Motion', lectureNo: '07', date: d(0), durationMin: 105, topic: 'Torque, Angular Momentum & Rolling Motion', status: 'pending', linkedDpp: null }
    ],
    backlogs: [
      { id: 'b1', subject: 'Chemistry', chapter: 'Chemical Bonding and Molecular Structure', pendingLectures: 6, priority: 'High', targetDate: d(14) },
      { id: 'b2', subject: 'Zoology', chapter: 'Biomolecules', pendingLectures: 4, priority: 'High', targetDate: d(10) },
      { id: 'b3', subject: 'Physics', chapter: 'Thermal Properties of Matter', pendingLectures: 3, priority: 'Medium', targetDate: d(18) }
    ],
    backlogDailyTarget: 2,
    backlogDoneLog: [{ date: d(-1), chapter: 'Chemical Bonding and Molecular Structure' }],
    practice: [
      { id: 'p1', date: d(0), subject: 'Botany', chapter: 'Photosynthesis in Higher Plants', source: 'NCERT Exemplar', attempted: 35, correct: 31, notes: 'C4 Kranz anatomy & Hatch-Slack steps' },
      { id: 'p2', date: d(-1), subject: 'Chemistry', chapter: 'Organic Chemistry: Basic Principles & IUPAC', source: 'DPP', attempted: 25, correct: 23, notes: 'Lowest locant rule edge cases' },
      { id: 'p3', date: d(-2), subject: 'Physics', chapter: 'Laws of Motion', source: 'PYQ', attempted: 40, correct: 34, notes: 'Pseudo force & wedge constraints' }
    ],
    mocks: [
      { id: 'm1', date: d(-28), title: 'Minor Test 01 — Foundation', phy: 132, chem: 140, bot: 158, zoo: 154, notes: 'Silly sign mistakes in kinematics' },
      { id: 'm2', date: d(-21), title: 'Minor Test 02 — Mechanics & Mole', phy: 141, chem: 148, bot: 162, zoo: 158, notes: 'Better time pacing in Physics' },
      { id: 'm3', date: d(-14), title: 'Part Test 03 — Bio + Chem Boost', phy: 146, chem: 156, bot: 170, zoo: 164, notes: 'NCERT diagram statements nailed' },
      { id: 'm4', date: d(-7), title: 'Major Test 04 — Cumulative', phy: 152, chem: 160, bot: 172, zoo: 168, notes: 'Need faster rotational numericals' }
    ],
    mistakes: [
      { id: 'mv1', date: d(-2), subject: 'Physics', chapter: 'System of Particles and Rotational Motion', category: 'Formula Forgotten', question: 'Moment of inertia of hollow sphere vs solid sphere about tangent', fix: 'Solid: 7/5 MR², Hollow: 5/3 MR² — always add MR² via parallel axis theorem.', status: 'open' },
      { id: 'mv2', date: d(-4), subject: 'Botany', chapter: 'Photosynthesis in Higher Plants', category: 'NCERT Line Missed', question: 'Primary CO2 acceptor in C4 vs C3 plants and enzyme localization', fix: 'C4 mesophyll uses PEP (3C) + PEPcase; RuBisCO is strictly in bundle sheath.', status: 'open' },
      { id: 'mv3', date: d(-6), subject: 'Chemistry', chapter: 'Chemical Bonding and Molecular Structure', category: 'Conceptual Gap', question: 'Bond angle comparison between NH3, PH3, and NF3', fix: 'Electronegativity of side atom & Drago rule in PH3 (~93.5°).', status: 'resolved' }
    ],
    oneSlotQueues: {
      Physics: ['Basic Maths & Vectors', 'Units and Measurements', 'Laws of Motion', 'Work, Energy and Power'],
      Chemistry: ['Some Basic Concepts of Chemistry', 'Structure of Atom', 'Classification of Elements & Periodicity', 'Redox Reactions'],
      Botany: ['Cell: The Unit of Life', 'Cell Cycle and Cell Division', 'Biological Classification', 'Anatomy of Flowering Plants'],
      Zoology: ['Animal Kingdom', 'Breathing and Exchange of Gases', 'Body Fluids and Circulation']
    },
    oneSlotStartDate: d(-10),
    oneSlotDone: { [`${d(-2)}|Physics`]: true, [`${d(-1)}|Chemistry`]: true },
    weeklySchedule: defaultWeeklySchedule(),
    revisionChecks: { 'c3|D1': true, 'c4|D1': true, 'c4|D3': true },
    studyLogs: {
      [d(-6)]: { Physics: 2.5, Chemistry: 2.0, Botany: 1.5, Zoology: 1.5 },
      [d(-5)]: { Physics: 2.0, Chemistry: 2.5, Botany: 2.0, Zoology: 1.5 },
      [d(-4)]: { Physics: 3.0, Chemistry: 2.0, Botany: 1.5, Zoology: 2.0 },
      [d(-3)]: { Physics: 1.5, Chemistry: 3.0, Botany: 2.0, Zoology: 1.5 },
      [d(-2)]: { Physics: 2.5, Chemistry: 2.0, Botany: 2.5, Zoology: 1.5 },
      [d(-1)]: { Physics: 2.0, Chemistry: 2.5, Botany: 2.0, Zoology: 2.0 },
      [d(0)]: { Physics: 1.5, Chemistry: 1.0, Botany: 1.5, Zoology: 0.5 }
    }
  };
}
