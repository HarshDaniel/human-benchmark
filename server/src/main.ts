import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Enable global validation
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true, // Strip properties that don't have decorators
    forbidNonWhitelisted: true, // Throw error if non-whitelisted properties exist
    transform: true, // Automatically transform payloads to DTO instances
  }));

  // Enable CORS
  app.enableCors();

  await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
  console.log(`Server running at http://0.0.0.0:${process.env.PORT ?? 3000}`);
}
bootstrap();
