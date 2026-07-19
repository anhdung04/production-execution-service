# Core Source — Cấu trúc hiện có (As-Is)

> **Mục đích:** File này là nguồn sự thật về cấu trúc repo **đúng theo code hiện tại**, để Cursor/agent dùng khi phân tích và build nghiệp vụ.
>
> **Ngày khảo sát:** 2026-07-19  
> **Package name:** `happy-shop-api`  
> **Trạng thái:** Base template — hạ tầng sẵn, **chưa có feature nghiệp vụ** (entity/controller/service business còn trống).

---

## 1. Tóm tắt nhanh (đọc trước khi code)

| Hạng mục | Hiện trạng |
|----------|------------|
| Framework | NestJS 11 + TypeORM 0.3 + `ape-nestjs-typeorm3-kit` |
| DB | PostgreSQL (`PRIMARY_CONNECTION_NAME = 'default'`) |
| Path alias | `~/` → `src/` |
| Module API | `client`, `publics`, `share` (qua `REFIX_MODULE`) |
| Domain entities | **Chưa có** — `src/domains/primary/index.ts` rỗng |
| Feature controllers/services | **Chưa có** trong `client/` và `publics/` |
| Auth Guard | **Chưa có** thư mục `@guards` / `@providers` |
| Global services | Redis, Mail, UploadFile (`ShareModule` `@Global()`) |
| Session client | Stub sẵn: `MemberSessionContext` + `ClientSessionDto` |
| Enum nghiệp vụ sẵn | `NSMember` (status + auth provider) |
| i18n sẵn | `member_auth`, `validation`, `enum` (vi/en) |

**Nguyên tắc khi build nghiệp vụ:**

1. Entity + Repo → `src/domains/primary/{name}/`
2. Feature API → `src/modules/{client|publics}/{feature}/`
3. Không đăng ký thủ công controller/service — dùng `lazyLoadClasses`
4. Dùng `Def*` từ kit, không dùng `@Controller/@Get` thuần (trừ trường hợp đặc biệt đã có sẵn)
5. Không sửa `main.ts` / cơ chế module lazy-load trừ khi có yêu cầu rõ

---

## 2. Cây thư mục thực tế

