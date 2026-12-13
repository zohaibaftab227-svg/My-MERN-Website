module.exports = (decoded, user) => {
  const tokenVersion = user.tokenVersion || 0;
  return decoded.tokenVersion === undefined ? tokenVersion === 0 : decoded.tokenVersion === tokenVersion;
};
