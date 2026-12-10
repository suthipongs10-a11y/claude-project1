import type { FastifyRequest } from 'fastify';
import type { Config } from './config.js';

const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

/**
 * The player's IP. In production the server listens on 127.0.0.1 behind Caddy, which sets
 * X-Real-IP to the real client (resolving CF-Connecting-IP when Cloudflare is in front;
 * on the shared host nginx does it, see deploy/shared-host/nginx-fateknight.conf.example).
 * The header is only believed when the TCP peer is loopback, so it cannot be spoofed from outside.
 */
export function clientIp(req: FastifyRequest, cfg: Pick<Config, 'trustLocalProxy'>): string {
  const peer = req.socket?.remoteAddress ?? req.ip;
  if (cfg.trustLocalProxy && LOOPBACK.has(peer)) {
    const h = req.headers['x-real-ip'];
    if (typeof h === 'string' && h.length <= 64 && /^[0-9a-fA-F:.]+$/.test(h)) return h;
  }
  return peer;
}