```
src/
├── main.ts                          # Bootstrap: CORS, prefix, pipes, filters, swagger, LoggingInterceptor
├── app.module.ts                    # Root: databases + Jwt + Schedule + Cache + I18n + Passport + modules
│
├── @config/
│   └── env.ts                       # configEnv() — đọc ProcessEnv typed
│
├── @core/
│   ├── context/                     # RequestContext (CLS) — per-request attributes
│   ├── helpers/                     # memory-cache, security, validate
│   └── network/                     # createHttpClient (Axios wrapper)
│
├── @systems/
│   ├── exceptions/                  # ApiException, BusinessException, ValidateException + filters
│   ├── interceptors/                # LoggingInterceptor, Serializer/ResolvePromises
│   ├── middlewares/                 # ContextMiddleware, LoggerMiddleware (global trong AppModule)
│   ├── pipe/                        # ValidatePipe
│   └── utils/                       # PageRequest, PageResponse, TablePageRequest, filter helpers
│
├── @types/                          # env.d.ts, types.d.ts
│
├── assets/locales/{vi,en}/          # i18n JSON
│   ├── validation.json
│   ├── enum.json
│   └── member_auth.json             # Message auth (login/register) — sẵn cho nghiệp vụ member
│
├── common/
│   ├── connectors/                  # optionalApiConnector, geoApiConnector, graphql, bugLog
│   ├── constants/                   # GLOBAL_PREFIX, KEY_HEADER, KEY_SESSION_CONTEXT, regex, mail.types
│   ├── enums/
│   │   └── member.enum.ts           # NSMember.EStatus, NSMember.EAuthProviderType
│   └── helpers/                     # parser, validate, number, file, generate-code
│
├── databases/
│   ├── constants.ts                 # PRIMARY_CONNECTION_NAME
│   ├── helper/                      # initConnection + typeorm-transactional
│   ├── primary.database.ts          # Scan entities: domains/primary/**/*.entity
│   └── index.ts                     # databases = [primaryDatabase]
│
├── domains/                         # ⭐ Domain layer (Entity + Repo) — HIỆN GẦN NHƯ TRỐNG
│   ├── base.repo.ts                 # BaseRepository, BaseRepoPostgreSql
│   └── primary/
│       ├── primary-base.entity.ts   # id, createdDate, updatedDate, createdBy, updatedBy, version
│       ├── primary-base.repo.ts     # PrimaryRepo<Entity> extends BaseRepoPostgreSql
│       ├── primary-repo.module.ts   # Auto-scan **/*.repo.ts
│       └── index.ts                 # ⚠️ RỖNG — cần export entity/repo mới tại đây
│
└── modules/
    ├── config-module.ts             # REFIX_MODULE = { client, publics, share }
    ├── index.ts                     # export ClientModule, PublicsModule (không export Share riêng — Share import qua @share)
    │
    ├── @share/                      # Global infra services
    │   ├── index.ts                 # ShareModule (@Global) — Redis, Mail, UploadFile
    │   ├── cache.module.ts          # Nest CacheModule (Redis hoặc memory)
    │   ├── services/                # redis.service, mail.service, upload-file.service
    │   └── controller/              # redis.controller, upload-file.controller
    │                                # ⚠️ ShareModule.controllers = [] → 2 controller này CHƯA được mount
    │
    ├── client/                      # API authenticated member — prefix /api/client/...
    │   ├── index.ts                 # ChildModule + lazyLoad *.controller / *.service
    │   ├── client-session.context.ts
    │   └── dto/index.ts             # ClientSessionDto, UserInfoDto stubs, UpdateUserInfoReq...
    │                                # ⚠️ Chưa có feature con nào (auth, profile, ...)
    │
    └── publics/                     # API public — prefix /api/publics/...
        └── index.ts                 # ChildModule + lazyLoad — ⚠️ chưa có feature
```

**Lưu ý lệch docs cũ:**

- `ARCHITECTURE.md` / README đề cập `member` entity, `@guards/ape-sso-auth`, `tenantId` — **không còn trong code hiện tại**.
- `PrimaryBaseEntity` **không có** `tenantId`.
- Không có `src/modules/@guards` và `src/modules/@providers`.

---

## 3. Luồng bootstrap & routing

### 3.1 AppModule imports

```
databases (Primary TypeORM)
+ JwtModule (global)
+ ScheduleModule
+ SharedCacheModule (global)
+ I18nModule (fallback: vi, header x-lang / query lang)
+ PassportModule
+ ClientModule
+ PublicsModule
(+ ShareModule được load nếu được export qua modules — hiện modules/index chỉ export client + publics)
```

> **Kiểm tra khi build:** `ShareModule` nằm ở `modules/@share` nhưng `modules/index.ts` chỉ `export * from "./client"` và `"./publics"`. Nếu Redis/Mail chưa inject được, cần import `ShareModule` vào `AppModule` hoặc re-export từ `modules/index.ts`.

### 3.2 URL pattern

```
/api/{modulePrefix}/{controllerPrefix}/{methodPath}
```

| Module | Prefix | Ví dụ khi có feature |
|--------|--------|----------------------|
| ClientModule | `client` | `GET /api/client/auth/me` |
| PublicsModule | `publics` | `GET /api/publics/health` |
| ShareModule | `share` | `GET /api/share/redis/health` (nếu mount controller) |

Global prefix: `api` (`GLOBAL_PREFIX.API`).  
Swagger: `/swagger`, JSON: `/swagger-json`.

### 3.3 Cross-cutting đã gắn sẵn (không cần lặp lại)

