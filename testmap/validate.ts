/**
 * Finds what makes the test map and feature map unsound (testmap/README.md). The same rules as
 * the backend's MapValidator. __tests__/testmap.test.ts runs it on the committed files, so CI
 * fails on an unsound map.
 */

export interface TestNode {
  id: string
  parent?: string
  title: string
  steps?: string[]
  expect?: string
  open?: string
  tests?: string[]
  watch?: string[]
  added?: { pr?: number; on: string }
  note?: string
}

export interface FeatureNode {
  id: string
  parent?: string
  title: string
  status?: string
  issues?: number[]
  checks?: string[]
  note?: string
}

export const FEATURE_STATUSES = ["done", "building", "next", "later", "parked"]

const ID = /^[a-z0-9]+(-[a-z0-9]+)*(\.[a-z0-9]+(-[a-z0-9]+)*)*$/

const isCheck = (node: TestNode) => (node.steps?.length ?? 0) > 0

function childrenOf(nodes: { id: string; parent?: string }[]) {
  const children = new Map<string, string[]>()
  for (const node of nodes) {
    if (node.parent)
      children.set(node.parent, [...(children.get(node.parent) ?? []), node.id])
  }
  return children
}

function ids(list: string[], map: string, problems: string[]) {
  const seen = new Set<string>()
  for (const id of list) {
    if (!ID.test(id))
      problems.push(`${map}: id ${id} is not dotted lower-case words`)
    else if (seen.has(id)) problems.push(`${map}: id ${id} is used twice`)
    else seen.add(id)
  }
  return seen
}

/** Every problem, as a sentence naming the node. `fileExists` takes a path relative to the repository root. */
export function problems(
  tests: TestNode[],
  features: FeatureNode[],
  fileExists: (path: string) => boolean
): string[] {
  const found: string[] = []
  const testIds = ids(
    tests.map((n) => n.id),
    "Test map",
    found
  )
  const featureIds = ids(
    features.map((n) => n.id),
    "Feature map",
    found
  )

  const testChildren = childrenOf(tests)
  const checkIds = new Set<string>()
  for (const node of tests) {
    if (!node.title?.trim()) found.push(`Test map: ${node.id} has no title`)
    if (node.parent && !testIds.has(node.parent))
      found.push(
        `Test map: ${node.id} names a parent that does not exist: ${node.parent}`
      )
    const hasChildren = testChildren.has(node.id)
    if (isCheck(node)) {
      checkIds.add(node.id)
      if (hasChildren)
        found.push(
          `Test map: check ${node.id} has children; only a section can`
        )
      if (!node.expect?.trim())
        found.push(
          `Test map: check ${node.id} does not say what should be seen`
        )
    } else if (!hasChildren) {
      found.push(`Test map: section ${node.id} is empty`)
    }
    for (const file of node.tests ?? [])
      if (!fileExists(file))
        found.push(
          `Test map: ${node.id} names a test file that does not exist: ${file}`
        )
    for (const file of node.watch ?? [])
      if (!fileExists(file))
        found.push(
          `Test map: ${node.id} watches a file that does not exist: ${file}`
        )
  }

  const featureChildren = childrenOf(features)
  for (const node of features) {
    if (!node.title?.trim()) found.push(`Feature map: ${node.id} has no title`)
    if (node.parent && !featureIds.has(node.parent))
      found.push(
        `Feature map: ${node.id} names a parent that does not exist: ${node.parent}`
      )
    const hasChildren = featureChildren.has(node.id)
    if (node.status !== undefined) {
      if (!FEATURE_STATUSES.includes(node.status))
        found.push(
          `Feature map: ${node.id} has an invalid status: ${node.status} (done, building, next, later or parked)`
        )
      if (hasChildren)
        found.push(
          `Feature map: feature ${node.id} has children; only a group can`
        )
    } else {
      if (!hasChildren) found.push(`Feature map: group ${node.id} is empty`)
      if ((node.issues?.length ?? 0) > 0 || (node.checks?.length ?? 0) > 0)
        found.push(
          `Feature map: group ${node.id} names issues or checks; only a feature can`
        )
    }
    for (const check of node.checks ?? [])
      if (!checkIds.has(check))
        found.push(
          `Feature map: ${node.id} names a check that is not on the test map: ${check}`
        )
  }
  return found
}
