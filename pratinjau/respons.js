// Browser menyembunyikan set-cookie, jadi jawaban server dibungkus sendiri
export class Response { constructor(body, o = {}) { this.body = body; this.status = o.status || 200; this.headers = o.headers || {}; } }
