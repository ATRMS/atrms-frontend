// @vitest-environment node
import { existsSync, readFileSync, statSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

import { type FeatureNode, problems, type TestNode } from "@/testmap/validate"

const root = path.resolve(__dirname, "..")
const read = (name: string) =>
  JSON.parse(readFileSync(path.join(root, "testmap", name), "utf8"))
const fileExists = (file: string) => {
  const full = path.resolve(root, file)
  return (
    full.startsWith(root + path.sep) &&
    existsSync(full) &&
    statSync(full).isFile()
  )
}

const check = (
  id: string,
  parent: string,
  extra: Partial<TestNode> = {}
): TestNode => ({
  id,
  parent,
  title: id,
  steps: ["Do it"],
  expect: "It works",
  ...extra,
})
const section = (id: string, parent?: string): TestNode => ({
  id,
  parent,
  title: id,
})
const group = (id: string, parent?: string): FeatureNode => ({
  id,
  parent,
  title: id,
})
const feature = (
  id: string,
  parent: string,
  status: string,
  checks?: string[]
): FeatureNode => ({
  id,
  parent,
  title: id,
  status,
  checks,
})
const none = () => false

describe("the committed maps", () => {
  const testMap = read("implementation-function-graph-frontend.json")
  const featureMap = read("feature-map-frontend.json")

  it("are version 1 of the frontend's maps", () => {
    expect([
      testMap.version,
      testMap.app,
      featureMap.version,
      featureMap.app,
    ]).toEqual([1, "frontend", 1, "frontend"])
  })

  it("have no problems", () => {
    expect(problems(testMap.nodes, featureMap.nodes, fileExists)).toEqual([])
    expect(testMap.nodes.some((n: TestNode) => n.steps?.length)).toBe(true)
  })
})

describe("the validator", () => {
  it("finds no problem in a sound pair", () => {
    expect(
      problems(
        [section("app"), check("app.one", "app")],
        [group("d"), feature("d.f", "d", "done", ["app.one"])],
        none
      )
    ).toEqual([])
  })

  it("finds duplicate and malformed ids", () => {
    expect(
      problems(
        [
          section("app"),
          check("app.one", "app"),
          check("app.one", "app"),
          check("App.Two", "app"),
        ],
        [group("d"), feature("d.f", "d", "done")],
        none
      )
    ).toEqual([
      "Test map: id app.one is used twice",
      "Test map: id App.Two is not dotted lower-case words",
    ])
  })

  it("finds a missing parent", () => {
    expect(
      problems(
        [section("app"), check("app.one", "nowhere")],
        [group("d"), feature("d.f", "gone", "done")],
        none
      )
    ).toEqual(
      expect.arrayContaining([
        "Test map: app.one names a parent that does not exist: nowhere",
        "Feature map: d.f names a parent that does not exist: gone",
      ])
    )
  })

  it("finds an invalid status, a feature with children and an empty group", () => {
    expect(
      problems(
        [section("app"), check("app.one", "app")],
        [
          group("d"),
          feature("d.f", "d", "finished"),
          feature("d.g", "d", "done"),
          feature("d.g.h", "d.g", "next"),
          group("e"),
        ],
        none
      )
    ).toEqual([
      "Feature map: d.f has an invalid status: finished (done, building, next, later or parked)",
      "Feature map: feature d.g has children; only a group can",
      "Feature map: group e is empty",
    ])
  })

  it("finds a check id that is not on the test map", () => {
    expect(
      problems(
        [section("app"), check("app.one", "app")],
        [group("d"), feature("d.f", "d", "done", ["app.gone", "app"])],
        none
      )
    ).toEqual([
      "Feature map: d.f names a check that is not on the test map: app.gone",
      "Feature map: d.f names a check that is not on the test map: app",
    ])
  })

  it("finds a test or watch file that does not exist", () => {
    expect(
      problems(
        [
          section("app"),
          check("app.one", "app", {
            tests: ["__tests__/gone.test.ts"],
            watch: ["app/gone.tsx"],
          }),
        ],
        [group("d"), feature("d.f", "d", "done")],
        none
      )
    ).toEqual([
      "Test map: app.one names a test file that does not exist: __tests__/gone.test.ts",
      "Test map: app.one watches a file that does not exist: app/gone.tsx",
    ])
  })

  it("finds an empty section and a check with children", () => {
    expect(
      problems(
        [
          section("app"),
          section("app.empty", "app"),
          check("app.one", "app"),
          check("app.one.more", "app.one"),
        ],
        [group("d"), feature("d.f", "d", "done")],
        none
      )
    ).toEqual([
      "Test map: section app.empty is empty",
      "Test map: check app.one has children; only a section can",
    ])
  })
})
