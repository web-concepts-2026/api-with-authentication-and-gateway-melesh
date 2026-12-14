import { describe, test, expect } from "@jest/globals";
import { signToken, verifyToken } from "./jwt.js";

const SECRET = "test-secret";
const NOW = 1_000_000;
const payload = { login: "admin", iat: NOW, exp: NOW + 900 };

describe("verifyToken", () => {
    describe("when token is valid", () => {
        test("returns the payload", () => {
            const token = signToken(payload, SECRET);

            const result = verifyToken(token, SECRET, NOW);

            expect(result).toEqual(payload);
        });
    });

    describe("when token is not valid", () => {
        test("expired: throws at exp", () => {
            const token = signToken(payload, SECRET);

            expect(() => verifyToken(token, SECRET, payload.exp)).toThrow("jwt expired");
        });

        test("wrong secret", () => {
            const token = signToken(payload, "other-secret");

            expect(() => verifyToken(token, SECRET, NOW)).toThrow("invalid signature");
        });

        test("payload was changed", () => {
            const [header, , signature] = signToken(payload, SECRET).split(".");
            const fakeBody = Buffer.from(JSON.stringify({ ...payload, login: "hacker" })).toString("base64url");

            expect(() => verifyToken(`${header}.${fakeBody}.${signature}`, SECRET, NOW)).toThrow();
        });
    });
});