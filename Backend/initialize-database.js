import database from './config/database.js';
import './models/Estoque.js';
import './models/ItemCardapio.js';
import './models/Pedidos.js';

try {
  await database.sync();
} finally {
  await database.close();
}
