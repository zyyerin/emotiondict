const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { parsed } = require('dotenv').config();
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'build');
const zip = path.join(root, 'emotiondict-edgeone.zip');

execFileSync(process.execPath, [require.resolve('react-scripts/scripts/build')], {
  cwd: root, stdio: 'inherit',
  env: { ...process.env, GENERATE_SOURCEMAP: 'false', BUILD_PATH: out }
});
const handler = 'cloud-functions/api/generate-emotion.js';
fs.mkdirSync(path.join(out, 'cloud-functions/api'), { recursive: true });
for (const file of [handler, 'edgeone.json']) {
  fs.copyFileSync(path.join(root, file), path.join(out, file));
}

const secrets = [parsed?.ZHIPU_API_KEY, process.env.ZHIPU_API_KEY].filter(Boolean);
const files = fs.readdirSync(out, { recursive: true, withFileTypes: true });
for (const file of files) {
  if (file.isDirectory()) continue;
  const full = path.join(file.parentPath, file.name);
  const relative = path.relative(out, full);
  if (!file.isFile() || /(^|\/)\.|\.(?:db|sqlite3?|map|pem|key|zip)$/i.test(relative) ||
      fs.statSync(full).size > 25_000_000) throw new Error('请检查部署文件 ' + relative);
  const content = fs.readFileSync(full);
  if (secrets.some(secret => content.includes(secret)) ||
      (relative !== handler && content.includes('ZHIPU_API_KEY'))) {
    throw new Error('发现疑似密钥，已中止打包。');
  }
}

// 每次新建压缩包，避免残留旧版本的哈希文件。
const staging = fs.mkdtempSync(path.join(root, '.edgeone-pack-'));
try {
  const archive = path.join(staging, 'site.zip');
  execFileSync('zip', ['-q', '-r', '-X', archive, '.'], { cwd: out });
  execFileSync('unzip', ['-tq', archive]);
  fs.renameSync(archive, zip);
  console.log('EdgeOne 部署包已验证：' + zip);
} finally {
  fs.rmSync(staging, { recursive: true, force: true });
}
