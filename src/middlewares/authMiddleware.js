import jwt from 'jsonwebtoken';

export const verifyToken = (req, res, next) => {
  const token = req.headers['authorization'];

  if (!token) {
    return res.status(403).json({ retcode: 1, message: "A token is required for authentication" });
  }

  try {
    const bearer = token.split(' ')[1] || token; // Handle 'Bearer <token>' or just '<token>'
    const decoded = jwt.verify(bearer, process.env.JWT_SECRET || 'fallback_secret_key');
    req.user = decoded; // { id, user_id, email, etc }
  } catch (err) {
    return res.status(401).json({ retcode: 1, message: "Invalid Token" });
  }
  return next();
};

export const isAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ retcode: 1, message: "Require Admin Role!" });
  }
};

