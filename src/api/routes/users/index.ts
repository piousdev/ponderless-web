import { Hono } from "hono";
import { usersRoutes } from "./me";

const usersRouter = new Hono();

// Mount all /me routes under /api/users/me
usersRouter.route("/me", usersRoutes);

export { usersRouter };
