import { Query } from '@nestjs/common';
import { DefController, DefGet } from 'ape-nestjs-typeorm3-kit';
import {
  ErpPullMaterialTransactionsQueryDto,
  ErpPullMaterialTransactionsResponseDto,
} from './dto/erp-material-transaction.dto';
import { ErpMaterialTransactionService } from './erp-material-transaction.service';

@DefController('erp/material-transactions')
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
