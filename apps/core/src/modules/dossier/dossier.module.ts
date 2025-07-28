import { Module } from '@nestjs/common';
import { DossierService } from './dossier.service';
import { DossierController } from './dossier.controller';
import { TranslationMemoryModule } from '../translation-memory/translation-memory.module';
import { UserGlossaryModule } from '../user-glossary/user-glossary.module';

@Module({
  imports: [TranslationMemoryModule, UserGlossaryModule],
  controllers: [DossierController],
  providers: [DossierService],
})
export class DossierModule { }
