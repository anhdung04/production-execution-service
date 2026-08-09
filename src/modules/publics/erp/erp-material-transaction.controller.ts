import { Query, UseGuards } from '@nestjs/common';
import { ApiHeader } from '@nestjs/swagger';
import { DefController, DefGet } from 'ape-nestjs-typeorm3-kit';
import { ErpTokenGuard } from '~/modules/@share/auth';
import {
  ErpPullMaterialTransactionsQueryDto,
  ErpPullMaterialTransactionsResponseDto,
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
      'ERP pull: list material transactions (WIP_ISSUE / WIP_COMPLETION) for inventory posting',
  })
  async pull(
    @Query() query: ErpPullMaterialTransactionsQueryDto,
  ): Promise<ErpPullMaterialTransactionsResponseDto> {
    return this.erpMaterialTransactionService.pull(query);
  }
}
