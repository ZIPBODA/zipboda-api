// 이름을 main.ts로 두지 않는다 — Vercel은 src/main·app·index·server를 진입점으로 직접 컴파일하는데 경로 별칭을 풀지 못한다(루트 server.js 참고)
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { configureApp } from './app.setup.js';
import type { Env } from './config/env.schema.js';

const app = await NestFactory.create<NestExpressApplication>(AppModule);
configureApp(app);
await app.listen(app.get<ConfigService<Env, true>>(ConfigService).get('PORT', { infer: true }));
