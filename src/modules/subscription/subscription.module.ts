import { Module } from '@nestjs/common';
import { FloorplanController } from './floorplan.controller.js';
import { SearchController } from './search.controller.js';
import { SubscriptionController } from './subscription.controller.js';
import { SubscriptionRepository } from './subscription.repository.js';
import { SubscriptionService } from './subscription.service.js';
import { SyncCronController } from './sync-cron.controller.js';
import { SyncCronService } from './sync-cron.service.js';

@Module({
  controllers: [SubscriptionController, SearchController, FloorplanController, SyncCronController],
  providers: [SubscriptionService, SubscriptionRepository, SyncCronService],
})
export class SubscriptionModule {}
