export const rememberMeStorageKey = 'vv_remember_me'
export const accessTokenStorageKey = 'supabase_access_token'

function preferredStorage() {
  return localStorage.getItem(rememberMeStorageKey) === 'false' ? sessionStorage : localStorage
}

function clearOtherStorage(storage: Storage, key: string) {
  const otherStorage = storage === localStorage ? sessionStorage : localStorage
  otherStorage.removeItem(key)
}

export const supabaseAuthStorage = {
  async getItem(key: string) {
    const storage = preferredStorage()
    if (storage === sessionStorage) localStorage.removeItem(key)
    return storage.getItem(key)
  },
  async setItem(key: string, value: string) {
    const storage = preferredStorage()
    storage.setItem(key, value)
    clearOtherStorage(storage, key)
  },
  async removeItem(key: string) {
    localStorage.removeItem(key)
    sessionStorage.removeItem(key)
  },
}

export function saveAccessToken(token: string | null) {
  if (!token) {
    localStorage.removeItem(accessTokenStorageKey)
    sessionStorage.removeItem(accessTokenStorageKey)
    return
  }

  const storage = preferredStorage()
  storage.setItem(accessTokenStorageKey, token)
  clearOtherStorage(storage, accessTokenStorageKey)
}

export function getAccessToken() {
  return preferredStorage().getItem(accessTokenStorageKey)
}
