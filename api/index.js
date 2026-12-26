import healthHandler from './_routes/health.js';
import authAdminLoginHandler from './_routes/auth/admin-login.js';
import authLoginHandler from './_routes/auth/login.js';
import authRegisterHandler from './_routes/auth/register.js';
import authUpdateHandler from './_routes/auth/update.js';
import categoriesListHandler from './_routes/categories/list.js';
import categoriesSaveHandler from './_routes/categories/save.js';
import contactSendHandler from './_routes/contact/send.js';
import couponsListHandler from './_routes/coupons/list.js';
import customersListHandler from './_routes/customers/list.js';
import emailSendHandler from './_routes/email/send.js';
import imagesGetHandler from './_routes/images/get.js';
import instagramFeedHandler from './_routes/instagram/feed.js';
import newsletterSubscribeHandler from './_routes/newsletter/subscribe.js';
import ordersCreateHandler from './_routes/orders/create.js';
import ordersListHandler from './_routes/orders/list.js';
import ordersUpdateHandler from './_routes/orders/update.js';
import productsListHandler from './_routes/products/list.js';
import productsSaveHandler from './_routes/products/save.js';
import reviewsCreateHandler from './_routes/reviews/create.js';
import reviewsListHandler from './_routes/reviews/list.js';
import reviewsUpdateHandler from './_routes/reviews/update.js';
import settingsHomepageHandler from './_routes/settings/homepage.js';
import settingsStoreHandler from './_routes/settings/store.js';
import sitemapHandler from './_routes/sitemap.js';
import uploadImageHandler from './_routes/upload/image.js';
import { sendJson } from './_utils.js';

const routes = {
  'health': healthHandler,
  'auth/admin-login': authAdminLoginHandler,
  'auth/login': authLoginHandler,
  'auth/register': authRegisterHandler,
  'auth/update': authUpdateHandler,
  'categories/list': categoriesListHandler,
  'categories/save': categoriesSaveHandler,
  'contact/send': contactSendHandler,
  'coupons/list': couponsListHandler,
  'customers/list': customersListHandler,
  'email/send': emailSendHandler,
  'instagram/feed': instagramFeedHandler,
  'newsletter/subscribe': newsletterSubscribeHandler,
  'orders/create': ordersCreateHandler,
  'orders/list': ordersListHandler,
  'orders/update': ordersUpdateHandler,
  'products/list': productsListHandler,
  'products/save': productsSaveHandler,
  'reviews/create': reviewsCreateHandler,
  'reviews/list': reviewsListHandler,
  'reviews/update': reviewsUpdateHandler,
  'settings/homepage': settingsHomepageHandler,
  'settings/store': settingsStoreHandler,
  'sitemap': sitemapHandler,
  'sitemap.xml': sitemapHandler,
  'upload/image': uploadImageHandler,
};

export default async function handler(req, res) {
  // Extract path after /api/ (or root-rewritten paths like /sitemap.xml)
  const url = req.url || '';
  const pathname = url.split('?')[0].replace(/^\/api\/?/, '').replace(/^\/+/, '').replace(/\/$/, '');

  // Support dynamic /api/images/:id route
  if (pathname.startsWith('images/')) {
    try {
      return await imagesGetHandler(req, res);
    } catch (err) {
      console.error(`[API Error] /api/${pathname}:`, err);
      return sendJson(res, 500, {
        success: false,
        message: err.message || 'Internal Server Error',
      });
    }
  }

  const matched = routes[pathname];
  if (matched) {
    try {
      return await matched(req, res);
    } catch (err) {
      console.error(`[API Error] /api/${pathname}:`, err);
      return sendJson(res, 500, {
        success: false,
        message: err.message || 'Internal Server Error',
      });
    }
  }

  return sendJson(res, 404, {
    success: false,
    message: `API endpoint '/api/${pathname}' not found.`,
  });
}
