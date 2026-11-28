# Test map and feature map

Two maps of the frontend, kept in this folder. A separate tracking system reads them from git, and testers record there what works.

- **Test map:** `implementation-function-graph-frontend.json` lists every feature a person can try, with how to try it.
- **Feature map:** `feature-map-frontend.json` lists every feature, done or planned, by domain, with its GitHub issues and the checks that show it works.

The backend keeps the same two files in `atrms-backend/testmap/`. Its [README](https://github.com/ATRMS/atrms-backend/blob/develop/testmap/README.md) defines the format and how the states are worked out. Both repos use format `"version": 1`.

## The format, in short

**Test map nodes:** `{ id, parent?, title, steps?, expect?, open?, tests?, watch?, added?: {pr, on}, note? }`
- **A node with `steps` is a check:**
  - `steps`: what to do, in the app's own words (menu names, button labels)
  - `expect`: what should be seen
  - `open`: the app address that opens it, such as `/admin/regions`
  - `tests`: the Vitest files that cover it
  - `watch`: the source files it depends on
  - `added`: the PR and date that added a new check
- **A node without `steps` is a section.**

**Feature map nodes:** `{ id, parent?, title, status?, issues?: number[], checks?: string[], note? }`
- **A node with `status` is a feature:** `done`, `building`, `next`, `later` or `parked`.
- **A node without `status` is a group.** A top-level group is a domain.

**Ids** are dotted lower-case words (`masterdata.regions`), and a node's parent is the id before the last dot.

## The rule: every PR updates both maps

- **Test map:** add or adjust a check for anything a person can try, with real steps and the real result, and its `tests` and `watch` files.
- **Feature map:** move the feature's status, and add its issues and checks.
- **New issues:** give every new GitHub issue a feature node, or label it `parked` if it's deferred.

`__tests__/testmap.test.ts` runs `testmap/validate.ts` on these files in CI. It fails on:
- **Both maps:**
  - duplicate or malformed ids
  - a missing parent
  - an empty section or group
- **Test map:**
  - a check with children
  - a test or watch file that doesn't exist
- **Feature map:**
  - an invalid status
  - a feature with children
  - a check id that isn't on the test map
