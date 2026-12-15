import type { Channel } from '../types'

export const CATEGORIES = ['Talk', 'Music', 'News', 'Community', 'Education', 'Faith', 'Culture', 'Sports']
export const LANGUAGES = ['English', 'French', 'Swahili', 'Lingala', 'Arabic', 'Portuguese', 'Multilingual']

/** Channels a first-time visitor starts with (matches the design). Deleting them all keeps the list empty. */
export const SAMPLE_CHANNELS: Channel[] = [
  {
    id: 'ch-peoples-hour',
    name: 'The People’s Hour',
    category: 'Community',
    language: 'English',
    description: 'Open conversations with the people shaping our neighbourhoods.',
    createdAt: '2026-09-02T09:00:00.000Z',
    live: false,
    followers: 642,
    shows: 28,
    listeners: 1340,
    hoursOnAir: 20,
  },
  {
    id: 'ch-sankofa-sounds',
    name: 'Sankofa Sounds',
    category: 'Music',
    language: 'Multilingual',
    description: 'Highlife, Afrobeat and soul — the sound of the continent.',
    createdAt: '2026-09-18T09:00:00.000Z',
    live: false,
    followers: 318,
    shows: 14,
    listeners: 980,
    hoursOnAir: 10,
  },
  {
    id: 'ch-youth-voices',
    name: 'Youth Voices',
    category: 'Talk',
    language: 'English',
    description: 'Young Africans on work, culture and the future.',
    createdAt: '2026-10-05T09:00:00.000Z',
    live: false,
    followers: 166,
    shows: 7,
    listeners: 520,
    hoursOnAir: 6,
  },
]
