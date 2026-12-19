const mongoose = require("mongoose");
const request = require("supertest");
const { MongoMemoryServer } = require("mongodb-memory-server");
const app = require("../app");
const Project = require("../models/Project");

let mongod;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  // Workaround for MongoDB driver 7.6+ under Jest (see NODE-7832)
  await mongoose.connect(mongod.getUri(), {
    runtimeAdapters: { os: require("os") },
  });
  await Project.init(); // makes sure the unique index on name exists
}, 120000);

afterEach(async () => {
  // Start every test with empty collections
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

// Helper: create a project and return it
const makeProject = async (name = "Website Revamp") => {
  const res = await request(app).post("/api/projects").send({ name });
  return res.body;
};

describe("Projects API", () => {
  test("creates a project", async () => {
    const res = await request(app)
      .post("/api/projects")
      .send({ name: "Website Revamp", description: "Fix bugs" });
    expect(res.status).toBe(201);
    expect(res.body.name).toBe("Website Revamp");
  });

  test("rejects a name that is too short", async () => {
    const res = await request(app).post("/api/projects").send({ name: "ab" });
    expect(res.status).toBe(400);
  });

  test("rejects a duplicate name", async () => {
    await makeProject("Same Name");
    const res = await request(app).post("/api/projects").send({ name: "Same Name" });
    expect(res.status).toBe(409);
  });

  test("returns 400 for an invalid id", async () => {
    const res = await request(app).get("/api/projects/abc");
    expect(res.status).toBe(400);
  });

  test("returns 404 for an unknown id", async () => {
    const res = await request(app).get("/api/projects/64b7f0a1c2d3e4f5a6b7c8d9");
    expect(res.status).toBe(404);
  });

  test("deleting a project also deletes its issues", async () => {
    const project = await makeProject();
    await request(app).post("/api/issues").send({ title: "Some bug", project: project._id });
    await request(app).delete(`/api/projects/${project._id}`);
    const res = await request(app).get(`/api/issues?project=${project._id}`);
    expect(res.body).toHaveLength(0);
  });
});

describe("Issues API", () => {
  test("creates an issue with default status and priority", async () => {
    const project = await makeProject();
    const res = await request(app)
      .post("/api/issues")
      .send({ title: "Login button broken", project: project._id });
    expect(res.status).toBe(201);
    expect(res.body.status).toBe("open");
    expect(res.body.priority).toBe("medium");
  });

  test("rejects an invalid status", async () => {
    const project = await makeProject();
    const res = await request(app)
      .post("/api/issues")
      .send({ title: "Valid title", status: "banana", project: project._id });
    expect(res.status).toBe(400);
  });

  test("returns 404 when the project does not exist", async () => {
    const res = await request(app)
      .post("/api/issues")
      .send({ title: "Valid title", project: "64b7f0a1c2d3e4f5a6b7c8d9" });
    expect(res.status).toBe(404);
  });

  test("filters issues by status and searches by title", async () => {
    const project = await makeProject();
    await request(app).post("/api/issues").send({ title: "Login broken", project: project._id });
    await request(app)
      .post("/api/issues")
      .send({ title: "Slow dashboard", status: "resolved", project: project._id });

    const byStatus = await request(app).get("/api/issues?status=resolved");
    expect(byStatus.body).toHaveLength(1);
    expect(byStatus.body[0].title).toBe("Slow dashboard");

    const bySearch = await request(app).get("/api/issues?search=login");
    expect(bySearch.body).toHaveLength(1);
  });

  test("returns stats counted by status", async () => {
    const project = await makeProject();
    await request(app).post("/api/issues").send({ title: "Bug one", project: project._id });
    await request(app).post("/api/issues").send({ title: "Bug two", project: project._id });
    const res = await request(app).get(`/api/issues/stats?project=${project._id}`);
    expect(res.body.open).toBe(2);
    expect(res.body.closed).toBe(0);
  });

  test("updates an issue status but rejects an invalid one", async () => {
    const project = await makeProject();
    const issue = (
      await request(app).post("/api/issues").send({ title: "Bug one", project: project._id })
    ).body;

    const ok = await request(app).put(`/api/issues/${issue._id}`).send({ status: "resolved" });
    expect(ok.status).toBe(200);
    expect(ok.body.status).toBe("resolved");

    const bad = await request(app).put(`/api/issues/${issue._id}`).send({ status: "banana" });
    expect(bad.status).toBe(400);
  });

  test("deletes an issue", async () => {
    const project = await makeProject();
    const issue = (
      await request(app).post("/api/issues").send({ title: "Bug one", project: project._id })
    ).body;
    const res = await request(app).delete(`/api/issues/${issue._id}`);
    expect(res.status).toBe(200);
    const after = await request(app).get(`/api/issues/${issue._id}`);
    expect(after.status).toBe(404);
  });
});