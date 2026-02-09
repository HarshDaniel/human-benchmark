function adminGuard(req, res, next) {
  const user = req.user;
  if (user && (user.isAdmin === 1 || user.isAdmin === true || user.isAdmin === '1')) {
    return next();
  }
  return res.status(403).json({ message: 'Admin access required' });
}

module.exports = adminGuard;
