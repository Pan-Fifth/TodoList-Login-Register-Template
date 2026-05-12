import "dotenv/config";
import cors from "cors";
import express from "express";
import authRoutes from "./routes/auth.route.js";
import todoRoutes from "./routes/todos.route.js";
import errorHandler from "./middlewares/errorHandler.js";
import cookieParser from 'cookie-parser'

const app = express();
//if want to test IP
app.set("trust proxy", true);
app.use(cors({
    origin: "http://localhost:5173",
    credentials: true,
}));

app.use(express.json());
app.use(cookieParser())

app.use("/auth", authRoutes);
app.use("/todos", todoRoutes);

app.use(errorHandler)

export default app;
