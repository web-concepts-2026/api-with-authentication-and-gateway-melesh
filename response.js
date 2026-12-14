export class ResponseFacade {
    constructor(reply) {
        this.reply = reply;
    }

    ok(data) {
        return this.reply.code(200).send(data);
    }

    unauthorized(message) {
        return this.reply.code(401).header("WWW-Authenticate", "Bearer").send({ message });
    }

    notFound(message) {
        return this.reply.code(404).send({ message });
    }

    badGateway(message) {
        return this.reply.code(502).send({ message });
    }
}
