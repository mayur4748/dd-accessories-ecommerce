'use strict';

const env = require('../../config/env');
const asyncHandler = require('../../utils/asyncHandler');
const { ok, created } = require('../../utils/response');
const service = require('./auth.service');

const REFRESH_COOKIE = 'dd_refresh';

function reqMeta(req) {
  return { userAgent: req.headers['user-agent'] || '', ip: req.ip };
}

function setRefreshCookie(res, token) {
  res.cookie(REFRESH_COOKIE, token, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? 'none' : 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

const register = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await service.register(req.body, reqMeta(req));
  setRefreshCookie(res, refreshToken);
  return created(res, { user, accessToken });
});

const login = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await service.login(req.body, reqMeta(req));
  setRefreshCookie(res, refreshToken);
  return ok(res, { user, accessToken });
});

const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies[REFRESH_COOKIE] || req.body.refreshToken;
  const { user, accessToken, refreshToken } = await service.refresh(token, reqMeta(req));
  setRefreshCookie(res, refreshToken);
  return ok(res, { user, accessToken });
});

const logout = asyncHandler(async (req, res) => {
  const token = req.cookies[REFRESH_COOKIE] || req.body.refreshToken;
  await service.logout(token);
  res.clearCookie(REFRESH_COOKIE, { path: '/' });
  return ok(res, { message: 'Logged out' });
});

const me = asyncHandler(async (req, res) => ok(res, { user: req.user }));

module.exports = { register, login, refresh, logout, me };
