export class IoCContainer {
    #deps = new Map();
    static #instance;

    static getInstance() {
        if (!IoCContainer.#instance) {
            IoCContainer.#instance = new IoCContainer();
        }
        return IoCContainer.#instance;
    }

    register(name, constructorFn) {
        this.#deps.set(name, constructorFn());
    }

    resolve(name) {
        if (!this.#deps.has(name)) {
            throw new Error(`Unknown dep: ${name}`);
        }
        return this.#deps.get(name);
    }
}
