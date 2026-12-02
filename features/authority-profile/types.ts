/** Every field is null until the authority is first set up. */
export interface AuthorityProfile {
  name: string | null
  shortName: string | null
  authorityCode: string | null
  stateCode: string | null
  address: string | null
  headName: string | null
  headTitle: string | null
  phone: string | null
  email: string | null
  website: string | null
}
export type BrandingAsset = "logo" | "banner" | "emblem" | "signature"
export interface BrandingImage {
  url: string
  contentType: string
  expiresAt: string
}
export interface PublicBranding {
  name: string
  shortName: string | null
  logo: BrandingImage | null
  banner: BrandingImage | null
}
