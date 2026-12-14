import { createHash, timingSafeEqual } from "node:crypto";

export function getTokenFromHeader(header) {
    if (!header || !header.startsWith("Bearer ")) {
        return null;
    }

    return header.split(" ")[1] || null;
}
export function withTokenLogging(sign, log = console.log) {
    return (payload, secret) => {
        const token = sign(payload, secret);
        log(`Token created for: ${payload.login}`);
        return token;
    };
}

export function safeEqual(a, b) {
    const hashA = createHash("sha256").update(String(a)).digest();
    const hashB = createHash("sha256").update(String(b)).digest();
    return timingSafeEqual(hashA, hashB);
}
