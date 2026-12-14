import { describe, test, expect, jest, afterEach } from "@jest/globals";
import { buildApp } from "./app.js";
import { signToken } from "./jwt.js";

const config = {
    authLogin: "admin",
    authPassword: "secret123",
    jwtSecret: "test-secret",
    externalApiBaseUrl: "https://external.example",
    externalApiKey: "",
};

function validToken() {
    const iat = Math.floor(Date.now() / 1000);
    return signToken({ login: "admin", iat, exp: iat + 900 }, config.jwtSecret);
}

function fakeResponse(body, status = 200) {
    return new Response(JSON.stringify(body), {
        status,
        headers: { "Content-Type": "application/json" },
    });
}

describe("app", () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    describe("POST /auth", () => {
        test("correct credentials: 200 and a token", async () => {
            const fastify = buildApp(config);

            const res = await fastify.inject({
                method: "POST",
                url: "/auth",
                payload: { login: "admin", password: "secret123" },
            });

            expect(res.statusCode).toBe(200);
            expect(typeof res.json().token).toBe("string");
        });

        test("wrong password: 401", async () => {
            const fastify = buildApp(config);

            const res = await fastify.inject({
                method: "POST",
                url: "/auth",
                payload: { login: "admin", password: "nope" },
            });

            expect(res.statusCode).toBe(401);
        });
    });

    describe("GET /api/products (gateway)", () => {
        const headers = () => ({ authorization: `Bearer ${validToken()}` });

        test("no token: 401 and fetch is not called", async () => {
            const fetchStub = jest.spyOn(globalThis, "fetch").mockResolvedValue(fakeResponse({}));
            const fastify = buildApp(config);

            const res = await fastify.inject({ method: "GET", url: "/api/products" });

            expect(res.statusCode).toBe(401);
            expect(fetchStub).not.toHaveBeenCalled();
        });

        test("valid token: forwards the query and returns the external data", async () => {
            const external = { data: [{ id: 1, name: "Laptop" }] };
            const fetchStub = jest.spyOn(globalThis, "fetch").mockResolvedValue(fakeResponse(external));
            const fastify = buildApp(config);

            const res = await fastify.inject({
                method: "GET",
                url: "/api/products?page=2&limit=5",
                headers: headers(),
            });

            expect(res.statusCode).toBe(200);
            expect(res.json()).toEqual(external);
            expect(fetchStub).toHaveBeenCalledTimes(1);
            const url = new URL(fetchStub.mock.calls[0][0]);
            expect(url.searchParams.get("page")).toBe("2");
            expect(url.searchParams.get("limit")).toBe("5");
        });

        test("external API is down: 502", async () => {
            jest.spyOn(globalThis, "fetch").mockRejectedValue(new Error("connection refused"));
            const fastify = buildApp(config);

            const res = await fastify.inject({ method: "GET", url: "/api/products", headers: headers() });

            expect(res.statusCode).toBe(502);
        });

        test("external API answers with an error: 502", async () => {
            jest.spyOn(globalThis, "fetch").mockResolvedValue(fakeResponse({ message: "boom" }, 500));
            const fastify = buildApp(config);

            const res = await fastify.inject({ method: "GET", url: "/api/products", headers: headers() });

            expect(res.statusCode).toBe(502);
        });
    });
});