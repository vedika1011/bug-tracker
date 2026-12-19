# BugTrack

A lightweight issue tracker for small teams, built with the MERN stack (MongoDB, Express.js, React, Node.js). Create projects, log bugs against them, then filter, search and update those bugs as work moves from open to resolved.

![BugTrack project page](docs/screenshots/1.png)
![BugTrack issue page](docs/screenshots/2.png)

## The problem it solves

Small teams and student projects often track bugs in chat threads or scattered notes, so nobody can tell at a glance what is still broken, what is urgent, and what is already fixed. BugTrack gives each project one list of issues with a status and a priority, plus a live summary bar that shows how the work is split.


## Features

- **Projects:** create, list and delete projects (deleting a project also deletes its issues).
- **Issues:** create, edit, change status and delete issues, each with a title, description, status and priority.
- **Status summary:** a bar and clickable chips show how many issues are open, in progress, resolved or closed. Clicking a chip filters the list.
- **Filtering and search:** filter by status and priority, and search by title (the search waits 300 ms after typing stops, so it does not call the API on every keystroke).
- **Validation on both sides:** instant feedback in the browser, and the API enforces the same rules with clear error messages.
- **Error handling:** one central handler turns validation errors, bad IDs and duplicates into the right HTTP status codes. The UI shows loading, empty and error states instead of breaking.
- **Automated API tests:** 13 Jest and Supertest tests run against an in-memory MongoDB.

### Typical workflow

1. Create a project on the home page (for example "Website Revamp").
2. Open the project to see its status summary and issue list.
3. Add an issue with a title, description and priority.
4. As work progresses, change the issue's status from the dropdown on the issue, or edit its details.
5. Narrow the list with the status chips, the priority filter or the search box, then clear the filters when done.
6. Delete issues or whole projects that are no longer needed.

## Technologies used

| Layer | Technology |
|---|---|
| Database | MongoDB (MongoDB Atlas), Mongoose |
| Backend | Node.js, Express 5 |
| Frontend | React, Vite, React Router, Axios |
| Testing | Jest, Supertest, mongodb-memory-server |
| Tooling | VS Code, Code0 extension, Thunder Client, Git and GitHub |

## Application architecture

```
Browser (React + Vite, :5173)
        |  /api/* requests (Vite dev proxy)
        v
Express server (:5000)
  routes  ->  controllers  ->  Mongoose models  ->  MongoDB Atlas
                   |
          central error handler (middleware)
```

### Folder structure

```
bug-tracker/
├── client/                   React app
│   └── src/
│       ├── components/       IssueForm, Priority
│       ├── pages/            ProjectsPage, ProjectDetailPage
│       ├── services/api.js   all API calls and error-message helper
│       ├── constants.js      statuses, priorities, labels
│       └── utils.js
├── server/
│   ├── config/db.js          database connection
│   ├── models/               Project, Issue (schemas and validation)
│   ├── controllers/          request logic
│   ├── routes/               URL to controller mapping
│   ├── middleware/           notFound and errorHandler
│   ├── tests/api.test.js     Jest + Supertest tests
│   ├── app.js                Express app (no server start, so tests can import it)
│   └── server.js             connects to the database and starts listening
├── docs/screenshots/
├── logs.md                   detailed Code0 usage log
└── README.md
```

### Design decisions

- **Routes, controllers and models are separate**, so each file has one job.
- **`app.js` and `server.js` are split.** The tests import the app without opening a port or touching the real database.
- **Filtering happens on the server** through query parameters (`status`, `priority`, `search`, `project`), so the browser never downloads issues it will not show.
- **Express 5 forwards errors from async functions automatically**, so controllers have no repeated `try/catch` blocks. The central error handler converts Mongoose errors into HTTP responses.
- **The Vite dev proxy** forwards `/api` to the backend, so the frontend never hard-codes the server address.
- **Updates only copy allowed fields.** An issue cannot be moved to another project through the update endpoint.

