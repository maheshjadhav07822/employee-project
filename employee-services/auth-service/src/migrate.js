const bcrypt = require('bcryptjs');
const { mysql, dbConfig, required } = require('./base');

(async () => {
  const db = await mysql.createConnection(dbConfig());
  await db.query(`CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(100) NOT NULL)`);
  const hash = await bcrypt.hash(required('ADMIN_PASSWORD'), 12);
  await db.execute('INSERT IGNORE INTO users (username, password_hash) VALUES (?, ?)', ['admin', hash]);
  await db.end();
})().catch((e) => { console.error(e.message); process.exit(1); });
