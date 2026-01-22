import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Enable CORS
  app.enableCors();

  // Serve admin dashboard static files at /admin
  app.useStaticAssets(join(__dirname, '..', 'admin'), {
    prefix: '/admin/',
  });

  await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
  console.log(`Server running at http://0.0.0.0:${process.env.PORT ?? 3000}`);
  console.log(`Admin dashboard at http://localhost:${process.env.PORT ?? 3000}/admin`);
}
bootstrap();
