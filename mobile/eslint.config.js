// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', '.expo/*', 'src/data/supabase/database.types.ts'],
  },
  {
    rules: {
      // Pravilo React Compilerja: obstoječi zasloni nastavljajo stanje v useEffect.
      // Zaenkrat ga prikažemo kot opozorilo in ga postopoma odpravimo.
      'react-hooks/set-state-in-effect': 'warn',
    },
  },
]);