import * as service from "../services/authService.js";

export const register = async (req, res, next) => {
  try {
    const result = await service.register(req.body);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
};

//modify
export const login = async (req, res, next) => {
  try {
    const body = req.body
    const ipAddress = req.ip
    const userAgent = req.headers["user-agent"] || ""
    const result = await service.login({ body, ipAddress, userAgent });

    res.cookie("refreshToken", result.refreshToken, {
      httpOnly: true, /// cannot log on frontend 
      secure: false,
    })

    res.status(200).json({ token: result.accessToken, user: result.user });
  } catch (err) {
    next(err);
  }
};

//add
export const refreshToken = async (req, res, next) => {
  try {
    const refreshToken = req.cookies.refreshToken
    const ipAddress = req.ip
    const userAgent = req.headers["user-agent"] || ""
    const result = await service.refreshToken(refreshToken, ipAddress, userAgent);
    res.cookie("refreshToken", result.refreshToken, {
      httpOnly: true, /// cannot log on frontend 
      secure: false,
    })
    res.status(200).json({ newToken: result.accessToken });
  } catch (err) {
    next(err);
  }
};

//add
export const logout = async (req, res, next) => {
  try {
    const refreshToken = req.cookies.refreshToken
    await service.logout(refreshToken);
    res.status(200).json({ message: "Logged out successfully" });
  } catch (err) {
    next(err);
  }
};