## API reference

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Server check |
| GET | `/api/projects` | List projects |
| POST | `/api/projects` | Create a project (`name` required, 3 to 60 characters, unique) |
| GET, PUT, DELETE | `/api/projects/:id` | Read, update or delete a project (delete also removes its issues) |
| GET | `/api/issues` | List issues. Query: `project`, `status`, `priority`, `search` |
| GET | `/api/issues/stats` | Issue counts by status. Query: `project` |
| POST | `/api/issues` | Create an issue (`title` and `project` required) |
| GET, PUT, DELETE | `/api/issues/:id` | Read, update (title, description, status, priority) or delete an issue |

Allowed statuses: `open`, `in-progress`, `resolved`, `closed`. Allowed priorities: `low`, `medium`, `high`, `critical`.

Error responses use `{ "message": "...", "errors": [...] }` with these status codes: `400` invalid input or ID, `404` not found, `409` duplicate, `500` server error.

## Setup and installation

**Prerequisites:** Node.js 18 or later, npm, Git, and a MongoDB database (a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster works well).

```bash
git clone https://github.com/YOUR_USERNAME/bug-tracker.git   # TODO: put your real repo URL
cd bug-tracker

# Backend
cd server
npm install
cp .env.example .env        # on Windows PowerShell: copy .env.example .env
# edit .env and add your connection string

# Frontend
cd ../client
npm install
```

**`server/.env`**

```
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/bugtrack?appName=Cluster0
```

**MongoDB Atlas notes**

- In *Network Access*, add your current IP address. If the server logs a connection timeout, this is usually the cause.
- Special characters in the database password must be URL-encoded.

## Running the application

Use two terminals.

```bash
# Terminal 1: backend (http://localhost:5000)
cd server
npm run dev

# Terminal 2: frontend (http://localhost:5173)
cd client
npm run dev
```

Open http://localhost:5173. The backend terminal should print `Server running on port 5000` and `MongoDB connected`.

## Testing

**Automated tests** (13 tests: project and issue CRUD, validation, filtering, search, stats, cascade delete):

```bash
cd server
npm test
```

The tests use an in-memory MongoDB, so they never touch your real data. The first run downloads a MongoDB binary and can take a few minutes.

**Manual testing:** I tested every endpoint with Thunder Client (including failure cases such as short titles, invalid statuses, invalid IDs and missing projects) and walked through each screen of the app in the browser: loading, empty, error, filtered and edit states, and the mobile layout.

**Bugs found and fixed during testing**

- The database connection failed with `querySrv ECONNREFUSED` on my network because SRV DNS lookups were blocked. I fixed it by setting public DNS servers in `server/config/db.js`.
- API requests returned a 500 "buffering timed out" error because my changed IP address was missing from the Atlas access list. I fixed it by updating Network Access.
- Invalid `status` or `priority` filters silently returned an empty list. <!-- TODO: confirm you made this change, then keep: "They now return a 400 with the allowed values." -->
- All 13 tests failed under Jest because of a MongoDB driver bug. I fixed it with the `runtimeAdapters` option in the test setup.
- The projects page rendered twice after I added routing. <!-- TODO: add the cause and the fix -->


## Screenshots


| | |
|---|---|
| ![Project detail](docs/screenshots/1.png) |
| ![Tests passing](docs/screenshots/tests.png) |

<!-- TODO (optional): link a short demo video here -->

## AI development experience (Code0)

I used the **Code0** VS Code extension during development, through its chat panel with the free OpenRouter provider. <!-- TODO: say which mode you used (for example Normal mode, where you approve each edit) and which agents you tried, or delete this comment if you did not change settings -->
 This section summarises five activities. The full write-ups, with what I asked and checked each time, are in [logs.md](logs.md).

### 1. Debugging the MongoDB connection (`querySrv ECONNREFUSED`)
- **Code0:** correctly pointed to a DNS lookup failure rather than a password or code problem. It also wrongly said no `.env` file existed (the file is git-ignored, so its search could not see it) and suggested removing the DNS override that turned out to be the fix.
- **I verified:** the error changed from "Invalid scheme" to a DNS error after fixing my `.env`, so the connection string was fine. I set public DNS servers in `server/config/db.js` and confirmed `MongoDB connected`.
- **Outcome:** DNS override kept and documented under known limitations.

