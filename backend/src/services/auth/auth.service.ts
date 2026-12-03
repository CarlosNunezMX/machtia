import { AuthModels } from "@dto/auth.model";
import { PasswordMissmatchError } from "@errors/auth/passwordMissmatch";
import { UserExistsError } from "@errors/auth/userExists";
import ForbiddenError from "@errors/Forbidden";
import { IUserRepo } from "@infrastructure/user/IUserRepo";
import { User } from "@models/user";
import { JwtService, SignedToken } from "./jwt.service";

export class AuthService {
  constructor(private readonly userRepo: IUserRepo, private readonly jwtService: JwtService) {}

  async login({ email, password }: AuthModels["signIn"]): Promise<SignedToken> {
    const user = await this.userRepo.getByEmail(email);
    const isPasswordValid = await Bun.password.verify(password, user.password);
    if (!isPasswordValid) throw new PasswordMissmatchError();
    return this.jwtService.session(user);
  }

  async signUp(_body: unknown): Promise<never> {
    throw new ForbiddenError("Public registration is disabled. Only admins can create users.");
  }

  async adminCreateUser(admin: User, body: { email: string; name: string; password: string; type?: User["type"]; organizationId?: string }): Promise<User> {
    if (admin.type !== "Admin") throw new ForbiddenError("Only admins can create users");
    const existing = await this.userRepo.get({ email: body.email });
    if (existing.length > 0) throw new UserExistsError();
    const user = new User(crypto.randomUUID(), body.email, body.name, await Bun.password.hash(body.password), body.type ?? "Student", body.organizationId);
    const created = await this.userRepo.create(user);
    return new User(created.uuid, created.email, created.name, "", created.type, created.organizationId);
  }
}
