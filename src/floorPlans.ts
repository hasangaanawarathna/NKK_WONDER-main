export type Floor = 1 | 2 | 3 | 4

export type PlanCategory =
  | 'classroom'
  | 'staff'
  | 'infirmary'
  | 'lounge'
  | 'hall'
  | 'reception'
  | 'deck'
  | 'corridor'
  | 'unverified'

export type PlanSpace = {
  id: string
  ja: string
  en: string
  category: PlanCategory
  d: string
  labelX: number
  labelY: number
  compact?: boolean
  selectable?: boolean
}

export type PlanDoor = {
  id: string
  x: number
  y: number
  rotation: number
  width: number
  swing?: 'cw' | 'ccw'
}

export type RestroomBlock = {
  id: string
  x: number
  y: number
  width: number
  height: number
  showLabel?: boolean
  unverifiedLabel?: boolean
}

export type LiftBlock = { x: number; y: number; width: number; height: number }
export type StairBlock = { x: number; y: number; width: number; height: number; horizontal?: boolean }

export type FloorPlanDefinition = {
  title: string
  en: string
  summary: string
  accessibleDescription: string
  outline: string
  structures: Array<{ id: string; d: string; tone: 'black' | 'white' }>
  spaces: PlanSpace[]
  doors: PlanDoor[]
  restrooms: RestroomBlock[]
  lift?: LiftBlock
  stairs?: StairBlock
  entrance?: { x: number; y: number; labelX: number; labelY: number }
  marker?: { x: number; y: number }
  notes: string[]
}