| Thành phần | Nơi đăng ký | Việc của feature |
|------------|-------------|------------------|
| ValidatePipe | `main.ts` global | Viết DTO + class-validator |
| HttpExceptionFilter + TypeOrmFilter + I18nValidation | `main.ts` | Throw `BusinessException` / Nest HTTP exceptions |
| ClassSerializerInterceptor + ResolvePromises | `main.ts` | Dùng `@Exclude()` trên entity nếu cần |
| LoggingInterceptor (Telegram perf) | `main.ts` | Không cần cấu hình thêm |
| ContextMiddleware + LoggerMiddleware | `AppModule.configure` | Đọc/ghi qua `RequestContext` |
| typeorm-transactional | `setupTransactionContext()` + DB helper | Dùng `@DefTransaction()` khi cần |

---

## 4. Domain layer — quy ước & hiện trạng

### 4.1 Inheritance

```
RepositoryWrapper (kit)
  └── BaseRepository          # save, saves, findOrCreate, findPagination
       └── BaseRepoPostgreSql # queryPagination, pageQueryMaxTotal, queryOne, queryOneOrFail
            └── PrimaryRepo   # dùng cho mọi repo primary DB
                 └── XxxRepo  # @DefEntityRepository(XxxEntity)
```

```
PrimaryBaseEntity
  id (uuid PK)
  createdDate, updatedDate
  createdBy, updatedBy
  version (@Exclude, optimistic lock)
  └── XxxEntity @Entity('table_name')
```

### 4.2 Auto-scan

| Thành phần | Pattern scan |
|------------|--------------|
| Entities | `domains/primary/**/*.entity.{ts,js}` (trong `primary.database.ts`) |
| Repos | `domains/**/*.repo.{ts,js}` (trong `PrimaryRepoModule`) |

**Bắt buộc khi thêm entity mới:**

1. `src/domains/primary/{name}/{name}.entity.ts` — extends `PrimaryBaseEntity`
2. `src/domains/primary/{name}/{name}.repo.ts` — `@DefEntityRepository` + extends `PrimaryRepo`
3. Export trong `src/domains/primary/index.ts`
4. Feature module import `PrimaryRepoModule` (ClientModule đã import sẵn)

### 4.3 BaseRepository — method hữu ích

| Method | Dùng khi |
|--------|----------|
| `save` / `saves` | Tạo/cập nhật (reload mặc định) |
| `findOrCreate` | Upsert theo options |
| `findPagination` | List + total (TypeORM FindOptions) |
| `queryPagination` | List bằng raw SQL |
| `queryOne` / `queryOneOrFail` | Raw SQL 1 record |

Ưu tiên ORM/repo methods; raw SQL chỉ khi cần và đã review.

---

## 5. Module scopes — quy ước build feature

### 5.1 ClientModule (`/api/client/...`)

- **Đã có:** `lazyLoadClasses` cho `.controller` / `.service`, import `PrimaryRepoModule`
- **Đã có stub session:**
  - `memberSessionContext.memberId` / `.accessToken` / `.sessionData`
  - Key: `KEY_SESSION_CONTEXT.CLIENT_SESSION`
  - DTO: `ClientSessionDto { accessToken, refreshToken, member }`
- **Chưa có:** Guard JWT gắn session vào `RequestContext`, feature auth/profile/...

**Khi thêm feature authenticated:** đặt dưới `src/modules/client/{feature}/`:

```
client/{feature}/
  ├── {feature}.controller.ts   # @DefController('...')
  ├── {feature}.service.ts      # @Injectable + @InjectRepo
  └── dto/
      └── index.ts              # Create/Update DTOs + class-validator + ApiProperty
```

### 5.2 PublicsModule (`/api/publics/...`)

- Dùng cho endpoint **không cần login** (register, login public, webhook, health...).
- Cùng pattern `lazyLoadClasses`.
- Hiện `imports: []` — nếu cần DB, thêm `PrimaryRepoModule` vào `publics/index.ts`.

### 5.3 ShareModule (global infra)

| Service | Inject | Chức năng |
|---------|--------|-----------|
| `RedisService` | constructor | get/set/del/wrap + fallback memory |
| `MailService` | constructor | sendMail / enqueueMail |
| `UploadFileService` | constructor | upload S3 |

