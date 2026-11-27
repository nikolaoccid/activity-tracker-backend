import { Injectable, OnModuleDestroy } from '@nestjs/common';

import { AppConfig } from '../config/app-config';

/**
 * Flips to "draining" as soon as shutdown starts, so /health/ready fails (and the
 * load balancer stops sending traffic) before the server stops accepting connections.
 */
@Injectable()
export class LifecycleState implements OnModuleDestroy {
  private shuttingDown = false;

  constructor(private readonly config: AppConfig) {}

  get draining() {
    return this.shuttingDown;
  }

  async onModuleDestroy() {
    this.shuttingDown = true;
    const delay = this.config.http.shutdownDelayMs;
    if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
  }
}
