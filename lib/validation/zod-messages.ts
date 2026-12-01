import { z } from "zod"

type Issue = {
  code: string
  input?: unknown
  expected?: string
  origin?: string
  minimum?: number | bigint
  maximum?: number | bigint
  inclusive?: boolean
  format?: string
}

const empty = (v: unknown) =>
  v === undefined || v === null || (typeof v === "string" && v.trim() === "")

/**
 * Plain wording for every validation rule that has no message of its own, so a form never shows
 * the library's ("Invalid UUID", "Too small: expected string to have >=2 characters").
 * A message written on the rule itself still wins.
 */
export function plainMessage(issue: Issue): string | undefined {
  switch (issue.code) {
    case "invalid_type":
      if (empty(issue.input)) return "This field is required"
      if (issue.expected === "number") return "Enter a number"
      if (issue.expected === "date") return "Enter a date"
      return "This value isn't valid"
    case "too_small": {
      const min = Number(issue.minimum)
      if (issue.origin === "string")
        return min <= 1
          ? "This field is required"
          : `Use at least ${min} characters`
      if (issue.origin === "array" || issue.origin === "set")
        return min <= 1 ? "Choose at least one" : `Choose at least ${min}`
      return issue.inclusive === false
        ? `Enter a number above ${min}`
        : `Enter ${min} or more`
    }
    case "too_big": {
      const max = Number(issue.maximum)
      if (issue.origin === "string") return `Use at most ${max} characters`
      if (issue.origin === "array" || issue.origin === "set")
        return `Choose at most ${max}`
      return issue.inclusive === false
        ? `Enter a number below ${max}`
        : `Enter ${max} or less`
    }
    case "invalid_format":
      if (empty(issue.input))
        return issue.format === "uuid" || issue.format === "guid"
          ? "Choose an option"
          : "This field is required"
      switch (issue.format) {
        case "uuid":
        case "guid":
          return "Choose an option from the list"
        case "email":
          return "Enter a valid email address"
        case "url":
          return "Enter a full web address, starting with https://"
        case "date":
        case "datetime":
          return "Enter a valid date"
        default:
          return "This value isn't in the right format"
      }
    case "invalid_value":
      return empty(issue.input)
        ? "Choose an option"
        : "Choose one of the options"
    default:
      return undefined
  }
}

z.config({ customError: (issue) => plainMessage(issue as Issue) })
