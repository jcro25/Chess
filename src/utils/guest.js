export const GUEST_SESSION_KEY = 'guest'

export function createGuest() {
  const storedGuest = sessionStorage.getItem(GUEST_SESSION_KEY)
  if (storedGuest) {
    const guest = JSON.parse(storedGuest)
    if (
      guest &&
      typeof guest.id === 'string' &&
      typeof guest.name === 'string' &&
      guest.stats &&
      /^Guest-\d{4}$/.test(guest.name)
    ) {
      return { ...guest, isGuest: true }
    }
  }

  const guest = {
    id: crypto.randomUUID(),
    name: `Guest-${Math.floor(1000 + Math.random() * 9000)}`,
    avatar: '♟',
    color: '#5b7553',
    isGuest: true,
    stats: { wins: 0, losses: 0, draws: 0 },
  }
  sessionStorage.setItem(GUEST_SESSION_KEY, JSON.stringify(guest))
  return guest
}