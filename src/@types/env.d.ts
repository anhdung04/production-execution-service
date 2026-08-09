/// <reference types="node" />

declare namespace NodeJS {
  interface ProcessEnv {
    PORT: number;
    REQUEST_TIMEOUT: number;
    // Swagger Config
    SWAGGER_TITLE: string;
    SWAGGER_DESCRIPTION: string;
    SWAGGER_VERSION: string;
    // DB Config
    DB_PRIMARY_TYPE: "postgres" | "mssql" | "mysql";
    DB_PRIMARY_HOST: string;
    DB_PRIMARY_PORT: number;
    DB_PRIMARY_USERNAME: string;
    DB_PRIMARY_PASSWORD: string;
    DB_PRIMARY_DATABASE: string;
    DB_PRIMARY_SYNCHRONIZE: boolean;
    DB_PRIMARY_SSL: boolean;
    DB_PRIMARY_SSL_REJECT_UNAUTHORIZED: boolean;
    // JWT HS256 config
    JWT_SECRET: string;
    JWT_EXPIRY: string;
    JWT_REFRESH_TOKEN_SECRET: string;
    JWT_REFRESH_TOKEN_EXPIRY: string;
    ERP_API_TOKEN: string;
    SCADA_WEBHOOK_SECRET: string;
    SCADA_WEBHOOK_MAX_SKEW_MS: number;
    // TELEGRAM CONFIG
    PROJECT_NAME: string;
    SOURCE_CODE: string;
    ENVIRONMENT: string;
    LOG_URL: string;
    PERF_THRESHOLD_DURATION: string;
    PERF_THRESHOLD_MEMORY: string;
    PERF_THRESHOLD_CPU: string;
    TELEGRAM_BOT_TOKEN: string;
    TELEGRAM_GROUP_ID: string;
    // CONFIG MAIL SES
    SES_HOST: string;
    SES_PORT: string;
    SES_USER: string;
    SES_PASS: string;
    SES_FROM: string;
    // SQS CONFIG
    SQS_ENABLED: boolean;
    SQS_URL: string;
    SQS_REGION: string;
    SQS_ACCESS_KEY_ID: string;
    SQS_SECRET_ACCESS_KEY: string;
    // REDIS CONFIG
    REDIS_URL: string;
    // RABBITMQ CONFIG
    RABBITMQ_URL: string;
    RABBITMQ_QUEUE_PRODUCTION_EVENTS: string;
    // OUTBOX CONFIG
    OUTBOX_BATCH_SIZE: number;
    OUTBOX_MAX_ATTEMPTS: number;
    OUTBOX_RETRY_BASE_MS: number;
    OUTBOX_RETRY_MAX_MS: number;
    OUTBOX_LEASE_MS: number;
  }
}
