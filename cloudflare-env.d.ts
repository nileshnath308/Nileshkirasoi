declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    CAFE_OWNER_EMAIL?: string;
    CAFE_UPI_ID?: string;
    KITCHEN_ORIGIN?: string;
    BUCKET?: R2Bucket;
  }
}
