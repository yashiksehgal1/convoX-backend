import jwt from 'jsonwebtoken';

export const generateToken = (id) => {
    return jwt.sign({userId: id}, process.env.JWT_SECRET, {expiresIn: '7d'})
}


export const verifyToken = (token) => {
  try {
    // Agar token valid hai, decoded payload return karega
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    return decoded; // { userId: '...' , iat, exp }
  } catch (error) {
    // Agar token invalid ya expired hai → throw error
    throw new Error("Invalid or expired token");
  }
};