// src/app.js

// Import external modules
import cookieParser from "cookie-parser";
import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";

// Import route modules
import adminRoutes from "./features/admin/admin.routes.js";
import adminCowPujaRoutes from "./features/cow-puja/puja.routes.js";
import emailRoutes from "./features/email/email.routes.js";
import userAdminRoutes from "./features/user/user.routes.js";
import cowRoutes from "./routes/cowRoutes.js";
// import donationRoutes from "./routes/donationRoutes.js";
// import paymentRoutes from "./routes/paymentRoutes.js";

// Load environment variables
dotenv.config();

const app = express();
const API_VERSION = process.env.API_VERSION || "1";

// Configure CORS
const allowedOrigins = process.env.CLIENT_URL.split(",").map((url) =>
  url.trim(),
);
app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin) return callback(null, true);
      if (allowedOrigins.indexOf(origin) !== -1) {
        return callback(null, true);
      } else {
        return callback(new Error("Not allowed by CORS"), false);
      }
    },
    credentials: true,
  }),
);

app.set("trust proxy", 1);

// Middleware setup
app.use(helmet());
app.use(morgan("combined"));
app.use(
  express.json({
    verify: (req, res, buf) => {
      req.rawBody = buf.toString();
    },
  }),
);
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());

// Admin-related routes
app.use(adminRoutes(API_VERSION));
app.use(userAdminRoutes(API_VERSION));

// Other feature routes
app.use(`/api/v${API_VERSION}/cows`, cowRoutes);
app.use(`/api/v${API_VERSION}/email`, emailRoutes);
app.use(`/api/v${API_VERSION}/admin/cow-puja`, adminCowPujaRoutes);
// app.use(`/api/v${API_VERSION}/donations`, donationRoutes);
// app.use(`/api/v${API_VERSION}/payments`, paymentRoutes);

// Health check
app.get("/", (req, res) => {
  res.send("Welcome to the Authentication API");
});

export default app;
