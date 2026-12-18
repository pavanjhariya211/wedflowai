// Points the generated android/app/build.gradle release build at android/app/release.keystore.
// Passwords come from environment variables at build time and are never written to disk.
import { readFileSync, writeFileSync } from 'node:fs';
const file = process.argv[2];
let gradle = readFileSync(file, 'utf8');
const release = `
        release {
            storeFile file('release.keystore')
            storePassword System.getenv('KEYSTORE_PASSWORD')
            keyAlias System.getenv('KEY_ALIAS')
            keyPassword System.getenv('KEY_PASSWORD')
        }`;
if (!/signingConfigs\s*\{/.test(gradle)) throw new Error('No signingConfigs block found');
gradle = gradle.replace(/signingConfigs\s*\{/, (m) => m + release);
// Inside buildTypes.release the template uses the debug key; switch it to the release key.
const parts = gradle.split(/(buildTypes\s*\{)/);
if (parts.length < 3) throw new Error('No buildTypes block found');
parts[2] = parts[2].replace(/(release\s*\{[\s\S]*?)signingConfig signingConfigs\.debug/, '$1signingConfig signingConfigs.release');
gradle = parts.join('');
if (!gradle.includes('signingConfig signingConfigs.release')) throw new Error('Could not switch release signing');
writeFileSync(file, gradle);
