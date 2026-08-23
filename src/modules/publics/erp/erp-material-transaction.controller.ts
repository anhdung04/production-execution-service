import { Body, Query, UseGuards } from '@nestjs/common';
import { ApiHeader } from '@nestjs/swagger';
import { DefController, DefGet, DefPost } from 'ape-nestjs-typeorm3-kit';
import { ErpTokenGuard } from '~/modules/@share/auth';
import {
  ErpAckMaterialTransactionsDto,
  ErpFailMaterialTransactionsDto,
  ErpMaterialTransactionMutationResponseDto,
  ErpPullMaterialTransactionsQueryDto,
  ErpPullMaterialTransactionsResponseDto,
  ErpReconcileMaterialTransactionsDto,
  ErpRetryMaterialTransactionsDto,
} from './dto/erp-material-transaction.dto';
import { ErpMaterialTransactionService } from './erp-material-transaction.service';

@DefController('erp/material-transactions')
@UseGuards(ErpTokenGuard)
@ApiHeader({ name: 'x-erp-token', required: true })
export class ErpMaterialTransactionController {
  constructor(
    private readonly erpMaterialTransactionService: ErpMaterialTransactionService,
  ) {}

  @DefGet('', {
    summary:
      'ERP pull: list material transactions for inventory posting (claims PENDING/FAILED by default)',
  })
  async pull(
    @Query() query: ErpPullMaterialTransactionsQueryDto,
  ): Promise<ErpPullMaterialTransactionsResponseDto> {
    return this.erpMaterialTransactionService.pull(query);
  }

  @DefPost('ack', {
    summary: 'ERP ack: confirm inventory posting for EXPORTED transactions',
    bodyType: ErpAckMaterialTransactionsDto,
  })
  async acknowledge(
    @Body() dto: ErpAckMaterialTransactionsDto,
  ): Promise<ErpMaterialTransactionMutationResponseDto> {
    return this.erpMaterialTransactionService.acknowledge(dto);
  }

  @DefPost('fail', {
    summary: 'ERP fail: mark EXPORTED transactions as FAILED for retry',
    bodyType: ErpFailMaterialTransactionsDto,
  })
  async fail(
    @Body() dto: ErpFailMaterialTransactionsDto,
  ): Promise<ErpMaterialTransactionMutationResponseDto> {
    return this.erpMaterialTransactionService.fail(dto);
  }

  @DefPost('reconcile', {
    summary: 'ERP reconcile: close loop for ACKNOWLEDGED transactions',
    bodyType: ErpReconcileMaterialTransactionsDto,
  })
  async reconcile(
    @Body() dto: ErpReconcileMaterialTransactionsDto,
  ): Promise<ErpMaterialTransactionMutationResponseDto> {
    return this.erpMaterialTransactionService.reconcile(dto);
  }

  @DefPost('retry', {
    summary: 'Reset FAILED transactions back to PENDING for re-export',
    bodyType: ErpRetryMaterialTransactionsDto,
  })
  async retry(
    @Body() dto: ErpRetryMaterialTransactionsDto,
  ): Promise<ErpMaterialTransactionMutationResponseDto> {
    return this.erpMaterialTransactionService.retry(dto);
  }
}
