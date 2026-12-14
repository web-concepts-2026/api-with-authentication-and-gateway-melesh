import { buildApp } from "./app.js";

process.loadEnvFile();

const config = {
    authLogin: process.env.AUTH_LOGIN,
    authPassword: process.env.AUTH_PASSWORD,
    jwtSecret: process.env.JWT_SECRET,
    externalApiBaseUrl: process.env.EXTERNAL_API_BASE_URL,
    externalApiKey: process.env.EXTERNAL_API_KEY,
};

for (const [key, value] of Object.entries(config)) {
    if (!value && key !== "externalApiKey") {
        console.error(`Missing setting "${key}". Check your .env file.`);
        process.exit(1);
    }
}

const fastify = buildApp(config, { logger: true });
const port = Number(process.env.PORT) || 3000;

try {
    await fastify.listen({ port });
} catch (err) {
    fastify.log.error(err);
    process.exit(1);
}
