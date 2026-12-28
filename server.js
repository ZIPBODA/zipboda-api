// Vercel 배포 진입점. Vercel은 src/main.ts 같은 진입 파일을 직접 컴파일하는데 경로 별칭(@/)을 풀지 않아 실행하면
// 모듈을 찾지 못한다 — 그래서 nest build가 별칭을 상대 경로로 바꿔 둔 dist의 모듈로 앱을 만든다.
// @vercel/node 실행기(개발·번들링 실행기에서 확인)는 listen을 가로채고 완료 콜백을 부르지 않아, Nest의 listen을 기다리면
// 이 파일의 로드가 끝나지 않는다 — 요청 처리 함수를 내보내면 실행기가 요청을 바로 넘긴다
import { NestFactory } from '@nestjs/core';
import { AppModule } from './dist/app.module.js';
import { configureApp } from './dist/app.setup.js';

const app = await NestFactory.create(AppModule);
configureApp(app);
// 요청은 늘 Vercel을 거쳐 오고 바로 앞은 실행기(127.0.0.1)라, 그대로 두면 감사 로그·로그인 기록의 IP가 모두 127.0.0.1이 된다.
// Vercel이 x-forwarded-for를 API를 직접 부른 쪽의 공인 IP로 채우므로(앞단이 보낸 값은 덮어쓴다) 한 단계만 믿는다.
// web 서버가 대신 부른 요청이면 그 IP는 사용자가 아니라 web 함수의 것이다
app.set('trust proxy', 1);
await app.init();

export default app.getHttpAdapter().getInstance();
