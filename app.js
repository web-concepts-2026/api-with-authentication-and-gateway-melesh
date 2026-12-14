import Fastify from "fastify";
import fastifyStatic from "@fastify/static";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { signToken, verifyToken } from "./jwt.js";
import { getTokenFromHeader, withTokenLogging, safeEqual } from "./auth.js";
import { ResponseFacade } from "./response.js";
import { IoCContainer } from "./container.js";
import { ProductsGateway } from "./gateway.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TOKEN_LIFETIME_SECONDS = 15 * 60;

function nowInSeconds() {
    return Math.floor(Date.now() / 1000);
}

export function buildApp(config, options = {}) {
    const fastify = Fastify({ logger: options.logger ?? false });

    const container = IoCContainer.getInstance();
    container.register(
        "productsGateway",
        () => new ProductsGateway(config.externalApiBaseUrl, config.externalApiKey)
    );
    const gateway = container.resolve("productsGateway");

    const createToken = withTokenLogging(signToken, (message) => fastify.log.info(message));
    fastify.register(fastifyStatic, {
        root: path.join(__dirname, "public"),
    });
    fastify.post("/auth", async (request, reply) => {
        const { login, password } = request.body ?? {};
        const valid = typeof login === "string" && typeof password === "string" && safeEqual(login, config.authLogin) & safeEqual(password, config.authPassword);

        if (!valid) {
            return new ResponseFacade(reply).unauthorized("Invalid login or password");
        }

        const iat = nowInSeconds();
        const token = createToken(
            { login, iat, exp: iat + TOKEN_LIFETIME_SECONDS },
            config.jwtSecret
        );

        return new ResponseFacade(reply).ok({ token });
    });

    fastify.register(
        async function apiRoutes(api) {
            api.addHook("onRequest", async (request, reply) => {
                const token = getTokenFromHeader(request.headers.authorization);

                if (!token) {
                    return new ResponseFacade(reply).unauthorized("Token is required");
                }

                try {
                    request.user = verifyToken(token, config.jwtSecret, nowInSeconds());
                } catch (error) {
                    return new ResponseFacade(reply).unauthorized("Token is invalid");
                }
            });

            const notFound = async (request, reply) => {
                return new ResponseFacade(reply).notFound("Route not found");
            };
            api.all("/", notFound);   
            api.all("/*", notFound);  

            api.get("/products", async (request, reply) => {
                try {
                    const products = await gateway.getProducts(request.query);
                    return new ResponseFacade(reply).ok(products);
                } catch (error) {
                    request.log.error(error);
                    return new ResponseFacade(reply).badGateway("External API is unavailable");
                }
            });
        },
        { prefix: "/api" }
    );

    return fastify;
}
