import { errorSuccess } from "../config/ErrorSuccess.js";
import { generateToken } from "../lib/jwt.js";
import { comparePasswords, hashPassword } from "../lib/passwordHashing.js";
import { redis } from "../lib/redis.js";
import { sendEmail } from "../lib/sendEmail.js";
import { uploadOnCloudinary } from "../middlewares/cloudinary.js";
import { UserModel } from "../Models/UserModel.js";

/* ================== REGISTER ================== */
export const signup = async (req, res) => {
  try {
    const { name, username, email, password } = req.body;
    const profilePic = req.file;

    if (!name || !username || !email || !password) {
      return errorSuccess(res, 400, "All fields are required");
    }

    if (!profilePic) {
      return errorSuccess(res, 400, "Profile picture is required");
    }

    const existingUser = await UserModel.findOne({ email });
    if (existingUser) {
      return errorSuccess(res, 409, "User already exists");
    }

    const cloudinaryURL = await uploadOnCloudinary(profilePic.path);
    const hashedPassword = await hashPassword(password);

    const verificationCode = Math.floor(Math.random() * 900000 + 100000);

    // First try sending email agar fail hui to catch krke function return ho jaayega.
    try {
      await sendEmail({ name, email, verificationCode });
    } catch (err) {
      return errorSuccess(res, 500, "Failed to send verification email. Please try again after 1 minute.");
    }

    // Agar email successful ho gaya tab hi user create karo
    const user = await UserModel.create({
      name,
      username,
      email,
      password: hashedPassword,
      profilePic: cloudinaryURL,
      isVerified: false,
    });

    // Store verification code in Redis
    await redis.set( `verify-email:${email}`, verificationCode.toString(), { EX: 300 } ); // 5 minutes

    const safeUser = user.toObject();
    delete safeUser.password;

    return errorSuccess(
      res,
      201,
      "Signup successful. Please verify email.",
      safeUser
    );
  } catch (error) {
    console.log("SIGN UP ERROR:", error.message);
    return errorSuccess(res, 500, "Internal Server Error");
  }
};


/* ================== VERIFY EMAIL (SIGNUP) ================== */
export const verifyEmail = async (req, res) => {
  try {
    const { email, verificationCode } = req.body;

    const codeFromRedis = await redis.get(`verify-email:${email}`);
    if (!codeFromRedis) {
      return errorSuccess(res, 404, "Verification code expired");
    }

    if (verificationCode.toString() !== codeFromRedis) {
      return errorSuccess(res, 401, "Invalid verification code");
    }

    const user = await UserModel.findOne({ email });

    user.isVerified = true;
    await user.save();

    await redis.del(`verify-email:${email}`);

    const token = generateToken(user._id);

    const redisKey = `user:${user._id}:tokens`;
    await redis.sadd(redisKey, token);
    await redis.expire(redisKey, 7 * 24 * 60 * 60);

    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "Strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    const safeUser = user.toObject();
    delete safeUser.password;

    return errorSuccess(res, 200, "Email verified & logged in", {
      token,
      user: safeUser,
    });
  } catch (error) {
    console.log("VERIFY EMAIL ERROR:", error.message);
    return errorSuccess(res, 500, "Internal Server Error");
  }
};

/* ================== LOGIN (STEP 1) ================== */
export const login = async (req, res) => {
  try {
    const { emailOrUsername, password } = req.body;

    const user = await UserModel.findOne({
      $or: [{ email: emailOrUsername }, { username: emailOrUsername }],
    });

    if (!user) {
      return errorSuccess(res, 404, "User not found");
    }

    if (!user.isVerified) {
      return errorSuccess(res, 401, "Please verify email first");
    }

    const isMatch = await comparePasswords(password, user.password);
    if (!isMatch) {
      return errorSuccess(res, 401, "Incorrect password");
    }

    const verificationCode = Math.floor(Math.random() * 900000 + 100000);

    await redis.set(
      `login-verify:${user.email}`,
      verificationCode.toString(),
      { EX: 300 }
    );

    await sendEmail({
      name: user.name,
      email: user.email,
      verificationCode,
    });

    return errorSuccess(res, 200, "Login code sent to email");
  } catch (error) {
    console.log("LOGIN ERROR:", error.message);
    return errorSuccess(res, 500, "Internal Server Error");
  }
};

/* ================== VERIFY LOGIN CODE ================== */
export const verifyLoginCode = async (req, res) => {
  try {
    const { email, verificationCode } = req.body;

    const codeFromRedis = await redis.get(`login-verify:${email}`);
    if (!codeFromRedis) {
      return errorSuccess(res, 404, "Verification code expired");
    }

    if (verificationCode.toString() !== codeFromRedis) {
      return errorSuccess(res, 401, "Invalid verification code");
    }

    const user = await UserModel.findOne({ email });
    if (!user) {
      return errorSuccess(res, 404, "User not found");
    }

    await redis.del(`login-verify:${email}`);

    const token = generateToken(user._id);

    const redisKey = `user:${user._id}:tokens`;
    await redis.sadd(redisKey, token);
    await redis.expire(redisKey, 7 * 24 * 60 * 60);

    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "Strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    const safeUser = user.toObject();
    delete safeUser.password;

    return errorSuccess(res, 200, "Login successful", {
      token,
      user: safeUser,
    });
  } catch (error) {
    console.log("VERIFY LOGIN ERROR:", error.message);
    return errorSuccess(res, 500, "Internal Server Error");
  }
};


/* ================== LOGOUT (SINGLE DEVICE) ================== */
export const logout = async (req, res) => {
  try {
    const token = req.cookies.token;
    const userId = req.userId;

    if (!token) {
      return errorSuccess(res, 400, "Token not found");
    }

    await redis.srem(`user:${userId}:tokens`, token);
    res.clearCookie("token");

    return errorSuccess(res, 200, "Logged out successfully");
  } catch (error) {
    console.log("LOGOUT ERROR:", error.message);
    return errorSuccess(res, 500, "Internal Server Error");
  }
};



/* ================== LOGOUT FROM ALL DEVICES ================== */
export const logoutFromAllDevices = async (req, res) => {
  try {
    const userId = req.userId;

    await redis.del(`user:${userId}:tokens`);
    res.clearCookie("token");

    return errorSuccess(
      res,
      200,
      "Logged out from all devices successfully"
    );
  } catch (error) {
    console.log("LOGOUT ALL ERROR:", error.message);
    return errorSuccess(res, 500, "Internal Server Error");
  }
};


/* ================== ME ================== */
export const me = async (req, res) => {
  try {
    const userId = req.userId;

    const user = await UserModel.findById(userId).select("-password");
    if (!user) {
      return errorSuccess(res, 404, "User not found");
    }

    return errorSuccess(res, 200, "User is logged in", user);
  } catch (error) {
    console.log("ME ERROR:", error.message);
    return errorSuccess(res, 500, "Internal Server Error");
  }
};










/* SADD → add token

SREM → remove token (logout single device)

DEL → remove all tokens (logout all devices)

SISMEMBER → check if token exists (middleware)

EXPIRE → auto-expire tokens */

