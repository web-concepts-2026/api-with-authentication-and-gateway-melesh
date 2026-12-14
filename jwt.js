import jwt from "jsonwebtoken";
export function signToken(payload, secret) {
    return jwt.sign(payload, secret, { algorithm: "HS256" });
}
export function verifyToken(token, secret, nowInSeconds) {
    const payload = jwt.verify(token, secret, {
        algorithms: ["HS256"], 
        clockTimestamp: nowInSeconds,
    });

    if (typeof payload.exp !== "number") {
        throw new Error("Token has no exp");
    }
    return payload;
}
