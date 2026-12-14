export class ProductsGateway {
    constructor(baseUrl, apiKey) {
        this.baseUrl = baseUrl;
        this.apiKey = apiKey;
    }
    async getProducts(query = {}) {
        const params = new URLSearchParams();
        for (const name of ["page", "limit", "search"]) {
            const value = query[name];
            if (typeof value === "string" && value !== "") {
                params.set(name, value);
            }
        }
        const headers = {};
        if (this.apiKey) {
            headers["x-api-key"] = this.apiKey;
        }

        const response = await fetch(`${this.baseUrl}/api/products?${params}`, {
            headers,
            signal: AbortSignal.timeout(5000),
        });

        if (!response.ok) {
            throw new Error(`External API responded with ${response.status}`);
        }

        return response.json();
    }
}