Không cần import ShareModule trong feature nếu Share đã `@Global()` và được AppModule load.

Controllers sẵn trong `@share/controller` nhưng **chưa đăng ký** vào `ShareModule.controllers` — nếu cần expose API Redis/Upload, mount chúng vào Share hoặc chuyển sang `publics/`.

---

## 6. Enums, constants, session — sẵn cho nghiệp vụ

### 6.1 NSMember (`src/common/enums/member.enum.ts`)

```typescript
NSMember.EStatus: INACTIVE | ACTIVE | LOCKED
NSMember.EAuthProviderType: EMAIL | APE | GOOGLE | FACEBOOK | APPLE
```

### 6.2 Headers / Session keys

```typescript
KEY_HEADER: AUTHORIZATION, LANG (x-lang), REFRESH_TOKEN (x-refresh-token)
KEY_SESSION_CONTEXT: CLIENT_SESSION, LANG_SESSION
```

### 6.3 Client DTO stubs (`modules/client/dto`)

Đã chuẩn bị sẵn shape cho auth/profile (chưa gắn API):

- `ClientSessionDto`, `JwtPayload`
- `UserInfoDto` + `PermissionMap` + `MenuItemDto` (RBAC/menu FE)
- `UpdateUserInfoReq`, `ChangePasswordReq`

Khi build auth: tái sử dụng/mở rộng các DTO này thay vì tạo song song.

### 6.4 i18n keys sẵn

- `member_auth.login.error.*` / `member_auth.register.error.*`
- `validation.*`, `enum.*`

Throw message dạng key i18n khi phù hợp (filter đã gắn `I18nService`).

---

## 7. Checklist tạo feature nghiệp vụ mới

```
[ ] 1. Entity     → domains/primary/{name}/{name}.entity.ts  (extends PrimaryBaseEntity)
[ ] 2. Repo       → domains/primary/{name}/{name}.repo.ts    (@DefEntityRepository, extends PrimaryRepo)
[ ] 3. Export     → domains/primary/index.ts
[ ] 4. Enum (nếu có) → common/enums/{name}.enum.ts + export index + i18n enum.json
[ ] 5. Chọn scope → client (auth) hoặc publics (public)
[ ] 6. DTO        → modules/{scope}/{feature}/dto/
[ ] 7. Service    → modules/{scope}/{feature}/{feature}.service.ts
                   - @InjectRepo(XxxRepo)
                   - BusinessException cho lỗi nghiệp vụ
                   - @DefTransaction() nếu multi-write
[ ] 8. Controller → modules/{scope}/{feature}/{feature}.controller.ts
                   - @DefController / @DefGet|Post|Put|Patch|Delete
                   - Guard + @ApiBearerAuth khi cần auth
[ ] 9. (Nếu auth mới) Guard gắn JWT → RequestContext.setAttribute(CLIENT_SESSION, ...)
[ ] 10. Kiểm tra Swagger → /swagger
```

**Không làm:**

- Đăng ký tay controller/service vào mảng module khi đã dùng `lazyLoadClasses`
- `new` repository / `getRepository` trực tiếp
- SQL thô trong service trừ khi thật sự cần
- Sửa `main.ts` / phá cấu trúc folder convention
- Interface thay class cho request body DTO

---

## 8. Pattern code chuẩn (copy khi generate)

### Entity

```typescript
// domains/primary/product/product.entity.ts
import { Entity, Column } from 'typeorm';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PrimaryBaseEntity } from '~/domains/primary/primary-base.entity';

@Entity('product')
export class ProductEntity extends PrimaryBaseEntity {
  @ApiProperty()
  @Column({ type: 'varchar', length: 255 })
  name: string;

  @ApiPropertyOptional()
  @Column({ type: 'varchar', length: 50, default: 'ACTIVE' })
  status: string;
}
```

### Repo

```typescript
// domains/primary/product/product.repo.ts
import { DefEntityRepository } from 'ape-nestjs-typeorm3-kit';
import { PrimaryRepo } from '../primary-base.repo';
import { ProductEntity } from './product.entity';

@DefEntityRepository(ProductEntity)
export class ProductRepo extends PrimaryRepo<ProductEntity> {}
```

