import { redis } from "../lib/redis.js";
import { verifyToken } from "../lib/jwt.js"; // assume ye function JWT verify karta hai
import { errorSuccess } from "../config/ErrorSuccess.js";

export const authMiddleware = async (req, res, next) => {
  try {
    // 1️⃣ Get token from cookie
    const token = req.cookies.token;
    if (!token) {
      return errorSuccess(res, 401, "Please login again to use this resource.");
    }

    // 2️⃣ Verify JWT token
    let decoded;
    try {
      decoded = verifyToken(token); // decoded = { userId: '...' }
    } catch (jwtError) {
      return errorSuccess(res, 401, "Invalid or expired token.");
    }

    const userId = decoded.userId;

    // 3️⃣ Check if token exists in Redis set (multi-device support)
    const tokenExists = await redis.sismember(`user:${userId}:tokens`, token);
    if (!tokenExists) {
      return errorSuccess(res, 401, "Token no longer valid. Please login again.");
    }

    // 4️⃣ Attach userId and token to request for downstream routes
    req.userId = userId;
    req.token = token;

    next();
  } catch (error) {
    console.log("AUTH MIDDLEWARE ERROR:", error.message);
    return errorSuccess(res, 500, "Something went wrong in authentication.");
  }
};
