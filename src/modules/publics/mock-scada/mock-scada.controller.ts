import { Body, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { DefController, DefGet, DefPost } from 'ape-nestjs-typeorm3-kit';
import {
  ClientAuthGuard,
  RequireScopes,
  ScopesGuard,
  PERMISSION_CODES,
} from '~/modules/@share/auth';
import {
  MockScadaReceiveOrderDto,
  MockScadaReceiveOrderResponseDto,
  MockScadaReceivedOrderDto,
} from './dto/mock-scada.dto';
import { MockScadaService } from './mock-scada.service';

@DefController('mock-scada')
@UseGuards(ClientAuthGuard, ScopesGuard)
@RequireScopes(PERMISSION_CODES.MOCK_SCADA.MANAGE)
@ApiBearerAuth('bearer')
export class MockScadaController {
  constructor(private readonly mockScadaService: MockScadaService) {}

  @DefPost('receive-order', {
    summary: 'Mock SCADA: accept released production order payload',
    bodyType: MockScadaReceiveOrderDto,
  })
  receiveOrder(
    @Body() dto: MockScadaReceiveOrderDto,
  ): MockScadaReceiveOrderResponseDto {
    return this.mockScadaService.receiveOrder(dto);
  }

  @DefGet('received-orders', {
    summary: 'Mock SCADA: list orders received in this process',
  })
  listReceived(): MockScadaReceivedOrderDto[] {
    return this.mockScadaService.listReceived();
  }

  @DefPost('clear', {
    summary: 'Mock SCADA: clear in-memory received orders (demo only)',
  })
  clear(): { cleared: number } {
    return this.mockScadaService.clear();
  }
}
