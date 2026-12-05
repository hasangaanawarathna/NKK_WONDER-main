export const hotelConfig = {
  siteUrl: 'https://nkk-wonder.pages.dev',
  event: {
    // This ISO value includes JST explicitly so every device counts down to the same moment.
    startsAt: '2027-02-15T12:45:00+09:00',
    calendarEndAt: '2027-02-15T15:00:00+09:00',
    titleJa: 'ホテルマネジメントコース卒業制作',
    titleEn: 'Hotel Management Course Graduation Project',
  },
  venue: {
    nameJa: '日本国際工科専門学校 8号館',
    nameEn: 'NKK Wonder Hotel',
    // A named Google Maps search avoids inventing an address or coordinates. Replace
    // this with the verified street address before publishing an event invitation.
    mapQuery: '日本国際工科専門学校8号館',
    verifiedAddress: '日本国際工科専門学校8号館',
    stationNameJa: 'JR新松戸駅',
    stationNameEn: 'JR Shin-Matsudo Station',
    stationShareUrl: 'https://share.google/QAan3DvuvYcliyinh',
  },
  contact: {
    phone: '',
    email: '',
  },
  presence: {
    heartbeatMs: 30_000,
    onlineTimeoutSeconds: 90,
  },
  registration: {
    maxNameLength: 100,
    maxCommentLength: 500,
  },
  // Kept only for the retained legacy source file; public feedback is no longer rendered.
  feedback: {
    maxLength: 500,
    cooldownSeconds: 30,
  },
} as const

export const floorNumbers = [1, 2, 3, 4] as const
