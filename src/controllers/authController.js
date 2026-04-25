import prisma from '../utils/prisma.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret_key';

export const register = async (req, res) => {
  const { email, password, username } = req.body;

  if (!email || !password || !username) {
    return res.status(400).json({ retcode: 1, message: "Email, password, and username are required." });
  }

  try {
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ email }, { username }]
      }
    });

    if (existingUser) {
      return res.status(409).json({ retcode: 1, message: "Email or username already exists." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await prisma.user.create({
      data: {
        email,
        username,
        password: hashedPassword
      }
    });

    res.status(201).json({
      retcode: 0,
      message: "User registered successfully",
      data: {
        user_id: newUser.user_id,
        email: newUser.email,
        username: newUser.username
      }
    });
  } catch (error) {
    res.status(500).json({ retcode: 1, message: error.message });
  }
};

export const login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ retcode: 1, message: "Email and password are required." });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user) {
      return res.status(401).json({ retcode: 1, message: "Invalid email or password." });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ retcode: 1, message: "Invalid email or password." });
    }

    const token = jwt.sign(
      { id: user.id, user_id: user.user_id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' } // Token berlaku 7 hari
    );

    res.json({
      retcode: 0,
      message: "Login successful",
      data: {
        token,
        user: {
          user_id: user.user_id,
          email: user.email,
          username: user.username,
          role: user.role
        }
      }
    });
  } catch (error) {
    res.status(500).json({ retcode: 1, message: error.message });
  }
};

export const getProfile = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { user_id: req.user.user_id },
      select: { user_id: true, email: true, username: true, role: true, created_at: true }
    });

    if (!user) {
      return res.status(404).json({ retcode: 1, message: "User not found." });
    }

    res.json({ retcode: 0, message: "success", data: user });
  } catch (error) {
    res.status(500).json({ retcode: 1, message: error.message });
  }
};
