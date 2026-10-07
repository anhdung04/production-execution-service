export namespace NSPermissionConfig {
  export const PERMISSION_CODES = {
    // Sản Xuất & Vận Hành (Production)
    PRODUCTION: {
      VIEW: 'production:read',
      MANAGE: 'production:manage',
    },

    // Quản Lý Vật Tư & Cấp Phát (Material)
    MATERIAL: {
      VIEW: 'material:read',
      MANAGE: 'material:manage',
      APPROVE: 'material:approve',
    },

    // Công Thức & Quy Trình BOM (Recipe & Routing)
    RECIPE: {
      VIEW: 'recipe:read',
      MANAGE: 'recipe:manage',
      APPROVE: 'recipe:approve',
    },

    // Quản Lý Chất Lượng QA/QC (Quality)
    QUALITY: {
      VIEW: 'quality:read',
      MANAGE: 'quality:manage',
      APPROVE: 'quality:approve',
    },

    // Cơ Cấu Tổ Chức Nhà Máy ISA-95 (Organization)
    ORGANIZATION: {
      VIEW: 'organization:read',
      MANAGE: 'organization:manage',
    },

    // Kế Hoạch & Lịch Biểu Sản Xuất (Schedule)
    SCHEDULE: {
      VIEW: 'schedule:read',
      MANAGE: 'schedule:manage',
    },

    // Truy Xuất Nguồn Gốc (Traceability)
    TRACEABILITY: {
      VIEW: 'traceability:read',
    },

    // Quy Trình Phê Duyệt (Approvals)
    APPROVAL: {
      VIEW: 'approval:read',
      DECIDE: 'approval:decide',
    },

    // Kiểm Toán & Nhật Ký (Audit Logs)
    AUDIT: {
      VIEW: 'audit:read',
    },

    // Đồng Bộ & Tích Hợp (Outbox & Integration)
    OUTBOX: {
      VIEW: 'outbox:read',
      MANAGE: 'outbox:manage',
    },

    // Mô Phỏng Tầng Xưởng (Shop Floor Mock SCADA)
    MOCK_SCADA: {
      MANAGE: 'mock-scada:manage',
    },
  } as const;
}

export const PERMISSION_CODES = NSPermissionConfig.PERMISSION_CODES;

type Values<T> = T[keyof T];
type DeepValues<T> = Values<{ [K in keyof T]: Values<T[K]> }>;
export type PermissionCode = DeepValues<typeof PERMISSION_CODES>;
export type ParentRoleCode = keyof typeof PERMISSION_CODES;
