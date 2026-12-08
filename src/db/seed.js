import { uid } from '../utils/format'

// Members transcribed from the club's existing Excel sheet
export const SEED_MEMBERS_RAW = [
  'Ashfaq Ghuman',
  'Naeem Asghar',
  'Irshad Hussain',
  'Qaiser Shahzad',
  'Naseer Khan',
  'Altaf Hussain',
  'Sanaullah',
  'Shakeel Ahmad',
  'Hammad SB',
  'Irfan SB',
  'Rizwan SB',
]

export function buildSeedMembers() {
  const today = new Date().toISOString().slice(0, 10)
  return SEED_MEMBERS_RAW.map((name) => ({
    id: uid('mem'),
    name,
    joiningDate: today,
    phone: '',
    notes: '',
    status: 'active',
    createdAt: Date.now(),
  }))
}
