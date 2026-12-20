import { Module } from '@nestjs/common';
import { NumberSequencesModule } from '../finance/sequences/number-sequences.module.js';
import { LetterheadModule } from '../system/letterhead/letterhead.module.js';
import { DispositionsService } from './incoming/dispositions.service.js';
import { IncomingLettersService } from './incoming/incoming-letters.service.js';
import { LetterFilesService } from './shared/letter-files.service.js';
import { LetterTemplatesController } from './templates/letter-templates.controller.js';
import { LetterTemplatesService } from './templates/letter-templates.service.js';
import { LetterSettingsService } from './settings/letter-settings.service.js';
import { LettersController } from './incoming/letters.controller.js';
import { LettersDirectoryService } from './shared/letters-directory.service.js';
import { LettersSettingsController } from './settings/letters-settings.controller.js';
import { OutgoingLettersController } from './outgoing/outgoing-letters.controller.js';
import { OutgoingLettersService } from './outgoing/outgoing-letters.service.js';

@Module({
  imports: [NumberSequencesModule, LetterheadModule],
  controllers: [
    LettersController,
    LettersSettingsController,
    OutgoingLettersController,
    LetterTemplatesController,
  ],
  providers: [
    IncomingLettersService,
    DispositionsService,
    LetterFilesService,
    LetterSettingsService,
    LettersDirectoryService,
    OutgoingLettersService,
    LetterTemplatesService,
  ],
})
export class LettersModule {}
