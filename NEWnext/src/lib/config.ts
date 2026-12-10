/** Settings read from environment variables, with the same defaults as the Java app. */
export const appConfig = {
  shopName: process.env.SHOP_NAME || 'SuperMart POS',
  currency: process.env.CURRENCY || 'Rs.',
  timeZone: process.env.APP_TIMEZONE || 'UTC',
  pageSize: 10,
};
