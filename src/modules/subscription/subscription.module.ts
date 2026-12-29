import { Module } from '@nestjs/common';
import { FloorplanController } from './floorplan.controller.js';
import { LhRegionProbeController } from './lh-region-probe.controller.js';
import { LhRegionProbeService } from './lh-region-probe.service.js';
import { SearchController } from './search.controller.js';
import { SubscriptionController } from './subscription.controller.js';
import { SubscriptionRepository } from './subscription.repository.js';
import { SubscriptionService } from './subscription.service.js';

@Module({
  controllers: [SubscriptionController, SearchController, FloorplanController, LhRegionProbeController],
  providers: [SubscriptionService, SubscriptionRepository, LhRegionProbeService],
})
export class SubscriptionModule {}
