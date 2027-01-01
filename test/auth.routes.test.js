const test = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("../src/app");

test("auth routes return validation messages for invalid signup and login input", async () => {
  const server = createApp().listen(0);
  try {
    await new Promise((resolve) => server.once("listening", resolve));
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}/api/auth`;

    const cases = [
      {
        path: "/register",
        body: {},
        status: 400,
        message: "Name, email, and password are required.",
      },
      {
        path: "/register",
        body: {
          name: "Rider",
          email: "rider@example.com",
          password: "short",
        },
        status: 400,
        message: "Password must be at least 8 characters.",
      },
      {
        path: "/login",
        body: {},
        status: 400,
        message: "Email and password are required.",
      },
    ];

    for (const { path, body, status, message } of cases) {
      const response = await fetch(`${baseUrl}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = await response.json();

      assert.equal(response.status, status);
      assert.equal(payload.message, message);
    }
  } finally {
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve()))
    );
  }
});

 test("signup and login return account details and usable cookies without the auth limiter", async () => {
  const mongoose = require("mongoose");
  const User = require("../src/models/user.model");
  const originalReadyState = mongoose.connection.readyState;
  const originalExists = User.exists;
  const originalCreate = User.create;
  const originalFindOne = User.findOne;
  const originalFindById = User.findById;
  let storedUser;
  mongoose.connection.readyState = 1;
  User.exists = async () => Boolean(storedUser);
  User.create = async (values) => {
    storedUser = new User(values);
    storedUser.save = async () => storedUser;
    return storedUser;
  };
  User.findOne = () => ({ select: async () => storedUser });
  User.findById = () => ({ select: async () => storedUser });
  const server = createApp().listen(0);
  try {
    await new Promise((resolve) => server.once("listening", resolve));
    const base = `http://127.0.0.1:${server.address().port}/api/auth`;
    const post = (path, body) => fetch(base + path, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    for (let i = 0; i < 17; i++) {
      const invalid = await post("/login", {});
      assert.equal(invalid.status, 400);
    }
    let response = await post("/register", { name: "Test Rider", email: "test@example.com", password: "password123" });
    assert.equal(response.status, 201);
    assert.notEqual(storedUser.passwordHash, "password123");
    assert.equal((await response.json()).user.email, "test@example.com");
    response = await post("/login", { email: "test@example.com", password: "password123" });
    assert.equal(response.status, 200);
    const cookies = response.headers.getSetCookie();
    const accessCookie = cookies.find((cookie) => cookie.startsWith("token="));
    assert.ok(accessCookie && accessCookie.includes("HttpOnly"));
    assert.equal((await response.json()).user.email, "test@example.com");
    response = await fetch(base + "/me", { headers: { Cookie: accessCookie.split(";")[0] } });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).user.email, "test@example.com");
    response = await post("/login", { email: "test@example.com", password: "wrong-password" });
    assert.equal(response.status, 401);
    response = await post("/register", { name: "Test Rider", email: "test@example.com", password: "password123" });
    assert.equal(response.status, 409);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    mongoose.connection.readyState = originalReadyState;
    User.exists = originalExists;
    User.create = originalCreate;
    User.findOne = originalFindOne;
    User.findById = originalFindById;
  }
});
