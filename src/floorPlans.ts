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
  notes: string[]
}

export const floorPlans: Record<Floor, FloorPlanDefinition> = {
  1: {
    title: '共用・管理フロア',
    en: 'Shared facilities',
    summary: '受付・ラウンジ・保健室',
    accessibleDescription: 'First floor with an irregular staff office at upper left, infirmary and lounge below it, a central hall, toilets and lift on the right, a reception room at lower right, and a horizontal staircase along the bottom.',
    outline: 'M42 86 H394 V128 H558 V678 H474 V742 H98 V704 H42 Z',
    structures: [],
    spaces: [
      { id: 'staff', ja: '教員室・事務室', en: 'Staff Room / Office', category: 'staff', d: 'M48 92 H390 V184 H354 V254 H48 Z', labelX: 205, labelY: 142, compact: true, selectable: true },
      { id: 'unverified-orange', ja: '', en: '', category: 'unverified', d: 'M354 184 H426 V342 H390 V376 H354 Z', labelX: 390, labelY: 264 },
      { id: 'infirmary', ja: '保健室', en: 'Infirmary', category: 'infirmary', d: 'M92 254 H286 V374 H92 Z', labelX: 189, labelY: 310, selectable: true },
      { id: 'lounge', ja: 'ラウンジ', en: 'Lounge', category: 'lounge', d: 'M48 374 H286 V680 H120 V642 H48 Z', labelX: 164, labelY: 520, selectable: true },
      { id: 'hall', ja: 'ホール', en: 'Hall', category: 'hall', d: 'M286 254 H450 V680 H286 Z', labelX: 368, labelY: 505, selectable: true },
      { id: 'reception', ja: '応接室', en: 'Reception Room', category: 'reception', d: 'M450 456 H552 V680 H450 Z', labelX: 501, labelY: 566, compact: true, selectable: true },
    ],
    doors: [
      { id: 'staff-door', x: 354, y: 218, rotation: 90, width: 28, swing: 'cw' },
      { id: 'infirmary-door', x: 286, y: 322, rotation: 90, width: 28, swing: 'ccw' },
      { id: 'lounge-door', x: 286, y: 422, rotation: 90, width: 30, swing: 'cw' },
      { id: 'reception-door', x: 450, y: 554, rotation: 90, width: 28, swing: 'ccw' },
    ],
    restrooms: [{ id: 'restrooms', x: 450, y: 150, width: 102, height: 128, showLabel: true }],
    lift: { x: 450, y: 300, width: 66, height: 84 },
    stairs: { x: 98, y: 680, width: 302, height: 62, horizontal: true },
    entrance: { x: 420, y: 680, labelX: 420, labelY: 727 },
    notes: [
      'The permanent location indicator has been removed as requested.',
      'The narrow orange area beside the staff office is retained because its label is not legible in the photograph.',
      'Door swings follow the visible arcs where the photograph is sufficiently clear; the diagram is not a measured architectural drawing.',
    ],
  },
  2: {
    title: '教室フロア',
    en: 'Classrooms',
    summary: '5教室 · Rooms 821–824B',
    accessibleDescription: 'Second floor with rooms 823, 822, and 821 stacked on the left, room 822 projecting farther left, rooms 824A and 824B on the right, a central corridor, and toilets, lift, and stairs at lower right.',
    outline: 'M78 154 H298 V126 H354 V154 H458 Q510 154 510 202 V216 H526 V602 H430 V672 H354 V706 H78 Z',
    structures: [
      { id: 'roof-black', d: 'M78 154 V58 L248 58 L314 82 V130 H298 V154 Z', tone: 'black' },
      { id: 'roof-white', d: 'M246 58 L314 82 V128 H348 V154 H298 V126 H246 Z', tone: 'white' },
      { id: 'curved-top', d: 'M348 128 H456 Q510 128 510 184 V216 H354 V154 H348 Z', tone: 'white' },
    ],
    spaces: [
      { id: '823', ja: '823', en: 'Classroom', category: 'classroom', d: 'M82 172 H298 V328 H82 Z', labelX: 190, labelY: 246, selectable: true },
      { id: '822', ja: '822', en: 'Classroom', category: 'classroom', d: 'M42 328 H298 V500 H42 Z', labelX: 170, labelY: 410, selectable: true },
      { id: '821', ja: '821', en: 'Classroom', category: 'classroom', d: 'M82 500 H298 V680 H82 Z', labelX: 190, labelY: 588, selectable: true },
      { id: 'corridor', ja: '廊下', en: 'Corridor', category: 'corridor', d: 'M298 154 H358 V700 H298 Z', labelX: 328, labelY: 418, compact: true },
      { id: '824a', ja: '824A', en: 'Classroom', category: 'classroom', d: 'M358 172 H516 V318 H358 Z', labelX: 437, labelY: 242, selectable: true },
      { id: '824b', ja: '824B', en: 'Classroom', category: 'classroom', d: 'M358 318 H516 V452 H358 Z', labelX: 437, labelY: 386, selectable: true },
    ],
    doors: [
      { id: '823-door', x: 298, y: 270, rotation: 90, width: 28, swing: 'cw' },
      { id: '822-door', x: 298, y: 388, rotation: 90, width: 28, swing: 'ccw' },
      { id: '821-door', x: 298, y: 540, rotation: 90, width: 28, swing: 'cw' },
      { id: '824a-door', x: 358, y: 266, rotation: 90, width: 28, swing: 'ccw' },
      { id: '824b-door', x: 358, y: 380, rotation: 90, width: 28, swing: 'cw' },
    ],
    restrooms: [{ id: 'restrooms', x: 430, y: 452, width: 86, height: 148, showLabel: true }],
    lift: { x: 358, y: 452, width: 72, height: 72 },
    stairs: { x: 358, y: 524, width: 72, height: 148 },
    notes: [
      'Room 822 extends farther left than rooms 823 and 821, matching the signboard.',
      'The 824A/824B split is preserved. The source is too soft to confirm a dashed partition, so a normal partition is used.',
    ],
  },
  3: {
    title: '教室フロア',
    en: 'Classrooms',
    summary: '4教室 · Rooms 831–834',
    accessibleDescription: 'Third floor with rooms 833, 832, and 831 stacked on the left, room 832 projecting farther left, room 834 as one large room on the right, a central corridor, and vertically arranged facilities at lower right.',
    outline: 'M62 154 H294 V126 H354 V154 H438 Q482 154 482 198 V214 H538 V610 H430 V682 H354 V706 H62 Z',
    structures: [
      { id: 'roof-white', d: 'M118 154 V54 L270 76 L318 90 V132 H294 V154 Z', tone: 'white' },
      { id: 'roof-black', d: 'M270 76 L326 90 V148 H294 V126 H270 Z', tone: 'black' },
      { id: 'curved-top', d: 'M326 130 H430 Q482 130 482 184 V214 H354 V154 H326 Z', tone: 'white' },
    ],
    spaces: [
      { id: '833', ja: '833', en: 'Classroom', category: 'classroom', d: 'M66 172 H294 V328 H66 Z', labelX: 180, labelY: 246, selectable: true },
      { id: '832', ja: '832', en: 'Classroom', category: 'classroom', d: 'M24 328 H294 V500 H24 Z', labelX: 159, labelY: 410, selectable: true },
      { id: '831', ja: '831', en: 'Classroom', category: 'classroom', d: 'M66 500 H294 V680 H66 Z', labelX: 180, labelY: 588, selectable: true },
      { id: 'corridor', ja: '廊下', en: 'Corridor', category: 'corridor', d: 'M294 154 H354 V700 H294 Z', labelX: 324, labelY: 418, compact: true },
      { id: '834', ja: '834', en: 'Classroom', category: 'classroom', d: 'M354 172 H534 V452 H354 Z', labelX: 444, labelY: 312, selectable: true },
    ],
    doors: [
      { id: '833-door', x: 294, y: 270, rotation: 90, width: 28, swing: 'cw' },
      { id: '832-door', x: 294, y: 388, rotation: 90, width: 28, swing: 'ccw' },
      { id: '831-door', x: 294, y: 540, rotation: 90, width: 28, swing: 'cw' },
      { id: '834-door', x: 354, y: 384, rotation: 90, width: 28, swing: 'ccw' },
    ],
    restrooms: [{ id: 'restrooms', x: 430, y: 452, width: 104, height: 158, showLabel: true }],
    lift: { x: 354, y: 452, width: 76, height: 78 },
    stairs: { x: 354, y: 530, width: 76, height: 152 },
    notes: [
      'Room 832 extends farther left than rooms 833 and 831, matching the signboard.',
      'Room 834 remains one uninterrupted classroom on the right side.',
    ],
  },
  4: {
    title: '教室フロア',
    en: 'Classrooms',
    summary: '3教室 · Rooms 841–843',
    accessibleDescription: 'Fourth floor with rooms 843, 842, and 841 stacked on the left, room 842 projecting farther left, an irregular wood deck on the upper right, and toilets, lift, and stairs stacked beside the corridor.',
    outline: 'M56 154 H292 V126 H350 V154 H544 V452 H444 V666 H350 V706 H56 Z',
    structures: [
      { id: 'roof-black', d: 'M170 154 V48 L330 78 V154 H292 V126 H170 Z', tone: 'black' },
      { id: 'curved-top', d: 'M330 128 H428 Q472 128 472 174 V206 H350 V154 H330 Z', tone: 'white' },
    ],
    spaces: [
      { id: '843', ja: '843', en: 'Classroom', category: 'classroom', d: 'M60 172 H292 V328 H60 Z', labelX: 176, labelY: 246, selectable: true },
      { id: '842', ja: '842', en: 'Classroom', category: 'classroom', d: 'M20 328 H292 V500 H20 Z', labelX: 156, labelY: 410, selectable: true },
      { id: '841', ja: '841', en: 'Classroom', category: 'classroom', d: 'M60 500 H292 V680 H60 Z', labelX: 176, labelY: 588, selectable: true },
      { id: 'corridor', ja: '廊下', en: 'Corridor', category: 'corridor', d: 'M292 154 H350 V700 H292 Z', labelX: 321, labelY: 418, compact: true },
      { id: 'wood-deck', ja: 'ウッドデッキ', en: 'Wood Deck', category: 'deck', d: 'M350 172 H524 V316 H502 V332 H446 V350 H350 Z', labelX: 437, labelY: 246, compact: true, selectable: true },
    ],
    doors: [
      { id: '843-door', x: 292, y: 270, rotation: 90, width: 28, swing: 'cw' },
      { id: '842-door', x: 292, y: 388, rotation: 90, width: 28, swing: 'ccw' },
      { id: '841-door', x: 292, y: 540, rotation: 90, width: 28, swing: 'cw' },
      { id: 'deck-door', x: 350, y: 270, rotation: 90, width: 28, swing: 'ccw' },
    ],
    restrooms: [{ id: 'restrooms', x: 350, y: 350, width: 96, height: 102, showLabel: true }],
    lift: { x: 350, y: 452, width: 96, height: 72 },
    stairs: { x: 350, y: 524, width: 96, height: 142 },
    notes: [
      'Room 842 extends farther left than rooms 843 and 841, matching the signboard.',
      'The wood deck keeps the visible stepped boundary around the toilet block; its smallest details remain approximate because of the source resolution.',
    ],
  },
}
