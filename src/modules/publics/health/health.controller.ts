import { DefController, DefGet } from 'ape-nestjs-typeorm3-kit';
import { HealthService } from './health.service';

@DefController('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @DefGet('', { summary: 'Health check' })
  getHealth() {
    return this.healthService.getHealth();
  }
}
