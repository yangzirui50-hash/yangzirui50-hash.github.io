// Only the active tab needs the source. Shared case URLs always stand alone.
export function rememberVaultReturn(from: string) {
  try {
    sessionStorage.setItem('mtg-vault-return', from)
  } catch { /* The case page defaults to Selected Projects without storage. */ }
}
