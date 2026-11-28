import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import Redis from "ioredis";
import { REDIS_CLIENT } from "../redis/redis.constants";

@Injectable()
export class RedisRateLimitGuard implements CanActivate {
  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    private readonly config: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const identity = request.user?.id || request.ip || "anonymous";
    const windowSeconds = Number(
      this.config.get("RATE_LIMIT_WINDOW_SECONDS", 60),
    );
    const max = Number(this.config.get("RATE_LIMIT_MAX", 100));
    const bucket = Math.floor(Date.now() / (windowSeconds * 1000));
    const key = `rate:${identity}:${bucket}`;
    let count: number;

    try {
      if (this.redis.status === "wait") await this.redis.connect();
      count = await this.redis.incr(key);
      if (count === 1) await this.redis.expire(key, windowSeconds);
    } catch {
      return true;
    }

    if (count > max) {
      throw new HttpException("Rate limit exceeded", HttpStatus.TOO_MANY_REQUESTS);
    }
    return true;
  }
}
