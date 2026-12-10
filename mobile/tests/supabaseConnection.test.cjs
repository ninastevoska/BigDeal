const assert = require('node:assert/strict');
const { createClient } = require('@supabase/supabase-js');

async function main() {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  assert.ok(url, 'Supabase URL is missing.');
  assert.ok(key, 'Supabase publishable key is missing.');

  assert.ok(
    key.startsWith('sb_publishable_'),
    'Expected a publishable key.'
  );

  const supabase = createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });

  console.log('Testing Supabase connection...');

  const { data, error } = await supabase
    .from('categories')
    .select('id, name, slug, is_active')
    .order('sort_order');

  assert.ok(!error, error?.message);
  assert.ok(Array.isArray(data));
  assert.ok(data.length >= 8, 'Expected at least 8 categories.');

  assert.ok(
    data.every(category => category.is_active),
    'Inactive categories should not be publicly visible.'
  );

  console.table(data);

  console.log('PASS: Supabase connection.');
  console.log('PASS: Categories are accessible.');
  console.log('PASS: All returned categories are active.');
  console.log('All connection checks passed.');
}

main().catch(error => {
  console.error('FAIL:', error.message);
  process.exitCode = 1;
});