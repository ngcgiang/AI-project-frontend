// Module augmentation: thêm accessToken của API Gateway vào Session/JWT của Auth.js
import { DefaultSession } from "next-auth";
// Import để TypeScript nhận augmentation cho module next-auth/jwt bên dưới
import "next-auth/jwt";

declare module "next-auth" {
  interface Session {
    /** Access token của API Gateway — api-client gắn vào header Authorization */
    accessToken?: string;
    user: DefaultSession["user"];
  }

  interface User {
    /** Token gateway trả về lúc login, được callback jwt giữ lại */
    accessToken?: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    accessToken?: string;
  }
}
