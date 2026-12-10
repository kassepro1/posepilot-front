import { describe, expect, it } from 'vitest'
import { readNotificationListParams, writeNotificationListParams } from './listParams'

const read = (search: string) => readNotificationListParams(new URLSearchParams(search))

describe('Paramètres d’URL des notifications (liste blanche)', () => {
  it('AC-72 — unreadOnly vaut vrai pour « true » seulement ; page entière, 0 sinon', () => {
    expect(read('unreadOnly=true&page=2')).toEqual({ unreadOnly: true, page: 2 })
    for (const value of ['1', 'TRUE', 'yes', '', '<script>']) expect(read(`unreadOnly=${value}`).unreadOnly).toBe(false)
    expect(read('page=-1').page).toBe(0)
    expect(read('page=abc').page).toBe(0)
  })

  it('AC-72 — écriture : rien pour les valeurs par défaut', () => {
    expect(writeNotificationListParams({ unreadOnly: false, page: 0 }).toString()).toBe('')
    expect(writeNotificationListParams({ unreadOnly: true, page: 3 }).toString()).toBe('unreadOnly=true&page=3')
  })
})
