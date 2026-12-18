// Metro transforma os arquivos da lib com o mesmo preset do app (apps/mobile/.babelrc.js).
module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
  };
};
