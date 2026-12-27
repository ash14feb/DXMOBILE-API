class Database {
    constructor() {
        this.baseUrl = (process.env.OCI_API_URL || 'https://db.unifylead.com').replace(/\/$/, '');
        this.apiKey = process.env.OCI_API_KEY;
        this.dbName = process.env.DB_NAME || 'scanex';
    }

    async _request(method, path, body) {
        const response = await fetch(`${this.baseUrl}${path}`, {
            method,
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': this.apiKey,
                'x-db-name': this.dbName
            },
            body: body === undefined ? undefined : JSON.stringify(body)
        });

        let payload;
        try {
            payload = await response.json();
        } catch {
            payload = {};
        }

        if (!response.ok) {
            throw new Error(payload.error || `Bridge request failed with ${response.status}`);
        }

        return payload.data;
    }

    async query(sql, params = []) {
        try {
            return await this._request('POST', '/api/sql', { sql, params });
        } catch (error) {
            console.error('Database query error:', error);
            throw error;
        }
    }
}

module.exports = new Database();
