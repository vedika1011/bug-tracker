## Activity 1: Debugging the MongoDB connection error

**Task:** Fix `querySrv ECONNREFUSED` when connecting to MongoDB Atlas.

**How Code0 helped:** I pasted the error into Code0 chat and asked what caused it.
It explained that the error is a DNS SRV failure not a lookup failure. ECONNREFUSED on that lookup meant that machine can't get a response from a DNS server for that name.

**What I verified myself:**
- [I applied `dns.setServers(["8.8.8.8", "1.1.1.1"])` in `server/config/db.js`
  and confirmed the terminal showed "MongoDB connected]
- [Code0's suggestion to remove the override was wrong for my network:
  the override was the fix]


**Outcome:** Added a DNS override in `server/config/db.js`. The server now connects.

## Activity 2: Reviewing the Project and Issue controllers

**Task:** Review `issueController.js` and `projectController.js` for bugs and missing edge cases.

**How Code0 helped:** My first review attempt was too broad (it started searching `node_modules`) and was terminated. I started a new session and asked about one file at a time, with limits. Code0 returned five findings per controller. It reviewed the controllers without reading `errorHandler.js` or the Mongoose schemas, which is why several findings were wrong.

**What I verified myself:** I tested each claim in Thunder Client.

- Claim: invalid IDs cause unhandled 500 errors. Incorrect. `GET /api/issues/abc` returned 400 "Invalid ID format", because the error handler converts a CastError into a 400.
- Claim: no required-field or enum validation on create/update. Incorrect. `POST /api/issues` with `"status":"banana"` returned 400, `PUT /api/issues/<id>` with `{"status":"banana"}` returned 400, and `POST /api/projects` with `{}` returned 400, because the schema validators and `runValidators: true` already cover these cases.
- Claim: `updateProject` overwrites fields that were not sent. [Pick one: "Incorrect. `PUT /api/projects/<id>` with only a description left the name unchanged." / "Correct. The name was overwritten, so I changed `updateProject` to copy only the fields that were sent."]
- Claim: `deleteProject` needs an authorization check. Not applicable, because the app has no user accounts. I listed this under Known Limitations.
- Valid finding: `GET /api/issues?status=opne` returned 200 with an empty list instead of an error.

**Outcome:** Accepted the filter-validation finding and added it to `getIssues`, so an invalid `status` or `priority` now returns 400 with the allowed values. I added a test for it (14 tests now pass). Rejected the other findings after testing showed the existing error handling and schema validation already covered them. Lesson: reviewing one file in isolation misses logic that lives in other files, so each suggestion needs to be tested before it is accepted.

## Activity 3: Understanding the Projects page component

**Task:** Understand `ProjectsPage.jsx` (load, create and delete projects)
before building the similar Issues page.

**How Code0 helped:** I asked Code0 to explain `ProjectsPage.jsx`. It correctly
summarised the three flows (load on mount, create with validation, delete with
confirmation) and that all API calls go through `services/api.js`. It described the
component as "purely UI", which isn't accurate because the component also manages
state and fetches data, and it didn't explain [useEffect / state / try-catch-finally].

**What I verified myself:**
- In DevTools Network I confirmed that creating a project sends a POST and then
  a GET to refresh the list.
- With the backend stopped, the page showed 'Could not reach the server. Is the backend running?' instead of crashing,
  which is the `catch` block calling `getErrorMessage`.
- I traced why `setLoading(false)` is in `finally`: which is what stops a failed request from breaking the page..

**Outcome:** I could reuse the same structure (state, load effect, try/catch/finally,
loading/error/empty states) for the Issues page, and wrote `ProjectDetailPage.jsx`
and `IssueForm.jsx` following the same pattern.

## Activity 4: Reviewing the project detail page

**Task:** Review `ProjectDetailPage.jsx` for bugs and missing UI states.

**How Code0 helped:** I asked Code0 to review the file (no edits). It reported
two bugs and one state issue: loading never cleared after the project loads,
`filtersActive` misdetecting "All" selections, and an empty error paragraph.

**What I verified myself:** I applied the suggestions, then tested them and
found the claims were wrong:
- `loading` is already cleared in the `finally` block of `loadIssues`. Adding
  `setLoading(false)` after the project loads made "No issues yet" flash before the issues arrived on a throttled connection.


**Outcome:** Reverted the changes. The review found no real bugs in this file.

## Activity 5: Diagnosing 13 failing Jest tests

**Task:** All API tests failed with `Missing required sub-document 'driver' in the
client metadata document` when running Jest against mongodb-memory-server.

**How Code0 helped:** [I asked Code0 to explain the error after I had already found
and applied the workaround, so I used it as a cross-check.] It correctly said the
failure happens at connection time (in `beforeAll`), identified the known driver
bug NODE-7832, and gave the right workaround:
`runtimeAdapters: { os: require("os") }` in `mongoose.connect`.

**What I verified myself:**
- Ran the tests before and after the workaround: 13 failed, then 13 passed.
- [Ran `npm ls mongodb` and saw driver version X, which is in the affected range.]
- Code0 blamed "Mongoose 7.6+". The bug report says the affected component is the
  MongoDB Node driver (7.6+), and I use Mongoose 9, so that detail was wrong.
- Code0 said my file already contained the fix while the trace didn't. The trace
  was from before I applied the fix; Code0 read the file afterwards.
- It put the ~5 s per test down to connection retries. The output shows it was
  Jest's default 5000 ms hook timeout in `afterEach`.

**Outcome:** Added the workaround, with a comment, in `tests/api.test.js`. All 13
tests pass in about 5 s. Noted in the README that the option is test-only and can
be removed once the driver fixes NODE-7832.
