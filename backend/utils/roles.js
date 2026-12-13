// Role groups used by route authorization
const ROLES = {
  SUPERADMIN: 'superadmin',
  ADMIN: 'admin',
  INVENTORY: 'inventory_manager',
  CUSTOMER: 'customer',
  SELLER: 'seller',
};

module.exports = {
  ROLES,
  ALL_ROLES: Object.values(ROLES),
  STAFF: ['superadmin', 'admin', 'inventory_manager'],
  ADMIN_ONLY: ['superadmin', 'admin'],
  SUPERADMIN_ONLY: ['superadmin'],
  INV_ONLY: ['superadmin', 'admin', 'inventory_manager'],
  // roles that may create / edit products (sellers only their own)
  PRODUCT_WRITERS: ['superadmin', 'admin', 'inventory_manager', 'seller'],
};
