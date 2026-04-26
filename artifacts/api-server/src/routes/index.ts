import { Router, type IRouter } from "express";
import healthRouter from "./health";
import reportsRouter from "./reports";
import intelRouter from "./intel";
import usersRouter from "./users";
import statsRouter from "./stats";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/reports", reportsRouter);
router.use("/intel", intelRouter);
router.use("/users", usersRouter);
router.use("/stats", statsRouter);

export default router;
