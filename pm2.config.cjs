const { getConfig } = require('alemonjs/common');

const config = getConfig();
try {
  module.exports = { ...config.value.pm2 };
} finally {
  config.dispose();
}
