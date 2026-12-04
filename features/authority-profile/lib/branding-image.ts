import { publicEnv } from "@/lib/config/env"

/**
 * Where the browser loads a branding image from. The API answers a path on itself, such as
 * `/api/v1/public/branding/logo?v=…`, which never expires: it is put on the API's own address, so the
 * image shows on any computer that can reach the API. A full address (an older API) is kept as it is.
 */
export function brandingImageSrc(
  url: string,
  apiBaseUrl: string = publicEnv.apiBaseUrl
): string {
  if (/^https?:\/\//i.test(url)) return url
  if (!/^https?:\/\//i.test(apiBaseUrl)) return url
  return new URL(url, new URL(apiBaseUrl).origin).toString()
}
