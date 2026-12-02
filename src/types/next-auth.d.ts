import "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface User {
    role: "ADMIN";
  }

  interface Session {
    user: {
      id: string;
      role: "ADMIN";
      /** signed in with password AND authenticator code */
      twoStep?: boolean;
      /** when this session was signed in (ms), compared with the account's sessionsValidAfter */
      signedInAt?: number;
      name?: string | null;
      email?: string | null;
      image?: string | null;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: "ADMIN";
    twoStep?: boolean;
    signedInAt?: number;
  }
}