### 2. Reviewing the Project and Issue controllers
- **Code0:** returned five findings for each controller. It reviewed them without reading the error handler or the Mongoose schemas they depend on, so several findings were wrong.
- **I verified:** I tested every claim in Thunder Client. Invalid IDs do not cause unhandled 500 errors: `GET /api/issues/abc` returns 400, because the central error handler converts Mongoose cast errors. Validation is not missing: an invalid status on create or update and an empty project body all return 400, because the schemas and `runValidators: true` already enforce the rules. The authorization suggestion did not apply because the app has no user accounts. [Pick one: "A partial project update left the name unchanged." / "A partial project update overwrote the name, which was a real bug."] One finding was valid: an invalid `status` filter such as `?status=opne` returned 200 with an empty list.
- **Outcome:** added validation for the `status` and `priority` filters in `getIssues` (invalid values now return 400), with a new test. The other findings were checked and rejected.

### 3. Understanding the Projects page component
- **Code0:** explained `ProjectsPage.jsx` accurately (load on mount, validated create, confirmed delete, all calls through `api.js`) but called it "purely UI" and skipped the state and effect logic.
- **I verified:** in the browser DevTools Network tab I confirmed that creating a project sends a POST followed by a GET, and with the backend stopped I saw the error message appear instead of a crash. <!-- TODO: add what you learned about finally / loading state -->
- **Outcome:** reused the same pattern (state, load effect, try/catch/finally, loading, error and empty states) for the issues page.

### 4. Reviewing the issues page component
- **Code0:** reported three problems (loading state, filter detection, empty error paragraph).
- **I verified:** all three were wrong or redundant. `loadIssues` already clears the loading flag, an empty string is already falsy in the filter check, and `{error && ...}` already renders nothing for an empty string. <!-- TODO: say whether you reverted the change you applied, and what the Slow 3G test showed -->
- **Outcome:** <!-- TODO: what you kept or reverted -->

### 5. Diagnosing 13 failing Jest tests
- **Code0:** correctly located the failure at connection time and identified the known MongoDB driver bug (NODE-7832, driver 7.6 and later under Jest) with the right workaround, `runtimeAdapters: { os: require("os") }`. It wrongly blamed "Mongoose 7.6+" (the affected component is the MongoDB Node driver) and misread my trace as being from a file that lacked the fix, when the trace predated the fix.
- **I verified:** 13 tests failed without the option and 13 passed with it. <!-- TODO: add the driver version from `npm ls mongodb` -->
- **Outcome:** workaround added to `server/tests/api.test.js` with a comment. It affects the tests only, not the running app.

### What I learned about working with Code0

- It is good at explaining a file and at pointing in the right direction, but it reviewed controllers without reading the schemas and error handler they depend on, so several of its findings were wrong. I treated every suggestion as a hypothesis and tested it before changing code.
- Broad prompts that made it search `node_modules` timed out on the free tier. One file at a time, with a clear instruction not to edit, worked much better.
- I tested every endpoint and screen myself, and I can walk through how each part of the code works. <!-- TODO: keep this only if it is true. If you are unsure about a file, read through it and run it before you submit. -->


<!-- TODO: keep this line only if it is true. Being open about it is safer than leaving it out. -->
I also used a general-purpose AI assistant (Claude) for planning, explanations and drafts. I reviewed, tested and can explain all the code in this repository.

## Known limitations

- **No authentication or authorization.** Anyone who can reach the app can edit any project.
- **No pagination.** Lists load in full, which is fine for small data but not for thousands of issues.
- **Deleting a project and its issues is not atomic.** If the second step fails, issues can be left behind. A database transaction would fix this.
- **Public DNS servers are hard-coded** in `server/config/db.js` as a workaround for networks that block MongoDB SRV lookups. On a network that blocks outside DNS, remove those two lines.
- **Atlas access:** the cluster only accepts connections from IPs in its access list, and I used a wide-open entry for development only. Restrict it before any real use.
- **Test-only workaround** for the MongoDB driver bug NODE-7832. It can be removed once the driver is fixed.
- **No automated frontend tests.** The UI was tested manually.
- Search matches issue titles only. Issues cannot be moved between projects, and there are no comments or assignees.

## Possible improvements

User accounts, pagination, comments and assignees, drag-and-drop between status columns, frontend tests, and deployment (Render for the API, Vercel for the client, MongoDB Atlas for data).