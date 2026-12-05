// Lance le faux serveur puis un scan complet dessus (aucune clé API nécessaire).
import { spawn } from 'node:child_process';
const mock = spawn(process.execPath, ['test/mock-riot.js'], { stdio: 'inherit' });
await new Promise(r => setTimeout(r, 800));
const env = { ...process.env, RIOT_API_KEY: 'test', RIOT_BASE_URL: 'http://localhost:9911/riot',
  DDRAGON_BASE: 'http://localhost:9911/dd', MERAKI_URL: 'http://localhost:9911/meraki',
  RIOT_RATE_LIMITS: process.env.RL || '1000:1', STATE_DIR: 'test/.state', OUT_FILE: process.env.OUT_FILE || 'test/players.demo.json',
  MIN_SAMPLE: '30', MAX_MINUTES: process.env.MM || '30' };
const scan = spawn(process.execPath, ['scanner/scan.js'], { stdio: 'inherit', env });
scan.on('exit', code => { mock.kill(); process.exit(code); });
