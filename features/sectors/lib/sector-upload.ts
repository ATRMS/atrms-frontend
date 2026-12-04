import type { ApiError } from "@/types/api"

/** One line of a refused sector file, as the server explains it. */
export type UploadRowProblem = { line: number; message: string }

/** The lines a refused upload names (400 `master-data.import.rows-invalid`), or none. */
export function uploadRowProblems(error: ApiError): UploadRowProblem[] {
  const rows = error.details?.rows
  if (!Array.isArray(rows)) return []
  return rows.flatMap((row) => {
    if (typeof row !== "object" || row === null) return []
    const { line, message } = row as { line?: unknown; message?: unknown }
    return typeof line === "number" && typeof message === "string"
      ? [{ line, message }]
      : []
  })
}

/** The file a person can start from: the header and two example sectors. */
export const SECTOR_TEMPLATE = "name\nAgriculture\nManufacturing\n"
