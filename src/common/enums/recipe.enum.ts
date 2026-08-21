export namespace NSRecipe {
  export enum EStatus {
    DRAFT = "DRAFT",
    APPROVED = "APPROVED",
    ACTIVE = "ACTIVE",
    OBSOLETE = "OBSOLETE",
  }

  export enum EMaterialLineType {
    ING = "ING",
  }

  export enum EResourceType {
    MACHINE = "MACHINE",
    LABOR = "LABOR",
    TOOL = "TOOL",
    UTILITY = "UTILITY",
  }

  export enum EOutputType {
    PRIMARY = "PRIMARY",
    BY_PRODUCT = "BY_PRODUCT",
  }
}
