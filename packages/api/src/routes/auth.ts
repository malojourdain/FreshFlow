import { Router } from "express";
import bcrypt from "bcryptjs";
import { prisma } from "../utils/prisma";
import { loginSchema, registerSchema } from "@freshflow/shared";
import { authenticate, generateToken, type AuthPayload } from "../middleware/auth";
import { AppError } from "../middleware/errorHandler";
import { slugify } from "@freshflow/shared";

export const authRouter = Router();

authRouter.post("/login", async (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);

    const user = await prisma.user.findUnique({
      where: { email },
      include: { organization: true },
    });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new AppError(401, "Invalid email or password");
    }

    const payload: AuthPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
      organizationId: user.organizationId,
    };

    const token = generateToken(payload);

    res.json({
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          organizationId: user.organizationId,
          organizationName: user.organization.name,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post("/register", async (req, res, next) => {
  try {
    const data = registerSchema.parse(req.body);

    const existingUser = await prisma.user.findUnique({
      where: { email: data.email },
    });
    if (existingUser) {
      throw new AppError(409, "Email already registered");
    }

    const passwordHash = await bcrypt.hash(data.password, 12);
    const slug = slugify(data.organizationName);

    const existingOrg = await prisma.organization.findUnique({
      where: { slug },
    });
    if (existingOrg) {
      throw new AppError(409, "Organization name already taken");
    }

    const result = await prisma.$transaction(async (tx) => {
      const org = await tx.organization.create({
        data: {
          name: data.organizationName,
          slug,
        },
      });

      const user = await tx.user.create({
        data: {
          email: data.email,
          name: data.name,
          passwordHash,
          role: "ORG_ADMIN",
          organizationId: org.id,
        },
      });

      return { org, user };
    });

    const payload: AuthPayload = {
      userId: result.user.id,
      email: result.user.email,
      role: result.user.role,
      organizationId: result.org.id,
    };

    const token = generateToken(payload);

    res.status(201).json({
      success: true,
      data: {
        token,
        user: {
          id: result.user.id,
          email: result.user.email,
          name: result.user.name,
          role: result.user.role,
          organizationId: result.org.id,
          organizationName: result.org.name,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post("/refresh", authenticate, async (req, res, next) => {
  try {
    const token = generateToken(req.user!);
    res.json({ success: true, data: { token } });
  } catch (err) {
    next(err);
  }
});

authRouter.get("/me", authenticate, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      include: { organization: true, storeAccess: { select: { id: true, name: true, code: true } } },
    });

    if (!user) throw new AppError(404, "User not found");

    res.json({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        organizationId: user.organizationId,
        organizationName: user.organization.name,
        storeAccess: user.storeAccess,
      },
    });
  } catch (err) {
    next(err);
  }
});
