const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET || '';
  if (secret.length < 32 || secret === 'change_this_to_a_long_random_string') {
    throw new Error('JWT_SECRET must be configured with at least 32 characters');
  }
  return secret;
};

module.exports = getJwtSecret;
