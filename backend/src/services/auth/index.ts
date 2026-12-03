import { UserRepo } from "@infrastructure/user";
import { AuthService } from "./auth.service";
import { JwtService, JwtSettings } from "./jwt.service";

const preferences: JwtSettings = {
  expirations: { session: 60 * 60 * 24 * 7 },
  issuer: "com.machtia",
};

export const jwt = new JwtService(process.env["JWT_SECRET"] ?? "dev-secret-change-me", preferences);
export const authService = new AuthService(UserRepo, jwt);
