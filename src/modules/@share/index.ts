import { Global, MiddlewareConsumer, NestModule } from "@nestjs/common";
import { UploadFileService } from "./services";
import { RedisService } from "./services/redis.service";
import { MailService } from "./services/mail.service";
import { ChildModule } from "ape-nestjs-typeorm3-kit";
import { REFIX_MODULE } from "../config-module";
import {
  ClientAuthGuard,
  ErpTokenGuard,
  ScadaSignatureGuard,
  ScopesGuard,
} from "./auth";

/**
 * ShareModule là Global Aggregator Module.
 * @Global() giúp các Port có thể được Inject (tiêm) ở bất kỳ đâu mà không cần import tường minh.
 */
@Global()
@ChildModule({
  prefix: REFIX_MODULE.share,
  imports: [],
  providers: [
    UploadFileService,
    RedisService,
    MailService,
    ClientAuthGuard,
    ErpTokenGuard,
    ScadaSignatureGuard,
    ScopesGuard,
  ],
  exports: [
    UploadFileService,
    RedisService,
    MailService,
    ClientAuthGuard,
    ErpTokenGuard,
    ScadaSignatureGuard,
    ScopesGuard,
  ],
  controllers: [],
})
export class ShareModule implements NestModule {
  configure(_consumer: MiddlewareConsumer) {}
}
