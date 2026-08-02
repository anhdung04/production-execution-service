import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from "@nestjs/common";
import * as amqp from "amqplib";
import { configEnv } from "~/@config/env";

export type RabbitMessageHandler = (
  content: Record<string, unknown>,
) => Promise<void>;

@Injectable()
export class RabbitMqService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RabbitMqService.name);
  private connection: amqp.ChannelModel | null = null;
  private channel: amqp.Channel | null = null;
  private enabled = false;

  async onModuleInit(): Promise<void> {
    const { RABBITMQ_URL } = configEnv();
    if (!RABBITMQ_URL) {
      this.logger.warn(
        "RABBITMQ_URL not set — outbox will use direct SCADA dispatch fallback",
      );
      return;
    }

    try {
      this.connection = await amqp.connect(RABBITMQ_URL);
      this.channel = await this.connection.createChannel();
      this.enabled = true;
      this.logger.log(`RabbitMQ connected: ${this.maskUrl(RABBITMQ_URL)}`);
    } catch (error) {
      this.enabled = false;
      this.logger.error(
        `RabbitMQ connect failed — fallback to direct dispatch: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    try {
      await this.channel?.close();
      await this.connection?.close();
    } catch {
      // ignore shutdown errors
    }
  }

  isEnabled(): boolean {
    return this.enabled && !!this.channel;
  }

  // đảm bảo queue tồn tại
  async assertQueue(queue: string): Promise<void> {
    if (!this.channel) {
      throw new Error("RabbitMQ channel is not available");
    }
    await this.channel.assertQueue(queue, { durable: true });
  }

  async publish(queue: string, message: unknown): Promise<void> {
    if (!this.channel) {
      throw new Error("RabbitMQ channel is not available");
    }
    await this.assertQueue(queue);
    // gửi message đến queue
    const ok = this.channel.sendToQueue(
      queue,
      Buffer.from(JSON.stringify(message)),
      { persistent: true, contentType: "application/json" },
    );
    if (!ok) {
      throw new Error(`RabbitMQ sendToQueue returned false for ${queue}`);
    }
  }

  async consume(queue: string, handler: RabbitMessageHandler): Promise<void> {
    if (!this.channel) {
      throw new Error("RabbitMQ channel is not available");
    }
    await this.assertQueue(queue);
    await this.channel.prefetch(1);
    await this.channel.consume(
      queue,
      async (msg) => {
        if (!msg || !this.channel) return;
        try {
          const content = JSON.parse(msg.content.toString()) as Record<
            string,
            unknown
          >;
          await handler(content);
          this.channel.ack(msg);
        } catch (error) {
          this.logger.error(
            `RabbitMQ consumer failed: ${
              error instanceof Error ? error.message : String(error)
            }`,
          );
          // Do not requeue forever on poison messages
          this.channel.nack(msg, false, false);
        }
      },
      { noAck: false },
    );
    this.logger.log(`RabbitMQ consuming queue=${queue}`);
  }

  private maskUrl(url: string): string {
    return url.replace(/:[^:@]+@/, ":****@");
  }
}