### Service

```typescript
@Injectable()
export class ProductService {
  constructor(@InjectRepo(ProductRepo) private productRepo: ProductRepo) {}

  async findById(id: string) {
    const row = await this.productRepo.findOne({ where: { id } });
    if (!row) throw new BusinessException('product.not_found');
    return row;
  }
}
```

### Controller

```typescript
@DefController('products')
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  @DefGet(':id', { summary: 'Chi tiết sản phẩm' })
  findById(@Param('id') id: string) {
    return this.productService.findById(id);
  }
}
```

### Transaction

```typescript
import { DefTransaction } from 'ape-nestjs-typeorm3-kit';

@DefTransaction()
async createWithItems(dto: CreateDto) { /* multi-repo writes */ }
```

---

## 9. Gaps cần build trước / cùng lúc nghiệp vụ

| Gap | Gợi ý vị trí | Ghi chú |
|-----|--------------|---------|
| Member entity + auth provider | `domains/primary/member/`, `member-auth-provider/` | Enum + i18n đã sẵn |
| Client JWT Auth Guard | `modules/client/@guards/` | Set `KEY_SESSION_CONTEXT.CLIENT_SESSION` |
| Login / Register / Refresh | `modules/publics/auth` hoặc `client/auth` | Locale `member_auth` sẵn |
| Mount Share controllers (optional) | `ShareModule.controllers` hoặc `publics` | Hiện orphan |
| Đảm bảo ShareModule trong AppModule | `modules/index.ts` hoặc `app.module` | Cần verify inject Redis/Mail |
| APE SSO (nếu cần) | `@guards` + Passport strategy | Env APE_* có trong README template, code chưa có |

---

## 10. Import map nhanh

| Cần | Import |
|-----|--------|
| Config env | `~/@config/env` → `configEnv()` |
| Request context | `~/@core/context` → `RequestContext` |
| Business error | `~/@systems/exceptions` → `BusinessException` |
| Pagination DTO | `~/@systems/utils` → `PageRequest`, `PageResponse` |
| Domain | `~/domains/primary` |
| Primary repos module | `~/domains/primary/primary-repo.module` |
| Redis / Mail / S3 | inject service từ `~/modules/@share/services/...` |
| HTTP ngoài | `~/common/connectors` |
| Helpers | `~/common/helpers` |
| Constants | `~/common/constants` |
| Enums | `~/common/enums` |
| Member session | `~/modules/client/client-session.context` → `memberSessionContext` |
| Kit decorators | `ape-nestjs-typeorm3-kit` |

---

## 11. Quan hệ tài liệu

| File | Vai trò |
|------|---------|
| **STRUCTURE.md** (file này) | As-is structure + playbook build nghiệp vụ cho Cursor |
| `ARCHITECTURE.md` | Hướng dẫn pattern (một số phần **lỗi thời** so với code) |
| `README.md` | Hạ tầng share services, connectors, env |
| `.cursor/rules/nestjs.mdc` | Rules NestJS bắt buộc khi generate code |
| `.cursor/rules/architecture.mdc` | Rules kit Def* / folder convention |
| `.agents/skills/` | Skills backend khi làm logic NestJS/Node |

**Khi conflict:** ưu tiên **code thực tế** + file **STRUCTURE.md** này hơn ARCHITECTURE/README cũ.

---

## 12. Gợi ý thứ tự build nghiệp vụ (cho agent)

1. Xác nhận ShareModule được load trong AppModule.
2. Tạo domain Member (+ AuthProvider nếu multi-login) theo checklist §7.
3. Implement auth public (register/login/refresh) + JWT guard gắn `ClientSessionDto`.
4. Implement `client` APIs dùng `memberSessionContext`.
5. Thêm feature domain khác theo cùng pattern (entity → repo → service → controller).
6. Bổ sung i18n keys + enum namespace theo feature.
)
