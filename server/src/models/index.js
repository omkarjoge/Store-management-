const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

if (!sequelize) {
  module.exports = {
    User: null,
    Store: null,
    Rating: null,
  };
  return;
}

const User = sequelize.define('User', {
  name: { type: DataTypes.STRING, allowNull: false },
  email: { type: DataTypes.STRING, allowNull: false, unique: true },
  address: { type: DataTypes.TEXT, allowNull: false },
  password: { type: DataTypes.STRING, allowNull: false },
  role: { type: DataTypes.ENUM('admin', 'user', 'store_owner'), allowNull: false, defaultValue: 'user' },
}, {
  timestamps: true,
});

const Store = sequelize.define('Store', {
  name: { type: DataTypes.STRING, allowNull: false },
  email: { type: DataTypes.STRING, allowNull: false, unique: true },
  address: { type: DataTypes.TEXT, allowNull: false },
  rating: { type: DataTypes.FLOAT, defaultValue: 0 },
}, {
  timestamps: true,
});

const Rating = sequelize.define('Rating', {
  score: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 1, max: 5 } },
}, {
  timestamps: true,
});

User.hasMany(Rating, { foreignKey: 'userId' });
Store.hasMany(Rating, { foreignKey: 'storeId' });
Rating.belongsTo(User, { foreignKey: 'userId' });
Rating.belongsTo(Store, { foreignKey: 'storeId' });

module.exports = { User, Store, Rating };
