import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import mysql from "mysql2";
import { Sequelize } from "sequelize";

dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)) });

const env = process.env;
const options = {
  dialect: "mysql",
  dialectModule: mysql,
  timezone: "-03:00",
  logging: false,
  pool: { max: 4, min: 0, idle: 5000, acquire: 15000 },
  dialectOptions: {
    ssl: env.MYSQL_SSL === "true" ? { rejectUnauthorized: true } : undefined,
  },
};

const database = env.MYSQL_URL
  ? new Sequelize(env.MYSQL_URL, options)
  : new Sequelize(env.MYSQL_DATABASE, env.MYSQL_USER, env.MYSQL_PASSWORD, {
      ...options,
      host: env.MYSQL_HOST,
      port: env.MYSQL_PORT,
    });

export default database;
