import { Body } from '@nestjs/common';
import { DefController, DefPost } from 'ape-nestjs-typeorm3-kit';
import {
  AcceptBatchCompletionDto,
  AcceptBatchCompletionResponseDto,
} from './dto/batch-completion.dto';
import { BatchCompletionService } from './batch-completion.service';

@DefController('scada')
export class BatchCompletionController {
  constructor(
    private readonly batchCompletionService: BatchCompletionService,
  ) {}

  @DefPost('batch-completion', {
    summary:
      'SCADA webhook: record finished-good completion (WIP_COMPLETION + batch/PO status)',
    bodyType: AcceptBatchCompletionDto,
  })
  async accept(
    @Body() dto: AcceptBatchCompletionDto,
  ): Promise<AcceptBatchCompletionResponseDto> {
    return this.batchCompletionService.accept(dto);
  }
}
