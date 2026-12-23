declare module "better-sqlite3" {
  interface Database {
    pragma(source: string): unknown;
    close(): void;
  }

  interface DatabaseConstructor {
    new (
      filename: string,
      options?: { fileMustExist?: boolean; timeout?: number }
    ): Database;
  }

  const Database: DatabaseConstructor;
  export default Database;
}
