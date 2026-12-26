// 仅供本地核对归档，不读取或打印场景原文。
const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');
const db = new DatabaseSync(path.join(__dirname, 'emotion_dict.db'), { readOnly: true });
try {
  const { count } = db.prepare('SELECT COUNT(*) AS count FROM emotion_entries').get();
  console.log('原始数据库条数', count, '展示版条数', require('./src/entries.json').length);
} finally {
  db.close();
}
