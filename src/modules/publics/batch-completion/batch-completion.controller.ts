import { Body, UseGuards } from '@nestjs/common';
import { ApiHeader } from '@nestjs/swagger';
import { DefController, DefPost } from 'ape-nestjs-typeorm3-kit';
import { ScadaSignatureGuard } from '~/modules/@share/auth';
import {
  AcceptBatchCompletionDto,
  AcceptBatchCompletionResponseDto,
} from './dto/batch-completion.dto';
import { BatchCompletionService } from './batch-completion.service';

@DefController('scada')
@UseGuards(ScadaSignatureGuard)
@ApiHeader({ name: 'x-scada-timestamp', required: true })
@ApiHeader({ name: 'x-scada-signature', required: true })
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