export const floorPlans: Record<Floor, FloorPlanDefinition> = {
  1: {
    title: '共用・管理フロア',
    en: 'Shared facilities',
    summary: '受付・ラウンジ・保健室',
    accessibleDescription: 'Irregular first-floor plan with the staff office and infirmary on the left, lounge below, a central hall, facilities on the right, stairs along the bottom, and the main entrance at the lower centre.',
    outline: 'M42 74 H430 V132 H554 V690 H472 V748 H104 V710 H42 Z',
    structures: [],
    spaces: [
      { id: 'staff', ja: '教員室・事務室', en: 'Staff Room / Office', category: 'staff', d: 'M48 82 H414 V178 H374 V252 H48 Z', labelX: 202, labelY: 142, compact: true, selectable: true },
      { id: 'unverified-orange', ja: '', en: '', category: 'unverified', d: 'M374 178 H438 V342 H374 Z', labelX: 406, labelY: 252 },
      { id: 'infirmary', ja: '保健室', en: 'Infirmary', category: 'infirmary', d: 'M94 252 H306 V370 H94 Z', labelX: 200, labelY: 306, selectable: true },
      { id: 'lounge', ja: 'ラウンジ', en: 'Lounge', category: 'lounge', d: 'M48 370 H306 V690 H124 V650 H48 Z', labelX: 176, labelY: 516, selectable: true },
      { id: 'hall', ja: 'ホール', en: 'Hall', category: 'hall', d: 'M306 252 H448 V534 H424 V690 H306 Z', labelX: 365, labelY: 516, selectable: true },
      { id: 'reception', ja: '応接室', en: 'Reception Room', category: 'reception', d: 'M448 514 H548 V690 H448 Z', labelX: 498, labelY: 594, compact: true, selectable: true },
    ],
    doors: [
      { id: 'staff-door', x: 374, y: 220, rotation: 90, width: 30 },
      { id: 'infirmary-door', x: 306, y: 316, rotation: 90, width: 28 },
      { id: 'lounge-door', x: 306, y: 420, rotation: 90, width: 30 },
      { id: 'reception-door', x: 448, y: 556, rotation: 90, width: 28 },
    ],
    restrooms: [
      { id: 'restrooms', x: 448, y: 154, width: 100, height: 118, showLabel: true },
      { id: 'lower-facility', x: 448, y: 272, width: 100, height: 118, unverifiedLabel: true },
    ],
    lift: { x: 448, y: 390, width: 58, height: 82 },
    stairs: { x: 104, y: 690, width: 274, height: 58, horizontal: true },
    entrance: { x: 402, y: 690, labelX: 402, labelY: 728 },
    marker: { x: 358, y: 348 },
    notes: [
      'The narrow orange space beside the staff office and the lower blue/pink facility label are not legible in the supplied photograph.',
      'Door openings are shown, but hinge and swing directions are omitted where the photograph is not clear enough to verify them.',
      'The Japanese entrance wording and the lower blue/pink facility label are not independently legible at this resolution.',
    ],
  },
  2: {
    title: '教室フロア',
    en: 'Classrooms',
    summary: '5教室 · Rooms 821–824B',
    accessibleDescription: 'Second-floor plan with rooms 823, 822, and 821 stacked on the left; rooms 824A and 824B on the right; a narrow central corridor; and the lift over the staircase with restrooms to their right.',
    outline: 'M76 154 H318 V132 H354 V154 H460 Q510 154 510 194 V212 H512 V600 H428 V665 H354 V704 H76 Z',
    structures: [
      { id: 'roof-left', d: 'M50 126 H250 V48 L314 70 V132 H50 Z', tone: 'black' },
      { id: 'roof-transition', d: 'M250 48 L314 70 V122 H346 V154 H318 V132 H250 Z', tone: 'white' },
      { id: 'top-vestibule', d: 'M346 132 H458 Q510 132 510 184 V212 H354 V154 H346 Z', tone: 'white' },
    ],
    spaces: [
      { id: '823', ja: '823', en: 'Classroom', category: 'classroom', d: 'M82 172 H300 V330 H82 Z', labelX: 191, labelY: 246, selectable: true },
      { id: '822', ja: '822', en: 'Classroom', category: 'classroom', d: 'M44 330 H300 V500 H44 Z', labelX: 172, labelY: 408, selectable: true },
      { id: '821', ja: '821', en: 'Classroom', category: 'classroom', d: 'M82 500 H300 V680 H82 Z', labelX: 191, labelY: 584, selectable: true },
      { id: 'corridor', ja: '廊下', en: 'Corridor', category: 'corridor', d: 'M300 154 H360 V700 H300 Z', labelX: 330, labelY: 414, compact: true },
      { id: '824a', ja: '824A', en: 'Classroom', category: 'classroom', d: 'M360 172 H510 V320 H360 Z', labelX: 435, labelY: 242, selectable: true },
      { id: '824b', ja: '824B', en: 'Classroom', category: 'classroom', d: 'M360 320 H510 V445 H360 Z', labelX: 435, labelY: 378, selectable: true },
    ],
    doors: [
      { id: '823-door', x: 300, y: 276, rotation: 90, width: 28 },
      { id: '822-door', x: 300, y: 394, rotation: 90, width: 28 },
      { id: '821-door', x: 300, y: 530, rotation: 90, width: 28 },
      { id: '824a-door', x: 360, y: 278, rotation: 90, width: 28 },
      { id: '824b-door', x: 360, y: 382, rotation: 90, width: 28 },
    ],
    restrooms: [{ id: 'restrooms', x: 428, y: 445, width: 82, height: 155, showLabel: true }],
    lift: { x: 360, y: 445, width: 68, height: 75 },
    stairs: { x: 360, y: 520, width: 68, height: 145 },
    notes: ['Visible doorway gaps are retained, but exact classroom hinge and swing directions require a clearer source image and are therefore not asserted.'],
  },
  3: {
    title: '教室フロア',
    en: 'Classrooms',
    summary: '4教室 · Rooms 831–834',
    accessibleDescription: 'Third-floor plan with rooms 833, 832, and 831 stacked on the left; room 834 on the right; a narrow central corridor; and the lift over the staircase with restrooms to their right.',
    outline: 'M60 154 H296 V124 H354 V154 H438 Q480 154 480 194 V212 H536 V610 H430 V682 H354 V704 H60 Z',
    structures: [
      { id: 'roof-left', d: 'M118 124 V48 L272 74 L316 88 V132 H296 V154 H118 Z', tone: 'white' },
      { id: 'roof-wedge', d: 'M272 74 L326 88 V146 H296 V124 H272 Z', tone: 'black' },
      { id: 'top-vestibule', d: 'M326 132 H428 Q480 132 480 184 V212 H354 V154 H326 Z', tone: 'white' },
    ],
    spaces: [
      { id: '833', ja: '833', en: 'Classroom', category: 'classroom', d: 'M64 172 H294 V330 H64 Z', labelX: 179, labelY: 246, selectable: true },
      { id: '832', ja: '832', en: 'Classroom', category: 'classroom', d: 'M24 330 H294 V500 H24 Z', labelX: 159, labelY: 408, selectable: true },
      { id: '831', ja: '831', en: 'Classroom', category: 'classroom', d: 'M64 500 H294 V680 H64 Z', labelX: 179, labelY: 584, selectable: true },
      { id: 'corridor', ja: '廊下', en: 'Corridor', category: 'corridor', d: 'M294 154 H354 V700 H294 Z', labelX: 324, labelY: 414, compact: true },
      { id: '834', ja: '834', en: 'Classroom', category: 'classroom', d: 'M354 172 H534 V450 H354 Z', labelX: 444, labelY: 308, selectable: true },
    ],
    doors: [
      { id: '833-door', x: 294, y: 276, rotation: 90, width: 28 },
      { id: '832-door', x: 294, y: 394, rotation: 90, width: 28 },
      { id: '831-door', x: 294, y: 530, rotation: 90, width: 28 },
      { id: '834-door', x: 354, y: 382, rotation: 90, width: 28 },
    ],
    restrooms: [{ id: 'restrooms', x: 430, y: 450, width: 104, height: 160, showLabel: true }],
    lift: { x: 354, y: 450, width: 76, height: 80 },
    stairs: { x: 354, y: 530, width: 76, height: 152 },
    notes: ['Visible doorway gaps are retained, but exact classroom hinge and swing directions require a clearer source image and are therefore not asserted.'],
  },
  4: {
    title: '教室フロア',
    en: 'Classrooms',
    summary: '3教室 · Rooms 841–843',
    accessibleDescription: 'Fourth-floor plan with rooms 843, 842, and 841 stacked on the left; a narrow central corridor; an irregular wood deck to the upper right; and restrooms, lift, and stairs stacked vertically beside the corridor.',
    outline: 'M54 154 H292 V126 H350 V154 H544 V450 H444 V664 H350 V704 H54 Z',
    structures: [
      { id: 'roof-mass', d: 'M170 126 V40 L330 72 V154 H292 V126 Z', tone: 'black' },
      { id: 'top-vestibule', d: 'M330 126 H426 Q468 126 468 170 V202 H350 V154 H330 Z', tone: 'white' },
    ],
    spaces: [
      { id: '843', ja: '843', en: 'Classroom', category: 'classroom', d: 'M58 172 H290 V330 H58 Z', labelX: 174, labelY: 246, selectable: true },
      { id: '842', ja: '842', en: 'Classroom', category: 'classroom', d: 'M20 330 H290 V500 H20 Z', labelX: 155, labelY: 408, selectable: true },
      { id: '841', ja: '841', en: 'Classroom', category: 'classroom', d: 'M58 500 H290 V680 H58 Z', labelX: 174, labelY: 584, selectable: true },
      { id: 'corridor', ja: '廊下', en: 'Corridor', category: 'corridor', d: 'M290 154 H350 V700 H290 Z', labelX: 320, labelY: 414, compact: true },
      { id: 'wood-deck', ja: 'ウッドデッキ', en: 'Wood Deck', category: 'deck', d: 'M350 172 H520 V316 H500 V330 H444 V346 H350 Z', labelX: 435, labelY: 246, compact: true, selectable: true },
    ],
    doors: [
      { id: '843-door', x: 290, y: 276, rotation: 90, width: 28 },
      { id: '842-door', x: 290, y: 394, rotation: 90, width: 28 },
      { id: '841-door', x: 290, y: 530, rotation: 90, width: 28 },
      { id: 'deck-door', x: 350, y: 276, rotation: 90, width: 28 },
    ],
    restrooms: [{ id: 'restrooms', x: 350, y: 346, width: 94, height: 104, showLabel: true }],
    lift: { x: 350, y: 450, width: 94, height: 72 },
    stairs: { x: 350, y: 522, width: 94, height: 142 },
    notes: ['The wood-deck outline follows the visible right-side area; its smallest edge details and the deck-side hinge direction cannot be confirmed from the soft pixels, so no door swing is asserted.'],
  },
}

