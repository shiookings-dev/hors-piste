// Client Riot API minimal : limiteur de débit par hôte, gestion des 429 et des erreurs.
const sleep = ms => new Promise(r => setTimeout(r, ms));

export class TimeUp extends Error {}
export class FatalApiError extends Error {}

class Limiter {
  constructor(limits) {
    this.windows = limits.map(([n, ms]) => ({ n, ms, ts: [] }));
    this.pausedUntil = 0;
    this.chain = Promise.resolve();
  }
  acquire() {
    const p = this.chain.then(() => this.#wait());
    this.chain = p.catch(() => {});
    return p;
  }
  async #wait() {
    for (;;) {
      const now = Date.now();
      if (now < this.pausedUntil) { await sleep(this.pausedUntil - now); continue; }
      let wait = 0;
      for (const w of this.windows) {
        w.ts = w.ts.filter(t => now - t < w.ms);
        if (w.ts.length >= w.n) wait = Math.max(wait, w.ts[0] + w.ms - now + 10);
      }
      if (wait > 0) { await sleep(wait); continue; }
      for (const w of this.windows) w.ts.push(now);
      return;
    }
  }
}

export class RiotClient {
  constructor({ apiKey, rateLimits, deadline }) {
    if (!apiKey) throw new FatalApiError('RIOT_API_KEY manquante.');
    this.apiKey = apiKey;
    this.rateLimits = rateLimits;
    this.deadline = deadline;
    this.limiters = new Map();
    this.requests = 0;
  }
  #limiter(host) {
    if (!this.limiters.has(host)) this.limiters.set(host, new Limiter(this.rateLimits));
    return this.limiters.get(host);
  }
  #url(host, path) {
    const base = process.env.RIOT_BASE_URL
      ? `${process.env.RIOT_BASE_URL}/${host}`
      : `https://${host}.api.riotgames.com`;
    return base + path;
  }
  async get(host, path) {
    const limiter = this.#limiter(host);
    for (let attempt = 0; attempt < 6; attempt++) {
      if (Date.now() > this.deadline) throw new TimeUp();
      await limiter.acquire();
      if (Date.now() > this.deadline) throw new TimeUp();
      let res;
      try {
        res = await fetch(this.#url(host, path), { headers: { 'X-Riot-Token': this.apiKey } });
      } catch (e) {
        await sleep(1000 * (attempt + 1));
        continue;
      }
      this.requests++;
      if (res.ok) {
        // Réponse parfois tronquée par le réseau : on réessaie au lieu de planter tout le scan
        try { return await res.json(); } catch { await sleep(1000 * (attempt + 1)); continue; }
      }
      if (res.status === 404) return null;
      if (res.status === 401 || res.status === 403) {
        throw new FatalApiError(`Clé API refusée (${res.status}) : clé invalide ou expirée.`);
      }
      if (res.status === 429) {
        const retry = Number(res.headers.get('retry-after')) || 10;
        limiter.pausedUntil = Date.now() + retry * 1000;
        continue;
      }
      await sleep(1500 * (attempt + 1)); // 5xx : on réessaie
    }
    return null;
  }
}
