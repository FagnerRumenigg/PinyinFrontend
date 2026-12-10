const WEB_PROTOCOLS: readonly string[] = ['http:', 'https:']

/** Hands a web address to the system; anything else is ignored. */
export async function openWebLink(
  value: unknown,
  open: (url: string) => Promise<void>,
): Promise<void> {
  const url = typeof value === 'string' ? URL.parse(value) : null
  if (url && WEB_PROTOCOLS.includes(url.protocol)) {
    await open(url.href)
  }
}
