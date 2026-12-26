const { mysql, dbConfig } = require('./base');

(async () => {
  const db = await mysql.createConnection(dbConfig());
  await db.query(`CREATE TABLE IF NOT EXISTS employees (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    department VARCHAR(100) NOT NULL,
    salary DECIMAL(10,2) NOT NULL)`);
  await db.end();
})().catch((e) => { console.error(e.message); process.exit(1); });
