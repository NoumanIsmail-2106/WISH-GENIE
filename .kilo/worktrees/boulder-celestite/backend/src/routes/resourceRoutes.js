import { Router } from "express";
import { protect, authorize, optionalAuth } from "../middleware/auth.js";
import * as resource from "../controllers/resourceController.js";
export const resourceRoutes = (Model, fields) => {
  const router = Router();
  router.get("/", optionalAuth, resource.list(Model, fields));
  router.get("/:id", optionalAuth, resource.getOne(Model));
  router.post("/", protect, authorize("admin"), resource.create(Model));
  router.patch("/:id", protect, authorize("admin"), resource.update(Model));
  router.delete("/:id", protect, authorize("admin"), resource.remove(Model));
  return router;
};
