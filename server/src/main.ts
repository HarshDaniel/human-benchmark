import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Enable CORS
  app.enableCors();

  await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
  console.log(`Server running at http://0.0.0.0:${process.env.PORT ?? 3000}`);
}
bootstrap();
