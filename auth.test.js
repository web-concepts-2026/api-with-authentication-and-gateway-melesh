import { describe, test, expect } from "@jest/globals";
import { getTokenFromHeader } from "./auth.js";

describe("getTokenFromHeader", () => {
    describe("when header is empty", () => {
        test("returns null", () => {
            const token = getTokenFromHeader(undefined);

            expect(token).toBeNull();
        });
    });

    describe("when header exists", () => {
        test("gets token from header", () => {
            const token = getTokenFromHeader("Bearer abc.def.ghi");

            expect(token).toBe("abc.def.ghi");
        });

        test("but scheme is not Bearer", () => {
            const token = getTokenFromHeader("Basic abc.def.ghi");

            expect(token).toBeNull();
        });
    });
});