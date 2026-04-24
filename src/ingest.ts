import 'dotenv/config';
import { NestFactory } from '@nestjs/core';

import { IngestionModule } from './ingestion/ingestion.module';
import { IngestionService } from './ingestion/ingestion.service';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(IngestionModule);
  await app.init();
  const ingestionService = app.get(IngestionService);

  const spaceUrls = [
    'https://en.wikipedia.org/wiki/Space_exploration',
    'https://en.wikipedia.org/wiki/NASA',
    'https://en.wikipedia.org/wiki/SpaceX',
    'https://en.wikipedia.org/wiki/Moon_landing',
    'https://en.wikipedia.org/wiki/International_Space_Station',
    'https://en.wikipedia.org/wiki/Apollo_11',
    'https://en.wikipedia.org/wiki/Mars',
    'https://en.wikipedia.org/wiki/Artemis_program',
    'https://en.wikipedia.org/wiki/James_Webb_Space_Telescope',
    'https://en.wikipedia.org/wiki/Hubble_Space_Telescope',
    'https://en.wikipedia.org/wiki/Voyager_1',
    'https://en.wikipedia.org/wiki/Sputnik_1',
    'https://en.wikipedia.org/wiki/Yuri_Gagarin',
    'https://en.wikipedia.org/wiki/Neil_Armstrong',
    'https://en.wikipedia.org/wiki/Space_Shuttle',
    'https://en.wikipedia.org/wiki/Falcon_9',
    'https://en.wikipedia.org/wiki/Starship_(spacecraft)',
    'https://en.wikipedia.org/wiki/Solar_System',
    'https://en.wikipedia.org/wiki/Milky_Way',
    'https://en.wikipedia.org/wiki/Exoplanet',
    'https://en.wikipedia.org/wiki/Black_hole',
    'https://en.wikipedia.org/wiki/Astronaut',
    'https://en.wikipedia.org/wiki/Rocket',
    'https://en.wikipedia.org/wiki/Satellite',
    'https://en.wikipedia.org/wiki/Space_telescope',
    'https://en.wikipedia.org/wiki/European_Space_Agency',
    'https://en.wikipedia.org/wiki/China_National_Space_Administration',
    'https://en.wikipedia.org/wiki/Roscosmos',
    'https://en.wikipedia.org/wiki/JAXA',
    'https://en.wikipedia.org/wiki/Indian_Space_Research_Organisation',
  ];

  console.log('🚀 Starting ingestion of 30 Space Exploration articles...');
  await ingestionService.ingest(spaceUrls);
  console.log('✅ Ingestion complete!');
  
  await app.close();
}

bootstrap().catch((err: Error) => {
  console.error('❌ Ingestion failed:', err);
  process.exit(1);
});
