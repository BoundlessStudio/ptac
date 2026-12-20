import globals from 'globals'

// Runtime-only checks. A missing binding inside a rarely opened menu can
// otherwise survive bundling until the first player visits that screen.
export default [{
 files:['src/**/*.js'],
 languageOptions:{globals:{...globals.browser,__PLATES__:'readonly',__HOSTED__:'readonly',__ART_VERSIONS__:'readonly',__MODEL_AUDIT__:'readonly',__MOTION_VERSIONS__:'readonly'}},
 rules:Object.fromEntries([
  'no-undef','no-dupe-keys','no-dupe-args','no-dupe-class-members','no-dupe-else-if',
  'no-unreachable','no-func-assign','no-import-assign','no-self-assign',
  'no-shadow-restricted-names','no-const-assign','no-unsafe-optional-chaining',
  'no-invalid-regexp','no-unsafe-finally','valid-typeof','getter-return'
 ].map(name=>[name,'error']))
}]
