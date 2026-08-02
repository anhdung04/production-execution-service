import { MiddlewareConsumer, NestModule } from "@nestjs/common";
import { ChildModule, lazyLoadClasses } from "ape-nestjs-typeorm3-kit";
import { PrimaryRepoModule } from "~/domains/primary/primary-repo.module";
import { REFIX_MODULE } from "../config-module";
import { MockScadaService } from "./mock-scada/mock-scada.service";

const controllers = lazyLoadClasses(__dirname, [".controller"]);
const services = lazyLoadClasses(__dirname, [".service"]);

@ChildModule({
  prefix: REFIX_MODULE.publics,
  imports: [PrimaryRepoModule],
  providers: [...services],
  controllers: [...controllers],
  exports: [MockScadaService],
})
export class PublicsModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {}
}
