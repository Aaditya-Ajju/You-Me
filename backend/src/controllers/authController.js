import asyncHandler from '../utils/asyncHandler.js';
import ApiResponse from '../utils/ApiResponse.js';
import { setTokenCookies, clearTokenCookies } from '../utils/tokenUtils.js';
import * as authService from '../services/authService.js';

export const register = asyncHandler(async (req, res) => {
  const { username, email, password, fullName } = req.body;

  const { user, accessToken, refreshToken } = await authService.registerUser({
    username,
    email,
    password,
    fullName,
  });

  setTokenCookies(res, accessToken, refreshToken);

  res.status(201).json(
    new ApiResponse(201, 'Registration successful', {
      user,
      accessToken,
    })
  );
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const { user, accessToken, refreshToken } = await authService.loginUser({
    email,
    password,
  });

  setTokenCookies(res, accessToken, refreshToken);

  res.status(200).json(
    new ApiResponse(200, 'Login successful', {
      user,
      accessToken,
    })
  );
});

export const logout = asyncHandler(async (req, res) => {
  await authService.logoutUser(req.user._id);
  clearTokenCookies(res);

  res.status(200).json(new ApiResponse(200, 'Logout successful'));
});

export const refreshToken = asyncHandler(async (req, res) => {
  const incomingRefreshToken = req.cookies?.refreshToken || req.body?.refreshToken;

  const { accessToken, refreshToken: newRefreshToken } =
    await authService.refreshAccessToken(incomingRefreshToken);

  setTokenCookies(res, accessToken, newRefreshToken);

  res.status(200).json(
    new ApiResponse(200, 'Token refreshed', { accessToken })
  );
});

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json(
    new ApiResponse(200, 'User profile', { user: req.user })
  );
});
